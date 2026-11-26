import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'الطاولة | مكتبة ألعاب',
  description: 'العب بنك الحظ أونلاين مع أصحابك، أو جرّب وشّ وضهر، لعبة كروت وذاكرة.',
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
