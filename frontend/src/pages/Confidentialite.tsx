import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import { legalInfo } from '../legal-info';

export default function Confidentialite() {
  return (
    <PageInfo
      titre="Politique de confidentialité"
      chapo={
        <p className="m-0 text-lg">
          En bref : pas de compte, pas de cookie publicitaire, pas de statistiques de visite. Ce que tu fais sur le
          site reste dans ton navigateur.
        </p>
      }
    >
      <Section titre="Responsable du traitement">
        <p className="m-0">
          {legalInfo.publisherName}, éditeur du site {legalInfo.siteName}. Contact :{' '}
          <a href={`mailto:${legalInfo.publisherEmail}`} className="underline">{legalInfo.publisherEmail}</a>. Voir
          aussi les <Link to="/mentions-legales" className="underline">mentions légales</Link>.
        </p>
      </Section>

      <Section titre="Ton profil de visite">
        <p className="m-0">
          Le profil est facultatif : tu peux visiter en invité. Si tu choisis un pseudo, il est gardé dans le
          stockage local de ton navigateur pour t’accueillir par ton nom, et il ne quitte jamais cet appareil. Pour
          le retirer, ouvre <Link to="/connexion" className="underline">Mon profil</Link> puis « Effacer mon
          profil ».
        </p>
      </Section>

      <Section titre="Progression du casino">
        <p className="m-0">
          Ta progression dans le casino (solde de jetons, musées débloqués, collection de cartes et historique des
          parties) est enregistrée uniquement dans ton navigateur, avec le stockage local (
          <code>localStorage</code>). Elle n’est jamais envoyée au serveur.
        </p>
        <p className="m-0">
          Ce stockage est strictement nécessaire au jeu que tu demandes : il ne demande donc pas de consentement. Tu
          peux l’effacer à tout moment avec le bouton « Recommencer » ou en supprimant les données du site dans ton
          navigateur.
        </p>
        <p className="m-0">
          Le site retient aussi, au même endroit, que tu as déjà vu l’intro de l’astronaute, pour ne pas te la
          rejouer à chaque visite. Ce simple repère ne dit rien sur toi.
        </p>
      </Section>

      <Section titre="Défi Data Detective">
        <p className="m-0">
          Dans les défis Data Detective des musées visitables, le choix de correction, le motif éventuel, la preuve et la date sont conservés dans le
          stockage local (<code>localStorage</code>) de ton navigateur pour que tu puisses consulter la décision. Ces
          informations restent sur cet appareil et peuvent être effacées en supprimant les données du site dans ton
          navigateur.
        </p>
      </Section>

      <Section titre="Contributeurs affichés depuis GitHub">
        <p className="m-0">
          La page <Link to="/a-propos" className="underline">À propos</Link> affiche les contributeurs du projet :
          leurs noms et photos sont chargés depuis l’API publique de GitHub, ce qui transmet ton adresse IP à
          GitHub. La liste est gardée le temps de ta visite (stockage de session) pour ne pas la redemander.
        </p>
      </Section>

      <Section titre="Assistant IA (MCP)">
        <p className="m-0">
          Si tu branches un assistant IA sur le musée (voir le <Link to="/guide-ia" className="underline">guide
          IA</Link>), c’est ton assistant qui traite ta conversation, selon sa propre politique. Notre serveur ne
          reçoit que ses questions sur le musée, jamais tes messages.
        </p>
      </Section>

      <Section titre="Journaux du serveur">
        <p className="m-0">
          Comme tout serveur web, l’hébergement enregistre des journaux techniques (adresse IP, date et heure, page
          demandée), nécessaires au fonctionnement et à la sécurité du service. Ils ne servent à rien d’autre et
          sont conservés pour une durée limitée. Les polices et les images du site sont servies par notre serveur,
          sans passer par un service tiers.
        </p>
      </Section>

      <Section titre="Hébergement">
        <p className="m-0">
          Les données sont hébergées par {legalInfo.hostName} ({legalInfo.hostAddress}).
        </p>
      </Section>

      <Section titre="Tes droits">
        <p className="m-0">
          Conformément au RGPD, tu disposes d’un droit d’accès, de rectification, d’effacement, d’opposition et de
          limitation du traitement de tes données. Pour les exercer, écris à{' '}
          <a href={`mailto:${legalInfo.publisherEmail}`} className="underline">{legalInfo.publisherEmail}</a>. En
          cas de désaccord, tu peux adresser une réclamation à la CNIL (
          <a href="https://www.cnil.fr" target="_blank" rel="noreferrer" className="underline">cnil.fr</a>).
        </p>
      </Section>
    </PageInfo>
  );
}
