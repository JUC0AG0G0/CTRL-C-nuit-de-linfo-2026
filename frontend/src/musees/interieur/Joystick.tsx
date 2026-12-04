import { type PointerEvent, useRef, useState } from 'react';

interface Props {
  /** Direction (x, z) de longueur ≤ 1 ; le haut du joystick = nord (-z). */
  onDirection: (x: number, z: number) => void;
}

/** Joystick tactile (affiché seulement sur les écrans tactiles ; le clavier et la liste restent disponibles). */
export default function Joystick({ onDirection }: Readonly<Props>) {
  const base = useRef<HTMLDivElement>(null);
  const doigt = useRef<number | null>(null);
  const [bouton, setBouton] = useState({ x: 0, y: 0 });

  const suivre = (e: PointerEvent<HTMLDivElement>) => {
    const rect = base.current?.getBoundingClientRect();
    if (!rect?.width) return;
    const rayon = rect.width / 2;
    const dx = e.clientX - (rect.left + rayon);
    const dy = e.clientY - (rect.top + rayon);
    const d = Math.hypot(dx, dy);
    const k = d > rayon ? rayon / d : 1;
    setBouton({ x: dx * k, y: dy * k });
    onDirection((dx * k) / rayon, (dy * k) / rayon);
  };

  const lacher = () => {
    doigt.current = null;
    setBouton({ x: 0, y: 0 });
    onDirection(0, 0);
  };

  return (
    <div
      ref={base}
      aria-hidden="true"
      data-testid="joystick"
      className="absolute bottom-44 left-4 z-10 hidden h-28 w-28 touch-none rounded-full border-[3px] border-[var(--encre)] bg-[var(--creme)]/80 shadow-[0_5px_0_var(--encre)] select-none [@media(pointer:coarse)]:block md:bottom-6"
      onPointerDown={(e) => {
        doigt.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        suivre(e);
      }}
      onPointerMove={(e) => {
        if (doigt.current === e.pointerId) suivre(e);
      }}
      onPointerUp={lacher}
      onPointerCancel={lacher}
    >
      <span
        className="absolute top-1/2 left-1/2 -mt-6 -ml-6 h-12 w-12 rounded-full border-[3px] border-[var(--encre)] bg-[var(--soleil)]"
        style={{ transform: `translate(${bouton.x}px, ${bouton.y}px)` }}
      />
    </div>
  );
}
