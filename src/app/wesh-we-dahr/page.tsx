import type { Metadata } from 'next';
import { GamesHeader } from '@/components/GamesHeader';
import { WeshWeDahr } from '@/components/WeshWeDahr';

export const metadata: Metadata = {
  title: 'وشّ وضهر | الطاولة',
  description: 'لعبة كروت وذاكرة لاثنين إلى أربعة على نفس الجهاز، أو لاعب ضد الكمبيوتر.',
};

export default function WeshWeDahrPage() {
  return (
    <div lang="ar-EG" dir="rtl" className="min-h-dvh bg-[radial-gradient(ellipse_at_70%_0%,#342038_0%,#181321_58%,#14101c_100%)] text-[#fff3e4]">
      <GamesHeader showLibraryLink />
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-12 sm:px-8 sm:pt-9">
        <WeshWeDahr />
      </main>
    </div>
  );
}
