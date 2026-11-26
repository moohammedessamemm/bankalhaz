'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Globe, PlusCircle, ArrowRightCircle, Sparkles, ShieldCheck, Users } from 'lucide-react';
import { Dice3D } from '@/components/Dice3D';
import { FlagIcon } from '@/components/FlagIcon';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { AVATAR_COLORS } from '@/data/avatars';
import { t } from '@/data/i18n';
import { Language } from '@/types/game';

function generateRoomCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default function HomePage() {
  const router = useRouter();
  const [lang, setLang] = useState<Language>('ar');
  const [name, setName] = useState('');
  const [colorId, setColorId] = useState('sky');
  const [roomInput, setRoomInput] = useState('');

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const savedName = localStorage.getItem('bankalhaz_player_name');
      const savedColor = localStorage.getItem('bankalhaz_player_color');
      const savedLang = localStorage.getItem('bankalhaz_lang') as Language | null;
      if (savedName) setName(savedName);
      if (savedColor) setColorId(savedColor);
      if (savedLang) setLang(savedLang);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const tr = t(lang);

  const saveProfile = () => {
    const clean = name.trim() || (lang === 'ar' ? 'اللاعب' : 'Player');
    localStorage.setItem('bankalhaz_player_name', clean);
    localStorage.setItem('bankalhaz_player_color', colorId);
    if (!sessionStorage.getItem('bankalhaz_player_id')) {
      sessionStorage.setItem(
        'bankalhaz_player_id',
        `p-${Math.random().toString(36).slice(2, 10)}`
      );
    }
    return clean;
  };

  const handleCreateRoom = () => {
    saveProfile();
    const code = generateRoomCode().toUpperCase();
    router.push(`/room/${code}?host=1`);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    let code = roomInput.trim();
    if (!code) return;
    // Support pasting full room URL
    if (code.includes('/room/')) {
      const parts = code.split('/room/');
      code = parts[1]?.split(/[?#]/)[0] ?? '';
    }
    code = code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (!code) return;
    saveProfile();
    router.push(`/room/${code}`);
  };

  const toggleLang = () => {
    const next: Language = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    localStorage.setItem('bankalhaz_lang', next);
  };

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen flex flex-col justify-between p-4 sm:p-6 relative overflow-hidden"
    >
      {/* Blue ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[620px] h-[620px] rounded-full bg-sky-500/12 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[420px] h-[420px] rounded-full bg-blue-600/10 blur-[100px]" />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/30 font-black text-white text-lg">
            ب
          </div>
          <div>
            <div className="text-lg font-black text-white leading-none">{tr.brand}</div>
            <div className="text-[11px] font-bold tracking-widest text-sky-400">bankalhaz</div>
          </div>
        </div>

        <button
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/20 bg-[#0b1836]/80 hover:bg-[#11244f] px-3 py-2 text-xs font-bold text-slate-200 transition"
        >
          <Globe className="w-4 h-4 text-sky-400" />
          <span>{lang === 'ar' ? 'English' : 'عربي'}</span>
        </button>
      </header>

      {/* Main Card */}
      <main className="relative z-10 max-w-4xl w-full mx-auto my-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* Left / Hero Info */}
        <div className="space-y-5 text-center md:text-start">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3.5 py-1.5 text-xs font-bold text-sky-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>bankalhaz.vercel.app</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight">
            {tr.brand}
            <span className="block text-2xl sm:text-3xl font-extrabold text-sky-400 mt-1">
              {tr.tagline}
            </span>
          </h1>

          <div className="flex items-center justify-center md:justify-start gap-2.5 py-2">
            <FlagIcon code="PS" className="w-7 h-7 rounded-full ring-2 ring-sky-400/30" />
            <FlagIcon code="EG" className="w-7 h-7 rounded-full ring-2 ring-sky-400/30" />
            <FlagIcon code="SA" className="w-7 h-7 rounded-full ring-2 ring-sky-400/30" />
            <FlagIcon code="AE" className="w-7 h-7 rounded-full ring-2 ring-sky-400/30" />
            <FlagIcon code="BR" className="w-7 h-7 rounded-full ring-2 ring-sky-400/30" />
            <FlagIcon code="CN" className="w-7 h-7 rounded-full ring-2 ring-sky-400/30" />
            <FlagIcon code="GB" className="w-7 h-7 rounded-full ring-2 ring-sky-400/30" />
            <FlagIcon code="US" className="w-7 h-7 rounded-full ring-2 ring-sky-400/30" />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs text-slate-300">
            <div className="flex items-center gap-2 rounded-xl border border-sky-400/15 bg-[#0b1836]/70 p-3">
              <Users className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'غرف أونلاين برابط مباشر حتى 8 لاعبين + بوتات'
                  : 'Online rooms via direct link up to 8 players + bots'}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-sky-400/15 bg-[#0b1836]/70 p-3">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'مزاد، رهن، تبادل، وبناء مدن عند اكتمال الدولة'
                  : 'Auctions, mortgage, trade & full-country building'}
              </span>
            </div>
          </div>

          <div className="pt-2 flex justify-center md:justify-start">
            <Dice3D dice={[5, 6]} size="sm" />
          </div>
        </div>

        {/* Right / Create or Join Card */}
        <div className="rounded-3xl border border-sky-400/25 bg-[#0b1836]/90 p-6 shadow-[0_24px_80px_rgba(2,10,35,0.85)] space-y-5">
          <div className="flex items-center gap-3">
            <PlayerAvatar colorId={colorId} size="lg" active />
            <div className="flex-1">
              <label className="block text-xs font-bold text-sky-300 mb-1.5">
                {tr.yourName}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr.enterName}
                maxLength={18}
                className="w-full rounded-xl border border-sky-400/25 bg-[#071128] px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">
              {tr.chooseAvatar}
            </label>
            <div className="grid grid-cols-6 gap-2.5 place-items-center">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColorId(c.id)}
                  className={`rounded-full p-1 transition ${
                    colorId === c.id
                      ? 'ring-2 ring-sky-400 scale-110 bg-sky-500/20'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <PlayerAvatar colorId={c.id} size="md" />
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleCreateRoom}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 py-3.5 text-sm font-black text-white shadow-xl shadow-sky-500/30 transition cursor-pointer"
          >
            <PlusCircle className="w-5 h-5" />
            <span>{tr.createRoom}</span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-sky-400/15" />
            <span className="mx-3 text-[11px] font-bold text-slate-400">
              {lang === 'ar' ? 'أو ادخل برمز الغرفة' : 'OR JOIN A ROOM'}
            </span>
            <div className="flex-grow border-t border-sky-400/15" />
          </div>

          <form onSubmit={handleJoinRoom} className="flex gap-2">
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value)}
              placeholder={tr.roomCodePlaceholder}
              className="flex-1 rounded-xl border border-sky-400/25 bg-[#071128] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
              dir="ltr"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-[#11244f] hover:bg-[#193470] px-4 py-2.5 text-xs font-extrabold text-sky-200 transition cursor-pointer"
            >
              <ArrowRightCircle className="w-4 h-4" />
              <span>{tr.joinBtn}</span>
            </button>
          </form>
        </div>
      </main>

      <footer className="relative z-10 text-center text-[11px] text-slate-500">
        bankalhaz • {lang === 'ar' ? 'بنك الحظ أونلاين' : 'Bank Al-Haz Online'}
      </footer>
    </div>
  );
}
