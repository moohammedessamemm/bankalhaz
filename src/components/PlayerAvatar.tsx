import { getAvatarColor } from '@/data/avatars';

interface PlayerAvatarProps {
  colorId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  active?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-5 h-5',
  sm: 'w-7 h-7',
  md: 'w-9 h-9',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
};

export function PlayerAvatar({
  colorId,
  size = 'md',
  active = false,
  className = '',
}: PlayerAvatarProps) {
  const color = getAvatarColor(colorId);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full select-none transition-transform ${
        SIZE_MAP[size]
      } ${active ? 'ring-2 ring-sky-300 ring-offset-2 ring-offset-[#0a152e] scale-105' : ''} ${className}`}
      style={{
        background: `radial-gradient(circle at 35% 28%, ${color.highlight}, ${color.hex} 70%)`,
        boxShadow: active
          ? `0 0 18px ${color.hex}cc`
          : `0 2px 8px rgba(0,0,0,0.45)`,
      }}
    >
      {/* Googly Eyes matching screenshot */}
      <div className="flex items-center justify-center gap-[12%] w-[62%] translate-y-[6%]">
        <div className="relative w-[42%] aspect-square rounded-full bg-white shadow-inner flex items-center justify-center">
          <div className="w-[48%] h-[48%] rounded-full bg-[#0b1224] translate-x-[12%] translate-y-[8%]" />
        </div>
        <div className="relative w-[42%] aspect-square rounded-full bg-white shadow-inner flex items-center justify-center">
          <div className="w-[48%] h-[48%] rounded-full bg-[#0b1224] translate-x-[12%] translate-y-[8%]" />
        </div>
      </div>
    </div>
  );
}
