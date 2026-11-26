import { Suspense } from 'react';
import type { Metadata } from 'next';
import { RoomClient } from '@/components/RoomClient';

export const instant = false;
export const metadata: Metadata = {
  title: 'Bank Al-Haz | Game Room',
  description: 'Play Bank Al-Haz with friends via an invite link.',
};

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
          Loading room...
        </div>
      }
    >
      <RoomClient roomCode={cleanCode} isHostIntent={isHostIntent} />
    </Suspense>
  );
}
