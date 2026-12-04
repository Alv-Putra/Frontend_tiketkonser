import Link from 'next/link';
import { ChevronDown, Mail } from 'lucide-react';
import InfoLayout from '@/components/info/InfoLayout';
import { SUPPORT_EMAIL } from '@/components/landing/data';

const FAQ = [
  {
    title: 'Akun',
    items: [
      ['Bagaimana cara membuat akun?', 'Daftar di aplikasi Tixo atau lewat halaman Daftar di web dengan nama, email, dan kata sandi. Cek email untuk mengaktifkan akun.'],
      ['Lupa kata sandi?', 'Pilih "Lupa kata sandi" di halaman masuk, lalu ikuti tautan reset yang dikirim ke emailmu.'],
      ['Bisa masuk pakai media sosial?', 'Belum. Untuk sekarang masuk memakai email dan kata sandi.'],
    ],
  },
  {
    title: 'Tiket',
    items: [
      ['Di mana saya membeli tiket?', 'Pembelian dan pembayaran tiket hanya lewat aplikasi mobile Tixo. Web dipakai untuk melihat konser dan denah kursi.'],
      ['Di mana e-ticket saya?', 'E-ticket ber-QR tersimpan di aplikasi Tixo setelah pembayaran berhasil. Masuk dengan akun yang sama untuk melihatnya.'],
      ['Bagaimana check-in di venue?', 'Tunjukkan QR di aplikasi ke petugas. Setiap QR hanya bisa dipakai sekali, jadi tiket ganda langsung ditolak.'],
      ['Bisa refund?', 'Bisa untuk event yang dibatalkan, jadwal yang berubah signifikan, atau kesalahan teknis dari kami. Detailnya ada di kebijakan refund.'],
    ],
  },
  {
    title: 'Organizer',
    items: [
      ['Bagaimana jadi organizer?', 'Daftar di halaman organizer dengan akta PT/CV, NIB, NPWP, dan KTP penanggung jawab. Admin memeriksa berkasmu sebelum kamu bisa membuat event.'],
      ['Berapa lama event direview?', 'Admin meninjau event paling lambat 3×24 jam setelah diajukan. Bila ditolak, alasannya tercantum dan event bisa diperbaiki lalu diajukan lagi.'],
      ['Apa yang wajib ada sebelum mengajukan event?', 'Minimal satu kelas tiket dan denah kursi. Berkas izin acara boleh menyusul.'],
    ],
  },
];

export default function HelpPage() {
  return (
    <InfoLayout eyebrow="Bantuan" title="Ada yang bisa dibantu?" intro="Jawaban singkat untuk pertanyaan yang paling sering masuk. Tidak ketemu? Kirim email ke kami.">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-12">
          {FAQ.map((group) => (
            <section key={group.title} data-reveal aria-labelledby={`faq-${group.title}`}>
              <h2 id={`faq-${group.title}`} className="font-display text-2xl font-extrabold uppercase tracking-tight">{group.title}</h2>
              <div className="mt-4 divide-y divide-line border-y border-line">
                {group.items.map(([question, answer]) => (
                  <details key={question} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold transition-colors hover:text-tangerine focus-visible:outline-2 focus-visible:outline-blaze [&::-webkit-details-marker]:hidden">
                      {question}
                      <ChevronDown aria-hidden="true" strokeWidth={1.5} className="size-5 shrink-0 text-mute transition-transform group-open:rotate-180" />
                    </summary>
                    <p className="pb-5 pr-8 leading-relaxed text-mute">{answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside data-reveal className="ticket-notch h-fit rounded-3xl border-2 border-line bg-onyx p-6 lg:sticky lg:top-8">
          <Mail aria-hidden="true" strokeWidth={1.5} className="size-6 text-tangerine" />
          <h2 className="mt-4 font-display text-xl font-extrabold">Masih bingung?</h2>
          <p className="mt-2 text-sm leading-relaxed text-mute">Sertakan nomor pesanan bila pertanyaanmu soal tiket.</p>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-5 inline-flex rounded-full bg-blaze px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-tangerine">
            {SUPPORT_EMAIL}
          </a>
          <ul className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
            {[['Syarat & ketentuan', '/terms'], ['Kebijakan privasi', '/privacy'], ['Kebijakan refund', '/refund']].map(([label, href]) => (
              <li key={href}><Link href={href} className="text-mute underline-offset-4 hover:text-white hover:underline">{label}</Link></li>
            ))}
          </ul>
        </aside>
      </div>
    </InfoLayout>
  );
}
