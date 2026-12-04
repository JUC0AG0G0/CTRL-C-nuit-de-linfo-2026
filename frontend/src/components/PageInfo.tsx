import type { ReactNode } from 'react';
import RetourPlanete from './RetourPlanete';

type Props = Readonly<{
  titre: string;
  /** Texte d'introduction, affiché sous le titre. */
  chapo?: ReactNode;
  children: ReactNode;
}>;

/** Mise en page des pages de texte (à propos, pages légales, guide) : ciel, panneaux crème, bouton de retour en haut et en bas. */
export default function PageInfo({ titre, chapo, children }: Props) {
  return (
    <div className="min-h-dvh bg-[#161a4d] px-4 pt-10 pb-20">
      <article className="mx-auto flex max-w-3xl flex-col gap-6">
        <header className="jouet-panneau jouet-apparition flex flex-col gap-3 p-6 md:p-8">
          <RetourPlanete className="self-start" />
          <h1 className="m-0 text-3xl font-bold md:text-4xl">{titre}</h1>
          {chapo}
        </header>
        {children}
        <RetourPlanete className="self-center" />
      </article>
    </div>
  );
}

/** Un bloc de texte titré, dans un panneau crème. */
export function Section({ titre, children }: Readonly<{ titre: string; children: ReactNode }>) {
  return (
    <section className="jouet-panneau flex flex-col gap-3 p-6">
      <h2 className="m-0 text-2xl font-bold">{titre}</h2>
      {children}
    </section>
  );
}
