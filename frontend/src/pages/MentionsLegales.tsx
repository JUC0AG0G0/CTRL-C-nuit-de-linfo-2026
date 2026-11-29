import { Link } from 'react-router-dom';
import { legalInfo } from '../legal-info';

export default function MentionsLegales() {
  return (
    <article>
      <h1>Mentions légales</h1>

      <section>
        <h2>Éditeur du site</h2>
        <p>
          Le site {legalInfo.siteName} est édité par {legalInfo.publisherName}, à titre non
          professionnel, dans le cadre de la Nuit de l'info 2026.
        </p>
        <p>Adresse du site : {legalInfo.siteUrl}</p>
        <p>
          Contact : {legalInfo.publisherEmail} · {legalInfo.publisherPhone}
        </p>
        <p>
          Pour en savoir plus sur le projet et ses contributeurs : <Link to="/a-propos">À propos</Link>.
        </p>
      </section>

      <section>
        <h2>Hébergeur</h2>
        <p>
          Le site est hébergé par {legalInfo.hostName}, {legalInfo.hostAddress}.
        </p>
        <p>
          {legalInfo.hostRcs} · Téléphone : {legalInfo.hostPhone}
        </p>
      </section>

      <section>
        <h2>Propriété intellectuelle</h2>
        <p>
          Les contenus de ce site (textes, images, code, logos) sont protégés par le droit
          d'auteur. Toute reproduction sans autorisation de leurs auteurs est interdite, sauf
          mention contraire.
        </p>
      </section>

      <section>
        <h2>Responsabilité</h2>
        <p>
          Ce site est réalisé dans le cadre d'un événement et peut contenir des erreurs ou être
          indisponible à tout moment. L'éditeur ne peut être tenu responsable d'un usage des
          informations qu'il contient.
        </p>
      </section>

      <section>
        <h2>Données personnelles</h2>
        <p>
          Voir la <Link to="/confidentialite">politique de confidentialité</Link>.
        </p>
      </section>
    </article>
  );
}
