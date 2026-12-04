'use client';

import { useRef, type ReactNode } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import MotionProvider from '@/components/landing/MotionProvider';
import { useGsap } from '@/lib/gsap';

const ease = [0.22, 1, 0.36, 1] as const;

/** Intro hero halaman info: Framer, satu kali saat dimuat, berurutan. */
export function HeroIntro({ children }: { children: ReactNode[] }) {
  const reduced = useReducedMotion();
  return (
    <MotionProvider>
      {children.filter(Boolean).map((child, i) => (
        <m.div
          key={i}
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08 * i, ease }}
        >
          {child}
        </m.div>
      ))}
    </MotionProvider>
  );
}

/** Isi halaman: elemen [data-reveal] muncul saat digulir (GSAP ScrollTrigger, sekali). */
export function ScrollReveal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGsap(({ gsap, ScrollTrigger }) => {
    // GSAP mulai saat browser senggang; elemen yang sudah terlihat tidak disembunyikan agar tidak berkedip.
    const below = gsap.utils.toArray<HTMLElement>('[data-reveal]').filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    if (!below.length) return;
    gsap.set(below, { opacity: 0, y: 32 });
    ScrollTrigger.batch(below, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }),
    });
  }, root);
  return <div ref={root}>{children}</div>;
}
