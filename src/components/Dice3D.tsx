'use client';

interface Dice3DProps {
  dice: [number, number];
  rollSeq?: number;
  size?: 'sm' | 'lg';
}

export const DICE_ROLL_MS = 480;

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Target rotations so each face faces the viewer with a realistic 3D isometric tilt
const TARGET_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x: -18, y: 22 },
  2: { x: -18, y: 112 },
  3: { x: -108, y: 22 },
  4: { x: 72, y: 22 },
  5: { x: -18, y: -68 },
  6: { x: -18, y: 202 },
};

function DieFace({
  value,
  transform,
  cubePx,
}: {
  value: number;
  transform: string;
  cubePx: number;
}) {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const pad = cubePx >= 60 ? 'p-2.5' : 'p-1.5';
  const pipSize = cubePx >= 60 ? 'w-2.5 h-2.5' : 'w-1.5 h-1.5';

  return (
    <div
      style={{
        width: cubePx,
        height: cubePx,
        transform,
        backfaceVisibility: 'hidden',
      }}
      className={`absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center rounded-xl ${pad} bg-gradient-to-br from-white via-slate-100 to-slate-200 border border-slate-300/80 shadow-[inset_0_0_10px_rgba(15,23,42,0.12)]`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`${pipSize} rounded-full ${
            pips.includes(idx)
              ? value === 1
                ? 'bg-sky-600 shadow-sm opacity-100'
                : 'bg-[#0f172a] opacity-100'
              : 'opacity-0'
          }`}
        />
      ))}
    </div>
  );
}

function CubeDie({
  value,
  rollSeq,
  tiltOffsetY,
  cubePx,
}: {
  value: number;
  rollSeq: number;
  tiltOffsetY: number;
  cubePx: number;
}) {
  const half = cubePx / 2;
  const target = TARGET_ROTATIONS[value] ?? TARGET_ROTATIONS[1];
  const spinX = rollSeq * 360 + target.x;
  const spinY = rollSeq * 360 + target.y + tiltOffsetY;

  return (
    <div
      style={{
        width: cubePx,
        height: cubePx,
        perspective: '520px',
      }}
      className="relative"
    >
      <div
        style={{
          width: cubePx,
          height: cubePx,
          transformStyle: 'preserve-3d',
          transform: `rotateX(${spinX}deg) rotateY(${spinY}deg)`,
          transition: `transform ${DICE_ROLL_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
        className="relative"
      >
        <DieFace value={1} cubePx={cubePx} transform={`rotateY(0deg) translateZ(${half}px)`} />
        <DieFace value={2} cubePx={cubePx} transform={`rotateY(-90deg) translateZ(${half}px)`} />
        <DieFace value={3} cubePx={cubePx} transform={`rotateX(90deg) translateZ(${half}px)`} />
        <DieFace value={4} cubePx={cubePx} transform={`rotateX(-90deg) translateZ(${half}px)`} />
        <DieFace value={5} cubePx={cubePx} transform={`rotateY(90deg) translateZ(${half}px)`} />
        <DieFace value={6} cubePx={cubePx} transform={`rotateY(180deg) translateZ(${half}px)`} />
      </div>
      {/* Soft 3D drop shadow */}
      <div className="pointer-events-none mx-auto mt-2 h-2.5 w-[80%] rounded-full bg-black/45 blur-sm" />
    </div>
  );
}

export function Dice3D({ dice, rollSeq = 0, size = 'lg' }: Dice3DProps) {
  const cubePx = size === 'lg' ? 62 : 40;

  return (
    <div className="flex items-center justify-center gap-6 sm:gap-8 py-1 select-none" dir="ltr">
      <CubeDie value={dice[0]} rollSeq={rollSeq} tiltOffsetY={0} cubePx={cubePx} />
      <CubeDie value={dice[1]} rollSeq={rollSeq} tiltOffsetY={-42} cubePx={cubePx} />
    </div>
  );
}
