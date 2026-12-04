import type { MessageCoach } from '../../casino/types';

interface Props {
  message: MessageCoach | null;
}

/** Conseils du coach ; la région live existe toujours, pour que chaque nouveau message soit annoncé. */
export default function PanneauCoach({ message }: Readonly<Props>) {
  return (
    <section aria-label="Coach" aria-live="polite" className="jouet-panneau min-h-12 px-4 py-3">
      {message && (
        <p className="m-0">
          <span aria-hidden="true">🦉 </span>
          {message.message}
        </p>
      )}
    </section>
  );
}
