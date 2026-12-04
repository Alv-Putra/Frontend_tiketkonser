import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { brandFonts } from '@/app/fonts';
import TixoLogo from '@/components/landing/TixoLogo';
import LandingFooter from '@/components/landing/LandingFooter';
import { HeroIntro, ScrollReveal } from './InfoMotion';

/** Kerangka halaman informasi (tentang, bantuan, legal) dengan gaya landing Tixo. */
export default function InfoLayout({ eyebrow, title, intro, children }: {
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={`${brandFonts} min-h-screen bg-ink font-body text-white selection:bg-blaze selection:text-ink`}>
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <TixoLogo />
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-mute transition-colors hover:text-white">
            <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.5} />
            Beranda
          </Link>
        </div>
      </header>
      <main>
        <section className="grain border-b border-line">
          <div className="mx-auto max-w-7xl px-4 pb-14 pt-16 sm:px-6 sm:pt-20 lg:px-8">
            <HeroIntro>
              <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-tangerine">{eyebrow}</p>
              <h1 className="mt-4 max-w-4xl font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold uppercase leading-[0.9] tracking-tight">{title}</h1>
              {intro && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-mute">{intro}</div>}
            </HeroIntro>
          </div>
        </section>
        <ScrollReveal><div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">{children}</div></ScrollReveal>
      </main>
      <LandingFooter />
    </div>
  );
}
