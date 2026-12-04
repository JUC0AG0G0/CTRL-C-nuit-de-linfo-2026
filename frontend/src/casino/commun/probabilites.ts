/** Coefficient binomial C(n, k), calculé par produits successifs (exact pour les petits n des jeux). */
function coefficientBinomial(n: number, k: number): number {
  let resultat = 1;
  for (let i = 1; i <= k; i++) resultat = (resultat * (n - k + i)) / i;
  return resultat;
}

/**
 * P(Bin(n, p) ≥ k) : probabilité d'obtenir au moins k succès en n essais de probabilité p.
 * Vaut 1 si k ≤ 0 et 0 si k > n. Somme directe des termes, assez précise pour n ≤ 10 (les dés).
 */
export function binomialeAuMoins(n: number, p: number, k: number): number {
  if (k <= 0) return 1;
  if (k > n) return 0;
  let somme = 0;
  for (let i = k; i <= n; i++) somme += coefficientBinomial(n, i) * p ** i * (1 - p) ** (n - i);
  return somme;
}
