import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CLE_PROFIL, LIMITE_PSEUDO, lirePseudo, pseudoValide } from '../profil';

export default function Connexion() {
  const navigate = useNavigate();
  const champ = useRef<HTMLInputElement>(null);
  const [profil, setProfil] = useState(lirePseudo);
  const [pseudo, setPseudo] = useState(profil);
  const [invalide, setInvalide] = useState(false);
  const [erreur, setErreur] = useState('');
  const [efface, setEfface] = useState(false);

  function enregistrer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const valeur = pseudo.trim();
    if (!pseudoValide(valeur)) {
      setInvalide(true);
      champ.current?.focus();
      return;
    }
    try {
      localStorage.setItem(CLE_PROFIL, valeur);
      void navigate('/exploration');
    } catch {
      setErreur('Ton navigateur bloque l’enregistrement. Tu peux continuer en invité.');
    }
  }

  function effacer() {
    try {
      localStorage.removeItem(CLE_PROFIL);
      setProfil('');
      setPseudo('');
      setInvalide(false);
      setErreur('');
      setEfface(true);
      champ.current?.focus();
    } catch {
      setErreur('Ton navigateur a bloqué la suppression du profil.');
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-[#161a4d] px-4 py-8">
      <section className="jouet-panneau jouet-apparition w-full max-w-md p-5 sm:p-8">
        <Link to="/" className="font-semibold underline">← Accueil</Link>
        <h1 className="mt-4 text-3xl font-bold">Ton profil de visite</h1>
        <p className="mt-2">Choisis le pseudo qui t’accompagnera pendant ta visite.</p>
        <form className="mt-5 grid gap-3" onSubmit={enregistrer} noValidate>
          <label htmlFor="pseudo" className="font-semibold">Ton pseudo</label>
          <input
            ref={champ}
            id="pseudo"
            autoComplete="nickname"
            value={pseudo}
            maxLength={LIMITE_PSEUDO}
            aria-invalid={invalide}
            aria-describedby="aide-pseudo"
            onChange={(e) => {
              setPseudo(e.target.value);
              setInvalide(false);
              setErreur('');
              setEfface(false);
            }}
            className="min-h-12 w-full rounded-xl border-2 border-[var(--encre)] bg-white px-3 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <p id="aide-pseudo" role={invalide ? 'alert' : undefined} className={invalide ? 'text-red-800' : 'text-sm'}>
            {invalide ? 'Choisis un pseudo de 2 à 24 caractères.' : '2 à 24 caractères, enregistrés sur cet appareil.'}
          </p>
          <button type="submit" className="jouet-bouton min-h-12 bg-[var(--soleil)] px-4">
            Enregistrer et explorer
          </button>
        </form>
        {erreur && <p role="alert" className="mt-4 text-red-800">{erreur}</p>}
        {efface && <p role="status" className="mt-4">Ton profil a été effacé.</p>}
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link to="/exploration" className="py-2 font-semibold underline">
            {profil ? 'Reprendre la visite' : 'Continuer en invité'}
          </Link>
          {profil && <button type="button" className="py-2 underline" onClick={effacer}>Effacer mon profil</button>}
        </div>
      </section>
    </div>
  );
}
