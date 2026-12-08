'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  Ticket,
  ShieldCheck,
  Check,
  Plus,
  Minus,
  Sparkles,
  HelpCircle,
  AlertCircle,
  Share2,
  Users,
  Music,
  CreditCard,
  Smartphone,
  QrCode,
  Lock,
  Download
} from 'lucide-react';
import StatusBadge from '@/components/workspace/StatusBadge';
import TixoLogo from '@/components/landing/TixoLogo';
import festivalService from '@/services/festivalService';
import PublicSeatMap from '@/components/seatmap/PublicSeatMap';

const time = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const day = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
const GENERIC_BENEFITS = ['Akses area festival resmi', 'Konfirmasi instan & e-ticket QR Code', 'Pajak dan biaya masuk termasuk'];

/** Bentuk tampilan dari data festivalService; tanpa campuran data contoh. */
function toConcertView(live) {
  const ticketTypes = (live.ticketTypes || []).map((t, idx) => {
    const sold = Number(t.sold || 0);
    const quota = Number(t.quota || 0);
    const soldOut = t.status === 'sold_out' || (quota > 0 && sold >= quota);
    return {
      ...t,
      id: String(t.id || `ticket-${idx}`),
      name: t.name || 'General Admission',
      price: Number(t.price || 0),
      formattedPrice: `Rp${Number(t.price || 0).toLocaleString('id-ID')}`,
      quota: soldOut ? 'Habis' : quota > 0 ? `Tersisa ${quota - sold} tiket` : 'Tersedia',
      benefits: Array.isArray(t.benefits) && t.benefits.length > 0 ? t.benefits : GENERIC_BENEFITS,
    };
  });
  const start = live.date ? new Date(live.date) : null;
  const end = live.endDate ? new Date(live.endDate) : null;
  return {
    ...live,
    date: start && !Number.isNaN(start.getTime()) ? day.format(start) : live.date || 'Segera diumumkan',
    lineup: Array.isArray(live.lineup) && live.lineup.length > 0 ? live.lineup : [live.artist || live.title],
    // Backend belum punya rundown; tampilkan jam mulai dan selesai yang asli saja.
    schedule: [
      ...(start && !Number.isNaN(start.getTime()) ? [{ time: `${time.format(start)} WIB`, title: 'Acara dimulai' }] : []),
      ...(end && !Number.isNaN(end.getTime()) ? [{ time: `${time.format(end)} WIB`, title: 'Acara selesai' }] : []),
    ],
    priceStart: typeof live.priceStart === 'number' ? `Rp${live.priceStart.toLocaleString('id-ID')}` : live.priceStart,
    available: live.ticketStatus !== 'sold_out',
    ticketTypes,
  };
}

