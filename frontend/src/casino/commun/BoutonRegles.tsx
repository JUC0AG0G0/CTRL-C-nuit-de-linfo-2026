import { useState } from 'react';
import type { SlugMusee } from '../types';
import ModaleRegles from './ModaleRegles';

/** Bouton « Règles » d'un jeu, avec sa modale. */
export default function BoutonRegles({ slug }: Readonly<{ slug: SlugMusee }>) {
  const [ouverte, setOuverte] = useState(false);

  return (
    <>
      <button type="button" className="jouet-bouton px-4 py-2" onClick={() => setOuverte(true)}>
        <span aria-hidden="true">❓ </span>
        Règles
      </button>
      <ModaleRegles slug={slug} ouverte={ouverte} onFermer={() => setOuverte(false)} />
    </>
  );
}
