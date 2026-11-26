import Image from 'next/image';
import Link from 'next/link';
import { Dices, Layers, Play, Users } from 'lucide-react';
import { GamesHeader } from '@/components/GamesHeader';

const games = [
  {
    href: '/bank-al-haz',
    name: 'بنك الحظ',
    cover: '/games/bank-al-haz.webp',
    description: 'ارمِ النرد، واشترِ مدن وادخل مزادات مع صحابك.',
    mode: 'أونلاين مع أصحابك',
    icon: Dices,
    theme: 'bg-[#14203e] hover:border-[#83b2fc]/75',
    accent: 'bg-[#a7c8ff] text-[#121d38]',
    label: 'لعبة لوحية',
  },
  {
    href: '/wesh-we-dahr',
    name: 'وشّ وضهر',
    cover: '/games/wesh-we-dahr.webp',
    description: 'افتكر مكان الكروت وبدّل بذكاء عشان تخلّص بأقل نقاط.',
    mode: 'على نفس الجهاز أو ضد الكمبيوتر',
    icon: Layers,
    theme: 'bg-[#2a1931] hover:border-[#ffab91]/75',
    accent: 'bg-[#ffc1a8] text-[#391b23]',
    label: 'لعبة كروت',
  },
];

export default function HomePage() {
  return (
    <div lang="ar-EG" dir="rtl" className="min-h-dvh bg-[radial-gradient(ellipse_at_75%_0%,#31243b_0%,#171321_49%,#14111d_100%)] text-[#fff5e6]">
      <GamesHeader />
      <main className="mx-auto w-full max-w-6xl px-5 pt-11 pb-14 sm:px-8 sm:pt-16">
        <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-[1.05] font-black tracking-tight">اختار لعبتك<span className="text-[#e2fd92]">.</span></h1>
        <p className="mt-4 text-base text-[#cfc3d7] sm:text-lg">العب مع صحابك أونلاين، أو اتجمّعوا على جهاز واحد.</p>
        <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:mt-10 lg:gap-6" aria-label="الألعاب">
          {games.map((game) => {
            const Icon = game.icon;
            return (
              <li key={game.href} className="min-w-0">
                <Link
                  href={game.href}
                  aria-label={`العب ${game.name}`}
                  className={`group flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-white/12 shadow-[0_16px_42px_#08071066] transition-[border-color,transform] outline-offset-4 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#e2fd92] motion-reduce:transition-none ${game.theme}`}
                >
                  <div className="relative aspect-[1.8] overflow-hidden border-b border-white/10">
                    <Image
                      src={game.cover}
                      fill
                      sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1152px) 46vw, 532px"
                      loading="eager"
                      alt=""
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.035] motion-reduce:transition-none"
                    />
                    <span className="absolute start-4 top-4 inline-flex items-center gap-2 rounded-lg bg-[#151020]/90 px-2.5 py-1.5 text-sm font-bold text-[#fff5e6] backdrop-blur-sm">
                      <Icon className="size-4" aria-hidden="true" />
                      {game.label}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-4 px-5 pt-5 pb-5 sm:px-6">
                    <div className="space-y-2">
                      <h2 className="text-[2rem] leading-tight font-black">{game.name}</h2>
                      <p className="text-base leading-relaxed text-[#ddd2e0]">{game.description}</p>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#d7ccdf]">
                        <Users className="size-4" aria-hidden="true" />
                        {game.mode}
                      </span>
                      <span className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-black ${game.accent}`}>
                        <Play className="size-4 fill-current" aria-hidden="true" />
                        العب
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
