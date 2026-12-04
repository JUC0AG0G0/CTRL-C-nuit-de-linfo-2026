import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import SiteInfo from '../components/SiteInfo';

export default function APropos() {
  return (
    <PageInfo
      titre="À propos"
      chapo={
        <p className="m-0 text-lg">
          Bienvenue au <strong>musée des réussites de l’Humanité</strong> : un voyage autour de la planète pour
          découvrir ce que l’Humanité a réussi de 2006 à 2046.
        </p>
      }
    >
      <Section titre="Ce que tu peux faire ici">
        <ul className="m-0 flex flex-col gap-2 pl-5">
          <li>
            Fais tourner la planète sur la page <Link to="/exploration" className="underline">Exploration</Link> et
            ouvre le musée de chaque continent.
          </li>
          <li>Parcours ses salles thématiques : santé, espace, climat, sport, musique…</li>
          <li>Joue aux mini-jeux du casino pour gagner des jetons et débloquer de nouveaux musées.</li>
          <li>
            Branche ton assistant IA sur le musée pour qu’il te prépare une visite guidée : tout est expliqué dans
            le <Link to="/guide-ia" className="underline">guide IA</Link>.
          </li>
        </ul>
      </Section>

      <Section titre="Qui sommes-nous ?">
        <p className="m-0">
          Le site a été créé en une nuit par l’équipe <strong>CTRL+C</strong>, pendant la Nuit de l’info 2026
          (du 3 au 4 décembre 2026). C’est un projet étudiant, sans but commercial.
        </p>
      </Section>

      <Section titre="Comment c’est fabriqué">
        <p className="m-0">
          Le site est construit avec React et Three.js pour la planète en 3D, une API NestJS et une base
          PostgreSQL. Le code est ouvert : tu peux le lire, et voir qui y a participé, juste en dessous.
        </p>
        <SiteInfo />
      </Section>

      <Section titre="Informations légales">
        <p className="m-0">
          Retrouve l’éditeur et l’hébergeur dans les <Link to="/mentions-legales" className="underline">mentions
          légales</Link>, et ce que le site fait (ou ne fait pas) de tes données dans la{' '}
          <Link to="/confidentialite" className="underline">politique de confidentialité</Link>.
        </p>
      </Section>
    </PageInfo>
  );
}
