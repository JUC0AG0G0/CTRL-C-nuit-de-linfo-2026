import { useEffect, useRef } from 'react';
import { SURPRISES, type Surprise } from './surprises';

export default function CarteSurprise({ id, fermer }: Readonly<{ id: Surprise; fermer: () => void }>) {
  const carte = useRef<HTMLElement>(null);
  const surprise = SURPRISES[id];

  useEffect(() => {
    carte.current?.focus();
    const echap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fermer();
    };
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [id, fermer]);

  return (
    <section ref={carte} tabIndex={-1} role="dialog" aria-labelledby="titre-surprise" aria-describedby="message-surprise"
      className="jouet-panneau jouet-apparition absolute inset-x-3 bottom-24 z-30 mx-auto w-auto max-w-sm p-4 text-center md:bottom-16">
      <button type="button" className="jouet-bouton absolute top-2 right-2 h-10 w-10"
        onClick={fermer} aria-label="Fermer la surprise">✕</button>
      <span className="block text-5xl" aria-hidden="true">{surprise.emoji}</span>
      <h2 id="titre-surprise" className="mt-2 text-xl font-bold">{surprise.nom}</h2>
      <p id="message-surprise" className="mt-1">{surprise.message}</p>
    </section>
  );
}
