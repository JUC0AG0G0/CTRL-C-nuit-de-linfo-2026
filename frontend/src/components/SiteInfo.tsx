import { legalInfo } from '../legal-info';
import Contributors from './Contributors';

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

// Date de dernière mise en ligne, lien du dépôt et contributeurs
export default function SiteInfo() {
  return (
    <section>
      <p>Dernière mise en ligne : {dateFormat.format(new Date(__BUILD_DATE__))}</p>
      <p>
        <a href={`https://github.com/${legalInfo.repo}`} target="_blank" rel="noreferrer">
          Code source sur GitHub
        </a>
      </p>
      <Contributors />
    </section>
  );
}
