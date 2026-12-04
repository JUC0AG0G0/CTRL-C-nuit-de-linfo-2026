#!/usr/bin/env node
// GreenSkill : scanner d'eco-smells. Sans dépendance, Node 18 ou plus.
// Usage : node scan.mjs [zone...] [--since <ref-git>] [--json]
// Sortie : des CANDIDATS à confirmer en lisant le code (voir SKILL.md, étape 3).

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, basename, extname, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

const IGNORED_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '.git', '.vite', '.turbo', '.next', 'out', '__snapshots__']);
const PROTECTED_FILES = new Set(['appeler-tps-challenge.yml']); // ne jamais toucher : on ne l'analyse même pas
const CODE_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts']);
const TEST_FILE = /\.(test|spec|bench|e2e-spec)\.[cm]?[jt]sx?$/;
const TEST_DIR = /(^|[\\/])(__tests__|test|tests|e2e)([\\/]|$)/;

// ---------- arguments ----------
const args = process.argv.slice(2);
const asJson = args.includes('--json');
let since = null;
const zones = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--json') continue;
  if (args[i] === '--since') { since = args[++i]; continue; }
  zones.push(args[i]);
}
if (zones.length === 0) zones.push('.');

// ---------- collecte des fichiers ----------
function walk(p, out) {
  if (!existsSync(p)) return;
  const st = statSync(p);
  if (st.isDirectory()) {
    if (IGNORED_DIRS.has(basename(p))) return;
    for (const e of readdirSync(p)) walk(join(p, e), out);
  } else if (st.isFile()) out.push(p);
}

let files = [];
for (const z of zones) walk(z, files);
if (since) {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const changed = new Set(
    execFileSync('git', ['diff', '--name-only', '--diff-filter=AMR', `${since}...HEAD`], { encoding: 'utf8', cwd: root })
      .split('\n').filter(Boolean).map((f) => join(root, f)),
  );
  const abs = (f) => (f.startsWith(sep) ? f : join(process.cwd(), f));
  files = files.filter((f) => changed.has(abs(f)));
}

// ---------- utilitaires ----------
const findings = [];
const add = (file, line, id, certitude, message) => findings.push({ file, line, id, certitude, message });

