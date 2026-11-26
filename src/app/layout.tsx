import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'بنك الحظ | bankalhaz — العب أونلاين مع أصحابك',
  description:
    'لعبة بنك الحظ (مونوبولي) أونلاين مع أصحابك — خريطة فلسطين ومصر والسعودية والإمارات والعالم، مزادات، تبادل، وبناء مدن.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className="h-full antialiased dark">
      <body className="min-h-full bg-[#060d1f] text-slate-100 font-sans selection:bg-sky-500/30 selection:text-sky-200">
        {children}
      </body>
    </html>
  );
}
