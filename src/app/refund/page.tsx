import LegalDocument, { type LegalSection } from '@/components/info/LegalDocument';
import { SUPPORT_EMAIL } from '@/components/landing/data';

const eligible = [
  ['Event dibatalkan', 'Penyelenggara membatalkan event. Refund 100% dari total pembayaran, diproses 7–14 hari kerja ke metode pembayaran asli.'],
  ['Jadwal berubah signifikan', 'Tanggal bergeser lebih dari 7 hari atau venue berbeda. Ajukan refund dalam 14 hari setelah pengumuman perubahan.'],
  ['Kesalahan teknis dari Tixo', 'Transaksi gagal atau tertagih ganda karena sistem kami. Refund diproses setelah dikonfirmasi tim teknis.'],
];

const notEligible = [
  ['Pembeli ingin membatalkan', 'Pembelian tiket bersifat final; pembatalan karena alasan pribadi tidak bisa di-refund.'],
  ['Tidak hadir di event', 'Tiket tetap berlaku dan bisa dipindahtangankan ke orang lain.'],
  ['Tiket sudah dipakai check-in', 'Setiap tiket hanya bisa dipakai sekali.'],
];

const list = (items: string[][]) => items.map(([title, body]) => `• ${title}\n  ${body}`).join('\n\n');

const sections: LegalSection[] = [
  { id: 'bisa-refund', title: 'Kapan bisa refund', content: list(eligible) },
  { id: 'tidak-bisa-refund', title: 'Kapan tidak bisa refund', content: list(notEligible) },
  {
    id: 'cara-mengajukan',
    title: 'Cara mengajukan',
    content: `1. Kirim email ke ${SUPPORT_EMAIL} dengan nomor pesanan dan alasan refund.\n2. Tim kami memverifikasi permintaanmu.\n3. Kamu menerima konfirmasi jumlah refund.\n4. Dana masuk dalam 7–14 hari kerja.`,
  },
  {
    id: 'pertanyaan',
    title: 'Pertanyaan umum',
    content: `Berapa lama prosesnya?\n7–14 hari kerja setelah disetujui. Kartu kredit bisa butuh 5–10 hari kerja tambahan, tergantung bank.\n\nKe mana dana dikembalikan?\nKe metode pembayaran asli. Bila tidak memungkinkan, kami menghubungimu untuk alternatif.\n\nBagaimana kalau event ditunda?\nKamu bisa ikut di tanggal baru atau minta refund, paling lambat 14 hari setelah pengumuman penundaan.\n\nBolehkah tiket dipindahtangankan?\nBoleh. Siapa pun yang memegang QR code bisa memakai tiketnya, jadi berikan hanya ke orang yang kamu percaya.`,
  },
];

export default function RefundPage() {
  return <LegalDocument eyebrow="Legal" title="Kebijakan refund" updated="15 Januari 2026" intro="Kapan tiket bisa dikembalikan dananya, dan cara mengajukannya." sections={sections} />;
}
