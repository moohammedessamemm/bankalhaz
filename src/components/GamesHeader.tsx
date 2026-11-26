import Link from 'next/link';
import { Dices, LayoutGrid } from 'lucide-react';

export function GamesHeader({ showLibraryLink = false }: { showLibraryLink?: boolean }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-8">
      <Link href="/" className="inline-flex items-center gap-3 text-lg font-black text-[#fff5e6]">
        <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[#e2fd92] text-[#181424]">
          <Dices className="size-[22px]" aria-hidden="true" />
        </span>
        الطاولة
      </Link>
      {showLibraryLink && (
        <Link href="/" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-bold text-[#dbd1e1] transition hover:bg-white/10 hover:text-white">
          <LayoutGrid className="size-4" aria-hidden="true" />
          مكتبة الألعاب
        </Link>
      )}
    </header>
  );
}
