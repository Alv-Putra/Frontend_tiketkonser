import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import InfoLayout from '@/components/info/InfoLayout';
import AppButtons from '@/components/landing/AppButtons';
import { AUDIENCE_STEPS, ORGANIZER_FEATURES, ORGANIZER_HREF } from '@/components/landing/data';

export default function AboutPage() {
  return (
    <InfoLayout
      eyebrow="Tentang kami"
      title={<>Tiket konser yang <span className="text-blaze">jelas</span> dari awal sampai gerbang</>}
      intro="Tixo mempertemukan penonton dan penyelenggara konser. Penonton membeli tiket resmi lewat aplikasi, organizer mengelola event dan check-in lewat dashboard web."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <section data-reveal aria-labelledby="untuk-penonton" className="rounded-3xl border-2 border-line bg-onyx p-6 sm:p-8">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-tangerine">Untuk penonton</p>
          <h2 id="untuk-penonton" className="mt-3 font-display text-3xl font-extrabold uppercase leading-none tracking-tight">Beli di app, masuk pakai QR</h2>
          <ol className="mt-6 space-y-5">
            {AUDIENCE_STEPS.map((step) => (
              <li key={step.no} className="flex gap-4">
                <span className="font-mono text-sm font-bold tabular-nums text-tangerine">{step.no}</span>
                <div>
                  <p className="font-semibold">{step.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-mute">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-8"><AppButtons /></div>
        </section>

        <section data-reveal aria-labelledby="untuk-organizer" className="rounded-3xl border-2 border-line bg-ink p-6 sm:p-8">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-tangerine">Untuk organizer</p>
          <h2 id="untuk-organizer" className="mt-3 font-display text-3xl font-extrabold uppercase leading-none tracking-tight">Kamu urus panggungnya</h2>
          <ul className="mt-6 space-y-5">
            {ORGANIZER_FEATURES.map((feature) => (
              <li key={feature.title}>
                <p className="font-semibold">{feature.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-mute">{feature.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href={ORGANIZER_HREF} className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-display font-extrabold text-ink transition-colors hover:bg-blaze">
              Daftar jadi organizer
              <ArrowUpRight aria-hidden="true" className="size-5 transition-transform group-hover:rotate-45" />
            </Link>
            <Link href="/terms#organizer" className="text-sm font-semibold text-mute underline underline-offset-4 hover:text-white">Ketentuan organizer</Link>
          </div>
        </section>
      </div>
    </InfoLayout>
  );
}