export default function ConcertDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [liveConcert, setLiveConcert] = useState(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    let mounted = true;
    festivalService
      .getFestivalById(id)
      .then((data) => {
        if (!mounted) return;
        setLiveConcert(data);
        setLoadState(data ? 'ready' : 'missing');
      })
      .catch(() => { if (mounted) setLoadState('missing'); });
    return () => {
      mounted = false;
    };
  }, [id]);

  const [activeTab, setActiveTab] = useState('tickets');
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  if (loadState !== 'ready') {
    return (
      <main className="grid min-h-screen place-items-center bg-ink px-4 text-center text-white">
        {loadState === 'loading' ? (
          <p role="status" className="text-sm text-mute">Memuat detail konser…</p>
        ) : (
          <div>
            <h1 className="font-display text-2xl font-bold">Konser tidak ditemukan</h1>
            <p className="mt-2 text-sm text-mute">Mungkin sudah dihapus atau tautannya salah</p>
            <Link href="/" className="mt-6 inline-flex rounded-md bg-blaze px-4 py-2 text-sm font-semibold text-ink">Lihat konser lain</Link>
          </div>
        )}
      </main>
    );
  }
  const concert = toConcertView(liveConcert);

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FFFFFF] font-sans selection:bg-[#FF4D00] selection:text-[#09090B] pb-24">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#09090B]/90 backdrop-blur-md border-b border-[#27272A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors py-2 px-3 rounded-lg hover:bg-[#141417]"
          >
            <ArrowLeft className="w-4 h-4 text-[#FF7A00]" />
            <span>Kembali ke Beranda</span>
          </Link>

          <TixoLogo />

          <span aria-hidden="true" />
        </div>
      </header>

      {/* Hero Banner with Authentic Poster */}
      <section className="relative overflow-hidden bg-[#0F0F12] border-b border-[#27272A]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 blur-sm scale-105 pointer-events-none"
          style={{ backgroundImage: `url('${concert.image}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/80 to-[#0F0F12]/60" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Poster Thumbnail */}
            <div className="lg:col-span-4">
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#141417] border border-[#27272A] shadow-2xl group">
                <div
                  className="w-full h-full bg-cover bg-center group-hover:scale-105 transition-transform duration-500"
                  style={{ backgroundImage: `url('${concert.image}')` }}
                />
                <div className="absolute top-3 left-3">
                  <StatusBadge status={concert.status} />
                </div>
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-[10px] font-bold bg-[#09090B]/80 backdrop-blur-sm border border-[#27272A] text-[#FFFFFF]">
                  {concert.genre}
                </div>
              </div>
            </div>

            {/* Title & Metadata */}
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2A1000] border border-[#4A1D00] text-[#FF7A00] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>OFFICIAL TICKETING CONCERT</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#FFFFFF] tracking-tight leading-tight">
                {concert.title}
              </h1>

              <div className="text-base sm:text-lg text-[#FF7A00] font-semibold">
                {concert.artist}
              </div>

              <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-2xl">
                {concert.description}
              </p>

              {/* Date & Location Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 max-w-xl">
                <div className="p-3 rounded-xl bg-[#141417] border border-[#27272A] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#2A1000] text-[#FF7A00] flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[#71717A]">Tanggal & Jadwal</div>
                    <div className="text-xs font-bold text-[#FFFFFF]">{concert.date}</div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#141417] border border-[#27272A] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#193029] text-[#8DE2BD] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[#71717A]">Lokasi & Tempat</div>
                    <div className="text-xs font-bold text-[#FFFFFF]">{concert.venue}, {concert.city}</div>
                  </div>
                </div>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#71717A]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#8DE2BD]" />
                  100% Tiket Resmi
                </span>
                <span>•</span>
                <span>Konfirmasi Instan</span>
                <span>•</span>
                <span>E-Ticket QR Code</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content & Order Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Mobile-Only Booking Notice Banner */}
        <div className="mb-8 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#1F0D00] via-[#141417] to-[#0F0F12] border border-[#FF4D00]/40 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/20 border border-[#FF4D00]/40 text-[#FF7A00] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                <span>Pemesanan Tiket Tersedia di Aplikasi Mobile</span>
                <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-[#FF4D00] text-[#09090B]">
                  Mobile App
                </span>
              </div>
              <p className="text-xs text-[#A1A1AA] mt-0.5 leading-relaxed">
                Halaman web Tixo khusus untuk eksplorasi katalog konser dan informasi ketersediaan tiket. Pemesanan dan verifikasi tiket dilakukan melalui aplikasi mobile Tixo demi keamanan Dynamic QR Code.
              </p>
            </div>
          </div>
          <button
            onClick={() => setMobileModalOpen(true)}
            type="button"
            className="self-start sm:self-center px-4 py-2.5 rounded-xl bg-[#FF4D00] hover:bg-[#E64500] text-xs font-semibold text-[#09090B] flex items-center gap-2 shrink-0 transition-colors shadow-lg shadow-[#FF4D00]/20 cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>Cara Pesan di Mobile</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Tab Content */}
          <div className="lg:col-span-8 space-y-6">
            {/* Tabs Selector */}
            <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[#141417] border border-[#27272A] overflow-x-auto no-scrollbar">
              <button
                onClick={() => setActiveTab('tickets')}
                type="button"
                className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'tickets'
                    ? 'bg-[#FF4D00] text-[#09090B] shadow-md'
                    : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#27272A]'
                }`}
              >
                Pilihan Kategori Tiket
              </button>
              <button
                onClick={() => setActiveTab('schedule')}
                type="button"
                className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'schedule'
                    ? 'bg-[#FF4D00] text-[#09090B] shadow-md'
                    : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#27272A]'
                }`}
              >
                Lineup & Rundown
              </button>
              <button
                onClick={() => setActiveTab('rules')}
                type="button"
                className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'rules'
                    ? 'bg-[#FF4D00] text-[#09090B] shadow-md'
                    : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#27272A]'
                }`}
              >
                Ketentuan & FAQ
              </button>
            </div>

            {/* Tab 1: Kategori Tiket */}
            {activeTab === 'tickets' && (
              <div className="space-y-4">
                <PublicSeatMap eventId={id} image={liveConcert.seatMapImage} />
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-[#FFFFFF]">Daftar Kategori Tiket</h2>
                    <p className="text-xs text-[#71717A]">
                      Status ketersediaan tiket resmi konser ini (Pemesanan dilakukan via aplikasi mobile)
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#8DE2BD] bg-[#193029] px-2.5 py-1 rounded-full border border-[#8DE2BD]/30">
                    Garansi Harga Resmi
                  </span>
                </div>

                <div className="space-y-3">
                  {(concert.ticketTypes || []).map((ticket) => {
                    const isTicketSoldOut = ticket.quota === 'Habis' || !concert.available;

                    return (
                      <div
                        key={ticket.id}
                        className="p-5 rounded-2xl border transition-all bg-[#141417] border-[#27272A] hover:border-[#3F3F46]"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-bold text-[#FFFFFF]">{ticket.name}</h3>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  isTicketSoldOut
                                    ? 'bg-[#36202C] text-[#FFA4B8]'
                                    : 'bg-[#193029] text-[#8DE2BD]'
                                }`}
                              >
                                {ticket.quota}
                              </span>
                            </div>
                            <div className="text-lg font-black text-[#FF7A00]">
                              {ticket.formattedPrice}
                            </div>
                            <div className="space-y-1 pt-1">
                              {(ticket.benefits || []).map((b, i) => (
                                <div key={i} className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                                  <Check className="w-3.5 h-3.5 text-[#8DE2BD] shrink-0" />
                                  <span>{b}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Action Button */}
                          <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                            {isTicketSoldOut ? (
                              <span className="text-xs font-bold text-[#FFA4B8] px-3.5 py-2 rounded-xl bg-[#36202C]">
                                Habis Terjual
                              </span>
                            ) : (
                              <button
                                onClick={() => setMobileModalOpen(true)}
                                type="button"
                                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2A1000] hover:bg-[#4A1D00] border border-[#4A1D00] text-xs font-semibold text-[#FF7A00] hover:text-white transition-all cursor-pointer"
                              >
                                <Smartphone className="w-4 h-4" />
                                <span>Pesan di Mobile</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab 2: Lineup & Rundown */}
            {activeTab === 'schedule' && (
              <div className="p-6 rounded-2xl bg-[#141417] border border-[#27272A] space-y-6">
                <div>
                  <h3 className="text-base font-bold text-[#FFFFFF] mb-3 flex items-center gap-2">
                    <Music className="w-4 h-4 text-[#FF7A00]" />
                    <span>Daftar Bintang Tamu & Lineup</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(concert.lineup || []).map((art, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 rounded-xl bg-[#0F0F12] border border-[#27272A] text-xs font-semibold text-[#FFFFFF]"
                      >
                        {art}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#27272A]">
                  <h3 className="text-base font-bold text-[#FFFFFF] mb-3 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#FF7A00]" />
                    <span>Rundown Jadwal Acara</span>
                  </h3>
                  <div className="space-y-3">
                    {(concert.schedule || []).map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-[#0F0F12] border border-[#27272A] flex items-center justify-between"
                      >
                        <span className="text-xs font-bold text-[#FF7A00]">{item.time}</span>
                        <span className="text-xs font-medium text-[#FFFFFF]">{item.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Ketentuan & FAQ */}
            {activeTab === 'rules' && (
              <div className="p-6 rounded-2xl bg-[#141417] border border-[#27272A] space-y-6 text-xs text-[#A1A1AA]">
                <div>
                  <h3 className="text-base font-bold text-[#FFFFFF] mb-3 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#8DE2BD]" />
                    <span>Ketentuan Masuk & Kebijakan Acara</span>
                  </h3>
                  <ul className="space-y-2 list-disc list-inside">
                    <li>E-ticket resmi wajib ditunjukkan saat pemindaian di pintu masuk.</li>
                    <li>Satu tiket hanya berlaku untuk satu orang penonton.</li>
                    <li>Dilarang membawa senjata tajam, kembang api, atau benda berbahaya lainnya.</li>
                    <li>Dilarang membawa kamera profesional, drone, atau alat perekam komersial tanpa izin resmi panitia.</li>
                    <li>Penonton di bawah umur 12 tahun wajib didampingi orang tua atau wali.</li>
                    <li>Tiket yang telah dibeli tidak dapat ditukar atau diuangkan kembali kecuali konser dibatalkan oleh penyelenggara.</li>
                  </ul>
                </div>

                <div className="pt-4 border-t border-[#27272A]">
                  <h3 className="text-base font-bold text-[#FFFFFF] mb-3 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-[#F1C875]" />
                    <span>Pertanyaan Umum (FAQ)</span>
                  </h3>
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-[#0F0F12] border border-[#27272A]">
                      <div className="font-bold text-[#FFFFFF] mb-1">Kapan saya menerima e-ticket?</div>
                      <div>E-ticket langsung dikirimkan ke alamat email terdaftar setelah pembayaran Anda terverifikasi oleh sistem.</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#0F0F12] border border-[#27272A]">
                      <div className="font-bold text-[#FFFFFF] mb-1">Apakah bisa bayar via Transfer Bank / QRIS?</div>
                      <div>Ya, kami mendukung transfer bank manual, virtual account, dan QRIS instan.</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Mobile Booking Card */}
          <div className="lg:col-span-4 sticky top-24">
            <div className="p-6 rounded-3xl bg-[#141417] border border-[#27272A] shadow-2xl space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#27272A]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#2A1000] text-[#FF7A00] flex items-center justify-center">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-[#FFFFFF]">Pemesanan Tiket</h3>
                </div>
                <span className="text-[11px] text-[#FF7A00] bg-[#2A1000] px-2.5 py-0.5 rounded-full font-semibold border border-[#4A1D00]">
                  Mobile Only
                </span>
              </div>

              {/* Price Preview */}
              <div className="p-4 rounded-2xl bg-[#0F0F12] border border-[#27272A] space-y-1.5">
                <div className="text-[11px] text-[#71717A]">Harga Tiket Resmi</div>
                <div className="text-xl font-black text-[#FFFFFF]">
                  {concert.priceStart || (concert.ticketTypes && concert.ticketTypes[0]?.formattedPrice) || 'Tersedia'}
                </div>
                <div className="text-[11px] text-[#8DE2BD] flex items-center gap-1 pt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Garansi tiket resmi terverifikasi</span>
                </div>
              </div>

              {/* Ticket Categories List */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#A1A1AA]">Kategori Tiket:</div>
                <div className="space-y-1.5">
                  {(concert.ticketTypes || []).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#0F0F12] border border-[#27272A] text-xs"
                    >
                      <span className="text-[#FFFFFF] font-medium truncate max-w-[170px]">{t.name}</span>
                      <span className="font-bold text-[#FF7A00] shrink-0">{t.formattedPrice}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* How to Order Steps */}
              <div className="pt-3 border-t border-[#27272A] space-y-2.5">
                <div className="text-xs font-bold text-[#FFFFFF]">Cara Memesan di Mobile:</div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-[#2A1000] text-[#FF7A00] flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                      1
                    </div>
                    <div className="text-[#A1A1AA]">
                      Buka aplikasi <strong className="text-[#FFFFFF]">Tixo</strong> di smartphone Anda.
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-[#2A1000] text-[#FF7A00] flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                      2
                    </div>
                    <div className="text-[#A1A1AA]">
                      Cari festival <strong className="text-[#FFFFFF]">{concert.title}</strong> dan pilih kategori tiket.
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-[#2A1000] text-[#FF7A00] flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                      3
                    </div>
                    <div className="text-[#A1A1AA]">
                      Selesaikan pembayaran, e-ticket dengan QR Code instan langsung aktif di aplikasi.
                    </div>
                  </div>
                </div>
              </div>

              {/* CTA Button */}
              <button
                onClick={() => setMobileModalOpen(true)}
                type="button"
                className="w-full py-3.5 rounded-xl bg-[#FF4D00] hover:bg-[#E64500] text-xs font-semibold text-[#09090B] shadow-xl shadow-[#FF4D00]/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>Pesan Melalui Aplikasi Mobile</span>
              </button>

              <div className="text-center text-[11px] text-[#71717A] flex items-center justify-center gap-1.5 pt-1">
                <Lock className="w-3.5 h-3.5 text-[#8DE2BD]" />
                <span>Dynamic QR Code resmi anti-calo & pemalsuan</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile App Download & Booking Modal */}
      {mobileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#141417] border border-[#27272A] p-6 space-y-5 text-center">
            <div className="flex items-center justify-between pb-2 border-b border-[#27272A]">
              <div className="flex items-center gap-2 text-left">
                <div className="w-8 h-8 rounded-lg bg-[#2A1000] text-[#FF7A00] flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#FFFFFF]">Pemesanan Tiket di Mobile</h3>
                  <p className="text-[11px] text-[#71717A]">Aplikasi resmi Tixo</p>
                </div>
              </div>
              <button
                onClick={() => setMobileModalOpen(false)}
                className="text-[#71717A] hover:text-[#FFFFFF] p-1 rounded-lg hover:bg-[#0F0F12] transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* QR Code Frame */}
            <div className="p-6 rounded-2xl bg-[#0F0F12] border border-[#27272A] flex flex-col items-center justify-center space-y-3">
              <div className="w-40 h-40 rounded-xl bg-white p-3 flex flex-col items-center justify-center shadow-inner relative">
                <div className="w-full h-full border-4 border-dashed border-[#09090B] rounded-lg flex flex-col items-center justify-center p-2 text-center">
                  <QrCode className="w-20 h-20 text-[#09090B]" />
                  <span className="text-[9px] font-bold text-[#09090B] mt-1 tracking-tight">SCAN VIA SMARTPHONE</span>
                </div>
              </div>
              <div className="text-xs text-[#A1A1AA] max-w-xs leading-relaxed">
                Arahkan kamera smartphone Anda ke QR code di atas untuk membuka pemesanan tiket <strong>{concert.title}</strong> di aplikasi mobile Tixo.
              </div>
            </div>

            {/* Platform Badges */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-[#0F0F12] border border-[#27272A] text-left">
                <div className="text-[10px] text-[#71717A]">Tersedia di</div>
                <div className="text-xs font-bold text-[#FFFFFF] mt-0.5">Google Play Store</div>
              </div>
              <div className="p-3 rounded-xl bg-[#0F0F12] border border-[#27272A] text-left">
                <div className="text-[10px] text-[#71717A]">Tersedia di</div>
                <div className="text-xs font-bold text-[#FFFFFF] mt-0.5">Apple App Store</div>
              </div>
            </div>

            <button
              onClick={() => setMobileModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#27272A] hover:bg-[#3F3F46] text-xs font-medium text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
