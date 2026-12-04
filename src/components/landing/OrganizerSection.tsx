'use client';

import Link from 'next/link';
import { m, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, BarChart3, QrCode, Sparkles, Tags } from 'lucide-react';
import { ORGANIZER_FEATURES } from './data';
import { Magnetic, Reveal } from './motion';
import SplitHeading from './SplitHeading';

const ICONS = [Sparkles, Tags, BarChart3, QrCode];

export default function OrganizerSection() {
  const reduce = useReducedMotion();

  return (
    <section id="organizer" className="grain relative scroll-mt-24 overflow-hidden border-b border-line bg-onyx py-20 sm:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-60 top-1/4 h-[640px] w-[640px] bg-[radial-gradient(circle,rgba(255,77,0,0.16),transparent_65%)]"
      />
      <div className="relative mx-auto grid max-w-7xl gap-16 px-4 sm:px-6  lg:px-8">
        <div>
          <Reveal y={20}>
            <p className="inline-block rotate-2 bg-tangerine px-3 py-1 text-xs font-bold uppercase tracking-[0.25em] text-ink">
              Untuk organizer
            </p>
          </Reveal>
          <SplitHeading className="mt-5 font-display text-[clamp(2.6rem,6.5vw,5rem)] font-extrabold uppercase leading-[0.88] tracking-tight">
            Kamu urus <span className="text-blaze">panggungnya.</span> Kami urus antreannya.
          </SplitHeading>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-mute">
              Dari gig kecil sampai festival besar. Jual tiket lewat app Tixo, pantau penjualan, dan
              check-in penonton tanpa ribet.
            </p>
          </Reveal>

          <h3 className="mt-10 font-display text-xl font-extrabold">Kelebihannya</h3>
          <m.ul
            className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            initial={reduce ? false : 'hidden'}
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
          >
            {ORGANIZER_FEATURES.map((f, i) => {
              const Icon = ICONS[i];
              return (
                <m.li
                  key={f.title}
                  variants={{
                    hidden: { opacity: 0, y: 12 },
                    show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
                  }}
                  className="rounded-2xl border-2 border-line bg-ink p-5"
                >
                  <Icon className="h-6 w-6 text-tangerine" />
                  <h3 className="mt-3 font-display text-lg font-extrabold">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mute">{f.body}</p>
                </m.li>
              );
            })}
          </m.ul>

          <Reveal delay={0.2} className="mt-10">
            <Magnetic>
              <Link
                href="/terms#organizer"
                className="group inline-flex items-center gap-3 rounded-full bg-blaze px-7 py-4 font-display text-lg font-extrabold text-ink transition-colors duration-300 hover:bg-tangerine"
              >
                Baca ketentuan organizer
                <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:rotate-45" />
              </Link>
            </Magnetic>
          </Reveal>
        </div>

      </div>
    </section>
  );
}
