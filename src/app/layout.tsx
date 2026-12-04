import './globals.css';
import { PT_Sans } from 'next/font/google';
import ErrorBoundary from '@/components/common/ErrorBoundary';

const ptSans = PT_Sans({
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-pt-sans',
  display: 'swap',
  // Tidak di-preload: landing memakai font lain.
  preload: false,
});

export const metadata = {
  title: 'Tixo — Tiket konser favoritmu',
  description: 'Beli tiket konser resmi lewat app Tixo, atau jadi organizer dan jual tiket acaramu.',
  icons: {
    icon: '/LogoTixo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full dark" suppressHydrationWarning>
      <head>
        {/* Pasang tema landing sebelum paint agar mode terang tidak berkedip gelap. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(JSON.parse(localStorage.getItem('conserid.theme.landing'))==='light')document.documentElement.dataset.landing='light'}catch(e){}" }} />
      </head>
      <body
        suppressHydrationWarning
        className={`${ptSans.variable} min-h-screen flex flex-col bg-[#09090B] text-[#FFFFFF] font-sans antialiased`}
      >
        <ErrorBoundary>
          <div className="flex-1 flex flex-col min-h-0">{children}</div>
        </ErrorBoundary>
      </body>
    </html>
  );
}
