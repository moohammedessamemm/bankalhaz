import { Suspense } from 'react';
import { RoomClient } from '@/components/RoomClient';

export const instant = false;

export default async function RoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ host?: string }>;
}) {
  const { code } = await params;
  const sp = await searchParams;
  const cleanCode = decodeURIComponent(code).toUpperCase();
  const isHostIntent = sp.host === '1';

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sky-300 font-bold">
          جاري تحميل الغرفة...
        </div>
      }
    >
      <RoomClient roomCode={cleanCode} isHostIntent={isHostIntent} />
    </Suspense>
  );
}
