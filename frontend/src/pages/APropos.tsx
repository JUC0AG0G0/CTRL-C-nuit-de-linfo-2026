import { Link } from 'react-router-dom';
import SiteInfo from '../components/SiteInfo';

export default function APropos() {
  return (
    <article>
      <h1>À propos</h1>
      <SiteInfo />
      <p>
        Voir aussi les <Link to="/mentions-legales">mentions légales</Link> et la{' '}
        <Link to="/confidentialite">politique de confidentialité</Link>.
      </p>
    </article>
  );
}
