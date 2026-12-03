import { Link } from 'react-router-dom';
import { legalInfo } from '../legal-info';

export default function Confidentialite() {
  return (
    <article>
      <h1>Politique de confidentialité</h1>

      <section>
        <h2>Responsable du traitement</h2>
        <p>
          {legalInfo.publisherName}, éditeur du site {legalInfo.siteName}. Contact :{' '}
          {legalInfo.publisherEmail}. Voir aussi les <Link to="/mentions-legales">mentions légales</Link>.
        </p>
      </section>

      <section>
        <h2>Données collectées</h2>
        <p>
          Le profil de visite est facultatif. Le pseudo est conservé dans le stockage local de votre
          navigateur pour personnaliser l’accueil et reste sur cet appareil. Pour le retirer,
          sélectionnez « Effacer mon profil » dans la page Mon profil.
        </p>
        <p>
          Comme tout serveur web, l'hébergement enregistre des journaux techniques (adresse IP,
          date et heure, page demandée) nécessaires au fonctionnement et à la sécurité du service.
          Ces journaux ne sont pas utilisés à d'autres fins et sont conservés pour une durée
          limitée.
        </p>
        <p>
          La page <Link to="/a-propos">À propos</Link> affiche la liste des contributeurs du projet : leurs noms et photos de
          profil sont chargés depuis l'API publique de GitHub (github.com), ce qui transmet votre
          adresse IP à GitHub.
        </p>
      </section>

      <section>
        <h2>Progression du casino</h2>
        <p>
          Ta progression dans le casino (solde de tokens, musées débloqués, collection de cartes et
          historique des parties) est enregistrée uniquement dans ton navigateur, avec le stockage
          local (<code>localStorage</code>). Elle n'est jamais envoyée au serveur.
        </p>
        <p>
          Ce stockage est strictement nécessaire au jeu que tu demandes : il ne nécessite donc pas de
          consentement. Tu peux l'effacer à tout moment avec le bouton « Recommencer » ou en
          supprimant les données du site dans ton navigateur.
        </p>
      </section>

      <section>
        <h2>Hébergement</h2>
        <p>
          Les données sont hébergées par {legalInfo.hostName} ({legalInfo.hostAddress}).
        </p>
      </section>

      <section>
        <h2>Vos droits</h2>
        <p>
          Conformément au RGPD, vous disposez d'un droit d'accès, de rectification, d'effacement,
          d'opposition et de limitation du traitement de vos données. Pour les exercer, écrivez à{' '}
          {legalInfo.publisherEmail}. En cas de désaccord, vous pouvez introduire une réclamation
          auprès de la CNIL (cnil.fr).
        </p>
      </section>
    </article>
  );
}