function stripComments(src) {
  // retire les blocs /* */ en gardant les sauts de ligne, puis les lignes de commentaire //
  const noBlocks = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  return noBlocks.split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')));
}
// masque le contenu des chaînes par des espaces (longueur conservée, pour garder les index)
const mask = (m) => m[0] + ' '.repeat(m.length - 2) + m[m.length - 1];
const stripStrings = (l) => l
  .replace(/'(?:\\.|[^'\\])*'/g, mask)
  .replace(/"(?:\\.|[^"\\])*"/g, mask)
  .replace(/`(?:\\.|[^`\\])*`/g, mask);
const bracketDelta = (l) => {
  let d = 0;
  for (const c of stripStrings(l)) { if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; }
  return d;
};

// ---------- règles du code ----------
const RE = {
  forLoop: /\b(for|while)\s*\(|\bdo\s*\{/,
  cbLoop: /\.(forEach|map|flatMap|reduce)\s*\(/,
  renderLoop: /setAnimationLoop\s*\(\s*(?!null)|function\s+(animate|tick|loop|renderLoop)\b|\b(const|let)\s+(animate|tick|loop|renderLoop)\s*=|requestAnimationFrame\s*\(/,
  concat: /\+=\s*[`'"]|\+=.*\+\s*[`'"]|\b(\w+)\s*=\s*\1\s*\+\s*[`'"]/,
  linearSearch: /\.(find|findIndex|includes|indexOf|filter|some)\s*\(/,
  dbRead: /\b\w*(repo|Repo|repository|Repository|manager|Manager|dataSource|queryRunner)\s*\.\s*(findOne|findOneBy|findOneOrFail|findOneByOrFail|findBy|find|findAndCount|count|countBy|query|exist|exists|existsBy|createQueryBuilder)\s*\(/,
  dbWrite: /\b\w*(repo|Repo|repository|Repository|manager|Manager)\s*\.\s*(save|insert|update|delete|remove|upsert)\s*\(/,
  serviceRead: /\bawait\s+this\.\w*(Service|service)\s*\.\s*(find\w*|get\w*)\s*\(/,
  network: /\bfetch\s*\(|\baxios\b|\bhttpService\s*\.|\.(get|post|put|patch)\s*\(\s*[`'"]https?:/,
  await: /\bawait\b/,
  json: /JSON\.(parse|stringify)\s*\(/,
  lsSet: /localStorage\.setItem\s*\(/,
  lsGet: /localStorage\.getItem\s*\(/,
  newMesh: /new\s+(THREE\.)?(Mesh|\w+Geometry)\s*\(/,
  alloc3d: /new\s+(THREE\.)?(Vector[234]|Matrix[34]|Quaternion|Euler|Color|Box3|Sphere|Ray|Raycaster|\w+Geometry|\w+Material|Mesh|Texture)\s*\(/,
};

function scanCode(file, src) {
  const lines = stripComments(src);
  const isJsx = /\.[jt]sx$/.test(file);
  const isBack = /(^|[\\/])backend[\\/]/.test(file) || /@nestjs\//.test(src);
  const ctx = []; // { kind: 'for'|'cb'|'render', depth }
  let depth = 0;
  let pendingSingle = null; // boucle for sans accolade : la ligne suivante est le corps

  lines.forEach((raw, i) => {
    const n = i + 1;
    const line = raw;
    if (!line.trim()) return;

    // --- détection d'un début de boucle sur cette ligne ---
    let starts = null;
    if (RE.forLoop.test(line)) starts = 'for';
    else if (RE.cbLoop.test(line)) starts = 'cb';
    if (RE.renderLoop.test(line)) starts = starts ?? 'render';

    const active = new Set(ctx.map((c) => c.kind));
    if (pendingSingle) { active.add(pendingSingle); pendingSingle = null; }

    // corps de boucle sur la même ligne que l'en-tête : on ne garde que ce qui suit "{" ou "=>"
    let body = line;
    if (starts) {
      const m = stripStrings(line).search(/\{|=>/);
      body = m >= 0 ? line.slice(m) : '';
      if (!body && starts === 'for') body = afterForHeader(line); // for (...) instruction;  sans accolade
      if (body.trim()) active.add(starts);
    }
    checkLoopRules(file, n, body, active, isBack);

    // --- mise à jour du contexte ---
    const delta = bracketDelta(line);
    if (starts && delta > 0) ctx.push({ kind: starts, depth });
    else if (starts === 'for' && delta === 0 && !/[;{}]\s*$/.test(line.trim())) pendingSingle = 'for';
    depth += delta;
    while (ctx.length && depth <= ctx[ctx.length - 1].depth) ctx.pop();

    // --- règles ligne à ligne, hors boucle ---
    if (/new\s+(THREE\.)?Clock\s*\(/.test(line)) add(file, n, 'F-3D-01', 'certain', 'THREE.Clock est déprécié depuis r183 : utiliser THREE.Timer');
    if (/setPixelRatio\s*\(\s*(window\.)?devicePixelRatio\s*\)/.test(line)) add(file, n, 'F-3D-03', 'certain', 'ratio de pixels non plafonné : Math.min(devicePixelRatio, 2)');
    if (isJsx && /\bvalue=\{\{|\bvalue=\{\[/.test(line)) add(file, n, 'F-REACT-01', 'à juger', 'valeur de contexte ou prop recréée à chaque rendu (vérifier si c\'est un Provider)');
    if (/chunkSizeWarningLimit/.test(line)) add(file, n, 'F-BUILD-01', 'à juger', 'limite d\'avertissement relevée : vérifier que le bloc est bien isolé et chargé à la demande');
    if (/api\.github\.com/.test(line)) add(file, n, 'F-NET-01', 'à juger', 'appel à l\'API GitHub : vérifier qu\'il est mis en cache ou fait au build');
    if (RE.lsSet.test(line) && /JSON\.stringify/.test(line)) add(file, n, 'F-STORE-01', 'à juger', 'sérialisation + écriture localStorage synchrones : vérifier la fréquence (anti-rebond ?)');
    if (/\beager\s*:\s*true/.test(line)) add(file, n, 'B-DB-03', 'certain', 'relation eager : chargée à chaque find');
    if (/\bsynchronize\s*:/.test(line) && !/synchronize\s*:\s*false/.test(line)) add(file, n, 'B-DB-08', 'à juger', 'synchronize peut être actif en prod (DB_SYNC) : préférer les migrations');
    if (/\blogging\s*:\s*true/.test(line)) add(file, n, 'B-DB-09', 'à juger', 'journal SQL complet : le limiter aux erreurs en prod');
    if (isBack && /\b(readFileSync|writeFileSync|existsSync|readdirSync|statSync)\s*\(/.test(line)) add(file, n, 'B-API-02', 'à juger', 'E/S synchrone : faute seulement si exécutée par requête');
    if (/JSON\.stringify\([^)]*,\s*null\s*,\s*\d/.test(line)) add(file, n, 'B-MCP-02', 'à juger', 'JSON indenté : coûteux si renvoyé à une IA ou sur le réseau');

    // liste sans pagination
    const findAll = line.match(/\b\w*(repo|Repo|repository|Repository)\s*\.\s*(find|findAndCount)\s*\(/);
    if (findAll && !active.has('for') && !active.has('cb')) {
      let chunk = '';
      let d = 0;
      for (let j = i; j < Math.min(lines.length, i + 15); j++) {
        chunk += lines[j] + '\n';
        d += bracketDelta(j === i ? lines[j].slice(findAll.index) : lines[j]);
        if (d <= 0) break;
      }
      if (!/\btake\s*:/.test(chunk) && !/\bwhere\s*:\s*\{[^}]*\bid\s*:/.test(chunk)) add(file, n, 'B-DB-02', 'à juger', 'find sans take : toute la table est lue (acceptable pour une petite table de référence mise en cache)');
    }
    if (/\.getMany\s*\(\s*\)/.test(line)) {
      const before = lines.slice(Math.max(0, i - 10), i + 1).join('\n');
      if (!/\.(take|limit)\s*\(/.test(before)) add(file, n, 'B-DB-02', 'à juger', 'getMany sans take/limit');
    }

    // <img> sans loading (balise éventuellement sur plusieurs lignes)
    if (isJsx && /<img\b/.test(line)) {
      let tag = line.slice(line.indexOf('<img'));
      for (let j = i + 1; !tag.includes('>') && j < Math.min(lines.length, i + 8); j++) tag += ' ' + lines[j];
      if (!/\bloading\s*=/.test(tag)) add(file, n, 'F-BUILD-05', 'à juger', '<img> sans loading="lazy" (sauf image visible au chargement)');
    }
  });

  // --- règles au niveau du fichier ---
  const code = lines.join('\n');
  const firstLine = (re) => { const k = lines.findIndex((l) => re.test(l)); return k + 1; };
  const createsGpu = /new\s+(THREE\.)?(WebGLRenderer|\w+Geometry|\w+Material|\w*Texture)\s*\(/;
  if (createsGpu.test(code) && !/\.dispose\s*\(/.test(code)) add(file, firstLine(createsGpu), 'F-3D-04', 'à juger', 'ressources GPU créées sans aucun dispose() dans le fichier');
  const pairs = [
    [/\bsetInterval\s*\(/, /\bclearInterval\s*\(/, 'setInterval sans clearInterval'],
    [/\baddEventListener\s*\(/, /\bremoveEventListener\s*\(|\bonce\s*:\s*true|\bsignal\s*:/, 'addEventListener sans removeEventListener'],
    [/\brequestAnimationFrame\s*\(/, /\bcancelAnimationFrame\s*\(/, 'requestAnimationFrame sans cancelAnimationFrame'],
    [/setAnimationLoop\s*\(\s*(?!null)/, /setAnimationLoop\s*\(\s*null/, 'setAnimationLoop jamais arrêté (setAnimationLoop(null))'],
    [/new\s+(ResizeObserver|IntersectionObserver|MutationObserver)\s*\(/, /\.disconnect\s*\(/, 'observer jamais déconnecté'],
  ];
  for (const [open, close, msg] of pairs) {
    if (open.test(code) && !close.test(code)) add(file, firstLine(open), 'F-REACT-02', 'à juger', msg);
  }
  if (/@Entity\s*\(/.test(code) && /@ManyToOne\s*\(/.test(code) && !/@Index\s*\(/.test(code)) {
    add(file, firstLine(/@ManyToOne\s*\(/), 'B-DB-05', 'à juger', 'clé étrangère sans @Index (PostgreSQL ne l\'indexe pas tout seul)');
  }
}

function afterForHeader(line) {
  const k = line.search(/\b(for|while)\s*\(/);
  if (k < 0) return '';
  const clean = stripStrings(line);
  let d = 0;
  for (let j = clean.indexOf('(', k); j < clean.length; j++) {
    if (clean[j] === '(') d++;
    else if (clean[j] === ')' && --d === 0) return line.slice(j + 1);
  }
  return '';
}

function checkLoopRules(file, n, body, active, isBack) {
  if (!body.trim()) return;
  const inFor = active.has('for');
  const inLoop = inFor || active.has('cb');
  if (active.has('render') && RE.alloc3d.test(body)) {
    add(file, n, 'F-3D-02', 'certain', 'allocation dans la boucle de rendu : créer une fois et réutiliser');
  }
  if (!inLoop) return;
  if (RE.dbRead.test(body)) add(file, n, 'B-DB-01', 'certain', 'requête base dans une boucle (N+1) : jointure ou In([...])');
  else if (isBack && RE.serviceRead.test(body)) add(file, n, 'B-DB-01', 'à juger', 'appel de service dans une boucle : N+1 probable');
  else if (RE.network.test(body)) add(file, n, 'F-JS-03', 'certain', 'appel réseau dans une boucle : grouper ou Promise.all');
  else if (inFor && RE.await.test(body) && !RE.dbWrite.test(body)) add(file, n, 'F-JS-03', 'à juger', 'await séquentiel dans une boucle : Promise.all si les appels sont indépendants');
  else if (RE.linearSearch.test(body) && !RE.dbRead.test(body)) add(file, n, 'F-JS-02', 'à juger', 'recherche linéaire dans une boucle (O(n²)) : Map/Set si les listes sont grandes');
  if (RE.dbWrite.test(body)) add(file, n, 'B-DB-07', 'certain', 'écriture base ligne par ligne : save/insert en lot');
  if (RE.concat.test(body)) add(file, n, 'F-JS-01', 'à juger', 'concaténation de chaîne dans une boucle : tableau + join');
  if (RE.json.test(body)) add(file, n, 'F-JS-04', 'à juger', 'JSON.parse/stringify dans une boucle');
  if (RE.lsSet.test(body)) add(file, n, 'F-STORE-01', 'certain', 'écriture localStorage dans une boucle');
  if (RE.lsGet.test(body)) add(file, n, 'F-STORE-02', 'certain', 'lecture localStorage dans une boucle');
  if (inFor && RE.newMesh.test(body)) add(file, n, 'F-3D-05', 'à juger', 'maillages créés en boucle : InstancedMesh ou mergeGeometries si même géométrie/matériau');
}

// ---------- nginx ----------
function scanNginx(file, src) {
  if (!/\b(server|location)\b/.test(src)) return;
  if (!/^\s*gzip(_static)?\s+on\s*;/m.test(src)) add(file, 1, 'I-NGX-01', 'certain', 'aucune compression (gzip / gzip_static)');
  if (!/no-cache|no-store|expires\s+(-1|epoch|off)/.test(src)) add(file, 1, 'I-NGX-02', 'certain', 'index.html sans règle de cache (no-cache attendu)');
}

// ---------- Docker / Compose ----------
function checkImage(file, n, ref, aliases) {
  if (!ref || ref === 'scratch' || aliases.has(ref.toLowerCase()) || ref.includes('$')) return;
  if (ref.includes('@sha256:')) return;
  const last = ref.split('/').pop();
  if (!last.includes(':') || /:latest$/.test(ref)) add(file, n, 'I-DOCK-01', 'certain', `image non épinglée : ${ref}`);
}
function scanDocker(file, src) {
  const aliases = new Set();
  src.split('\n').forEach((l, i) => {
    const from = l.match(/^\s*FROM\s+(?:--\S+\s+)*(\S+)(?:\s+AS\s+(\S+))?/i);
    if (from) { checkImage(file, i + 1, from[1], aliases); if (from[2]) aliases.add(from[2].toLowerCase()); }
    const img = l.match(/^\s*image:\s*["']?([^\s"'#]+)/);
    if (img) checkImage(file, i + 1, img[1], aliases);
  });
}

// ---------- GitHub Actions ----------
function scanWorkflow(file, src) {
  const lines = src.split('\n');
  const lineOf = (re) => lines.findIndex((l) => re.test(l)) + 1 || 1;
  if (!/^concurrency:/m.test(src) && !/^\s+concurrency:/m.test(src)) add(file, 1, 'I-CI-01', 'à juger', 'pas de concurrency : les pushes rapprochés lancent des exécutions redondantes (pas de cancel-in-progress sur un déploiement)');
  if (/actions\/setup-node@/.test(src) && !/^\s+cache:\s*['"]?npm/m.test(src)) add(file, lineOf(/actions\/setup-node@/), 'I-CI-02', 'certain', 'setup-node sans cache: npm');
  if (/^\s*(push|pull_request)\s*:/m.test(src) && !/^\s+paths(-ignore)?\s*:/m.test(src) && /frontend/.test(src) && /backend/.test(src)) {
    add(file, lineOf(/^on:/), 'I-CI-03', 'à juger', 'aucun filtre paths : front et back relancés pour tout changement');
  }
  if (/actions\/setup-node@(v[1-4]\b|[0-9a-f]{40}\s*#\s*v?[1-4]\b)/.test(src)) add(file, lineOf(/actions\/setup-node@/), 'I-CI-04', 'certain', 'setup-node sur un runtime Node 20 déprécié : monter de version majeure (épinglée par SHA)');
}

// ---------- aiguillage ----------
for (const f of files) {
  const name = basename(f);
  if (PROTECTED_FILES.has(name)) continue;
  const ext = extname(f);
  let src;
  try { src = readFileSync(f, 'utf8'); } catch { continue; }
  if (src.length > 1_000_000 || f.endsWith('.d.ts') || /\.min\.js$/.test(f)) continue;
  const rel = relative(process.cwd(), f) || f;
  if (CODE_EXT.has(ext)) {
    if (TEST_FILE.test(f) || TEST_DIR.test(rel)) continue;
    scanCode(rel, src);
  } else if (ext === '.conf' || /nginx/i.test(name)) scanNginx(rel, src);
  else if (/^Dockerfile/i.test(name) || /compose.*\.ya?ml$/i.test(name)) scanDocker(rel, src);
  else if (/(^|[\\/])\.github[\\/]workflows[\\/][^\\/]+\.ya?ml$/.test(f)) scanWorkflow(rel, src);
}

// ---------- sortie ----------
findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
if (asJson) {
  console.log(JSON.stringify({ files: files.length, candidates: findings }));
} else {
  console.log(`GreenSkill scan : ${files.length} fichiers, ${findings.length} candidats (à confirmer en lisant le code)\n`);
  for (const x of findings) console.log(`${x.file}:${x.line} [${x.id}] (${x.certitude}) ${x.message}`);
  const byId = {};
  for (const x of findings) byId[x.id] = (byId[x.id] || 0) + 1;
  if (findings.length) console.log('\nPar règle : ' + Object.entries(byId).sort().map(([k, v]) => `${k}×${v}`).join(', '));
}
