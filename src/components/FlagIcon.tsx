import { FlagCode } from '@/types/game';

interface FlagIconProps {
  code?: FlagCode;
  className?: string;
}

export function FlagIcon({ code, className = 'w-5 h-5' }: FlagIconProps) {
  if (!code) return null;

  return (
    <svg viewBox="0 0 36 36" className={className} aria-label={code}>
      <defs>
        <clipPath id={`clip-${code}`}>
          <circle cx="18" cy="18" r="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip-${code})`}>
        {code === 'PS' && (
          <>
            <rect width="36" height="12" y="0" fill="#111827" />
            <rect width="36" height="12" y="12" fill="#ffffff" />
            <rect width="36" height="12" y="24" fill="#16a34a" />
            <polygon points="0,0 18,18 0,36" fill="#dc2626" />
          </>
        )}
        {code === 'EG' && (
          <>
            <rect width="36" height="12" y="0" fill="#ce1126" />
            <rect width="36" height="12" y="12" fill="#ffffff" />
            <rect width="36" height="12" y="24" fill="#111827" />
            <circle cx="18" cy="18" r="3" fill="#c09300" />
          </>
        )}
        {code === 'SA' && (
          <>
            <rect width="36" height="36" fill="#006c35" />
            <rect x="8" y="13" width="20" height="4" rx="2" fill="#ffffff" opacity="0.9" />
            <rect x="10" y="21" width="16" height="2" rx="1" fill="#ffffff" />
          </>
        )}
        {code === 'AE' && (
          <>
            <rect width="36" height="12" y="0" fill="#00732f" />
            <rect width="36" height="12" y="12" fill="#ffffff" />
            <rect width="36" height="12" y="24" fill="#111827" />
            <rect width="10" height="36" x="0" fill="#ff0000" />
          </>
        )}
        {code === 'BR' && (
          <>
            <rect width="36" height="36" fill="#009c3b" />
            <polygon points="18,4 33,18 18,32 3,18" fill="#ffdf00" />
            <circle cx="18" cy="18" r="7" fill="#002776" />
            <path d="M11 17 Q18 14 25 19" stroke="#ffffff" strokeWidth="1.5" fill="none" />
          </>
        )}
        {code === 'IT' && (
          <>
            <rect width="12" height="36" x="0" fill="#009246" />
            <rect width="12" height="36" x="12" fill="#ffffff" />
            <rect width="12" height="36" x="24" fill="#ce2b37" />
          </>
        )}
        {code === 'DE' && (
          <>
            <rect width="36" height="12" y="0" fill="#111827" />
            <rect width="36" height="12" y="12" fill="#dd0000" />
            <rect width="36" height="12" y="24" fill="#ffce00" />
          </>
        )}
        {code === 'CN' && (
          <>
            <rect width="36" height="36" fill="#de2910" />
            <polygon points="9,6 10.5,10.5 15,10.5 11.2,13 12.6,17.5 9,14.8 5.4,17.5 6.8,13 3,10.5 7.5,10.5" fill="#ffde00" />
            <circle cx="17" cy="6" r="1.3" fill="#ffde00" />
            <circle cx="19" cy="10" r="1.3" fill="#ffde00" />
            <circle cx="19" cy="14" r="1.3" fill="#ffde00" />
            <circle cx="16" cy="17" r="1.3" fill="#ffde00" />
          </>
        )}
        {code === 'FR' && (
          <>
            <rect width="12" height="36" x="0" fill="#0055a4" />
            <rect width="12" height="36" x="12" fill="#ffffff" />
            <rect width="12" height="36" x="24" fill="#ef4135" />
          </>
        )}
        {code === 'GB' && (
          <>
            <rect width="36" height="36" fill="#012169" />
            <path d="M0,0 L36,36 M36,0 L0,36" stroke="#ffffff" strokeWidth="6" />
            <path d="M0,0 L36,36 M36,0 L0,36" stroke="#c8102e" strokeWidth="3" />
            <path d="M18,0 V36 M0,18 H36" stroke="#ffffff" strokeWidth="8" />
            <path d="M18,0 V36 M0,18 H36" stroke="#c8102e" strokeWidth="5" />
          </>
        )}
        {code === 'US' && (
          <>
            <rect width="36" height="36" fill="#ffffff" />
            {[0, 6, 12, 18, 24, 30].map((y) => (
              <rect key={y} width="36" height="3" y={y} fill="#b22234" />
            ))}
            <rect width="18" height="18" fill="#3c3b6e" />
            <circle cx="5" cy="5" r="1.2" fill="#ffffff" />
            <circle cx="11" cy="5" r="1.2" fill="#ffffff" />
            <circle cx="8" cy="9" r="1.2" fill="#ffffff" />
            <circle cx="5" cy="13" r="1.2" fill="#ffffff" />
            <circle cx="11" cy="13" r="1.2" fill="#ffffff" />
          </>
        )}
      </g>
    </svg>
  );
}
