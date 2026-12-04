import { Armchair, QrCode, ShieldCheck, Timer } from 'lucide-react';
import { Reveal } from './motion';
import SplitHeading from './SplitHeading';

// Fakta dari alur backend (reservasi kursi, QR sekali pakai, review admin); ubah bila aturannya berubah.
const POINTS = [
  { icon: Armchair, title: 'Pilih kursinya sendiri', body: 'Denah kursi tampil apa adanya. Setelah masuk ke akunmu, status tiap kursi ikut berubah saat orang lain membeli.' },
  { icon: Timer, title: 'Kursimu ditahan', body: 'Selama kamu membayar, kursi yang kamu pilih dikunci. Tidak ada dua orang yang membayar kursi yang sama.' },
  { icon: QrCode, title: 'QR sekali pakai', body: 'Setiap e-ticket hanya bisa dipindai satu kali di gerbang. Tiket ganda dan tangkapan layar bekas langsung ditolak.' },
  { icon: ShieldCheck, title: 'Event diperiksa admin', body: 'Organizer diverifikasi dan setiap event ditinjau sebelum tayang, jadi yang kamu beli memang ada.' },
];

/** Kenapa tiket di Tixo aman: fakta produk, bukan daftar event. */
export default function TrustSection() {
  return (
    <section id="aman" className="scroll-mt-24 border-b border-line py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SplitHeading className="max-w-2xl font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold uppercase leading-[0.9] tracking-tight">
            Tiketmu <span className="text-blaze">asli.</span> Kursimu <span className="text-outline">punyamu.</span>
          </SplitHeading>
          <Reveal delay={0.2} className="max-w-sm text-mute">
            Dari memilih kursi sampai lewat gerbang, setiap langkah dijaga supaya tidak ada calo dan tiket ganda.
          </Reveal>
        </div>

        <ol className="mt-14 grid gap-px overflow-hidden rounded-3xl border-2 border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {POINTS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="bg-ink">
              <Reveal delay={0.08 * i} className="h-full p-7">
                <div className="flex items-center justify-between">
                  <Icon aria-hidden="true" strokeWidth={1.5} className="size-7 text-tangerine" />
                  <span className="font-mono text-sm font-bold tabular-nums text-mute">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="mt-8 font-display text-2xl font-extrabold leading-tight">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-mute">{body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
