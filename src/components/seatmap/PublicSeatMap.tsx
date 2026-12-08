'use client';

import { useDashboardData } from '@/hooks/useDashboardData';
import { fetchPublicSeatMap } from '@/services/dashboardService';
import SeatMapViewer from './SeatMapViewer';

// Event tanpa denah (404) atau id non-numerik (400) cukup tidak menampilkan apa pun.
const load = (eventId: string) => fetchPublicSeatMap(eventId).catch(() => null);

/** Denah kursi untuk pembeli: SVG dengan status kursi realtime. */
export default function PublicSeatMap({ eventId, image }: { eventId: string; image?: string }) {
  const { data, refresh } = useDashboardData(() => load(eventId));
  // Denah tanpa kursi cukup ditampilkan sebagai gambar JPEG yang diunggah organizer.
  const showImage = !!image && !data?.seats.length;
  if (!data && !showImage) return null;

  return (
    <section aria-labelledby="denah-kursi" className="rounded-2xl bg-paper p-4 text-ink sm:p-6">
      <h2 id="denah-kursi" className="font-display text-lg font-bold">Denah kursi</h2>
      <p className="mb-4 mt-1 text-xs text-ink/65">{showImage ? 'Denah venue. Pemesanan dilakukan lewat aplikasi mobile.' : 'Lihat posisi kursi dan ketersediaannya. Pemesanan dilakukan lewat aplikasi mobile.'}</p>
      {showImage
        // eslint-disable-next-line @next/next/no-img-element -- signed URL Cloudinary berumur pendek
        ? <img src={image} alt="Denah venue" className="max-h-[600px] w-full rounded-xl object-contain" />
        : <SeatMapViewer map={data!} live onReconnect={refresh} />}
    </section>
  );
}
