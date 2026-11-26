'use client';

import { useEffect, useState } from 'react';

interface Dice3DProps {
  dice: [number, number];
  rolling?: boolean;
  size?: 'sm' | 'lg';
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function SingleDie({
  value,
  tiltClass,
  rollingClass,
  size,
}: {
  value: number;
  tiltClass: string;
  rollingClass: string;
  size: 'sm' | 'lg';
}) {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const dim =
    size === 'lg'
      ? 'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl p-2.5'
      : 'w-10 h-10 rounded-xl p-1.5';
  const pipSize = size === 'lg' ? 'w-2.5 h-2.5 sm:w-3 sm:h-3' : 'w-1.5 h-1.5';

  return (
    <div
      className={`${dim} ${
        rollingClass || tiltClass
      } relative grid grid-cols-3 grid-rows-3 place-items-center bg-gradient-to-br from-white via-slate-100 to-slate-300 shadow-[0_14px_30px_rgba(2,12,35,0.7),inset_0_-3px_6px_rgba(148,163,184,0.45)] border border-white/80 transition-transform duration-300`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`${pipSize} rounded-full transition-opacity ${
            pips.includes(idx)
              ? value === 1
                ? 'bg-sky-600 shadow-inner opacity-100'
                : 'bg-[#0f172a] opacity-100'
              : 'opacity-0'
          }`}
        />
      ))}
    </div>
  );
}

export function Dice3D({ dice, rolling = false, size = 'lg' }: Dice3DProps) {
  const [spinDice, setSpinDice] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (!rolling) {
      const raf = requestAnimationFrame(() => setSpinDice(null));
      return () => cancelAnimationFrame(raf);
    }

    const interval = setInterval(() => {
      setSpinDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 65);

    return () => clearInterval(interval);
  }, [rolling]);

  const shown = spinDice ?? dice;

  return (
    <div className="flex items-center justify-center gap-3.5 sm:gap-5 select-none" dir="ltr">
      <SingleDie
        value={shown[0]}
        tiltClass="-rotate-6"
        rollingClass={rolling ? 'animate-dice-left' : ''}
        size={size}
      />
      <SingleDie
        value={shown[1]}
        tiltClass="rotate-6"
        rollingClass={rolling ? 'animate-dice-right' : ''}
        size={size}
      />
    </div>
  );
}
