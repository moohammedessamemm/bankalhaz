import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Bank Al-Haz | bankalhaz — Play Online with Friends',
  description:
    'Online Monopoly / Bank Al-Haz board game — play with friends via invite link with Palestine, Egypt, Saudi Arabia, UAE & World maps, auctions, trading, and city building.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" className="h-full antialiased dark">
      <body className="min-h-full bg-[#060d1f] text-slate-100 font-sans selection:bg-sky-500/30 selection:text-sky-200">
        {children}
      </body>
    </html>
  );
}
