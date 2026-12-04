import LegalDocument, { type LegalSection } from '@/components/info/LegalDocument';
import { ORGANIZER_RULES, SUPPORT_EMAIL } from '@/components/landing/data';

const sections: LegalSection[] = [
  {
    id: 'pendahuluan',
    title: 'Pendahuluan',
    content: `Dengan mengakses dan menggunakan layanan Tixo, Anda setuju untuk terikat dengan Syarat dan Ketentuan ini. Jika Anda tidak setuju dengan salah satu bagian dari syarat ini, Anda tidak diperkenankan menggunakan layanan kami.

Tixo berhak mengubah, memodifikasi, menambah, atau menghapus bagian dari Syarat dan Ketentuan ini kapan saja tanpa pemberitahuan terlebih dahulu. Perubahan akan efektif segera setelah dipublikasikan di situs web ini.`,
  },
  {
    id: 'layanan',
    title: 'Layanan Tixo',
    content: `Tixo menyediakan platform online untuk pembelian tiket festival dan konser musik. Kami bertindak sebagai perantara antara pembeli tiket dan penyelenggara acara.

Layanan kami meliputi:
• Penyediaan platform pemesanan tiket online
• Pemrosesan pembayaran
• Penerbitan e-ticket
• Layanan pelanggan terkait pembelian tiket`,
  },
  {
    id: 'pendaftaran-akun',
    title: 'Pendaftaran Akun',
    content: `Untuk menggunakan layanan kami, Anda harus membuat akun dengan informasi yang akurat dan lengkap. Anda bertanggung jawab untuk:
• Menjaga kerahasiaan kata sandi akun Anda
• Mengontrol akses ke akun Anda
• Memberi tahu kami segera jika ada penggunaan tidak sah atas akun Anda

Anda harus berusia minimal 17 tahun atau memiliki persetujuan orang tua untuk membuat akun.`,
  },
  {
    id: 'pembelian-tiket',
    title: 'Pembelian Tiket',
    content: `4.1 Ketersediaan Tiket
Ketersediaan tiket ditampilkan secara real-time. Namun, kami tidak menjamin ketersediaan tersebut karena beberapa faktor eksternal yang mungkin menyebabkan ketidaksesuaian.

4.2 Harga Tiket
Semua harga tercantum dalam Rupiah Indonesia dan sudah termasuk pajak. Biaya layanan sebesar 5% dan pajak 11% akan ditambahkan saat checkout.

4.3 Pembayaran
Pembayaran harus dilakukan dalam 60 menit setelah checkout. Jika tidak, pesanan akan otomatis dibatalkan.

4.4 Konfirmasi
Pesanan dianggap berhasil setelah pembayaran terkonfirmasi. E-ticket akan dikirimkan melalui email dan dapat diakses di halaman "Tiket Saya".`,
  },
  {
    id: 'e-ticket-dan-check-in',
    title: 'E-Ticket dan Check-in',
    content: `E-ticket yang valid akan dikirimkan setelah pembayaran berhasil terkonfirmasi. Setiap e-ticket memiliki QR code unik yang hanya bisa digunakan sekali untuk check-in.

Tanggung jawab Pemegang Tiket:
• Menjaga keamanan e-ticket dan QR code
• Memastikan QR code dapat dibaca saat check-in
• Membawa identitas resmi yang sesuai dengan data pemesanan

Kami tidak bertanggung jawab atas kehilangan, pencurian, atau kerusakan e-ticket setelah dikirimkan.`,
  },
  {
    id: 'kebijakan-harga-dan-pembayaran',
    title: 'Kebijakan Harga dan Pembayaran',
    content: `6.1 Harga
Semua harga dapat berubah sewaktu-waktu tanpa pemberitahuan terlebih dahulu. Harga yang berlaku adalah harga pada saat checkout berhasil.

6.2 Metode Pembayaran
Kami menerima: Transfer Bank, E-Wallet, Kartu Kredit, dan QRIS.

6.3 Keamanan Pembayaran
Semua transaksi pembayaran diproses melalui gateway pembayaran yang aman. Kami tidak menyimpan informasi kartu kredit Anda.`,
  },
  {
    id: 'pembatalan-dan-refund',
    title: 'Pembatalan dan Refund',
    content: `7.1 Pembatalan oleh Pembeli
Secara umum, semua pembelian tiket bersifat final dan tidak dapat dibatalkan atau di-refund setelah pembayaran berhasil, kecuali dalam kondisi berikut:
• Event dibatalkan oleh penyelenggara
• Ada kesalahan teknis dari pihak Tixo

7.2 Pembatalan oleh Penyelenggara
Jika event dibatalkan, Anda berhak mendapatkan refund penuh. Refund akan diproses dalam 7-14 hari kerja.

7.3 Perubahan Jadwal Event
Jika jadwal event berubah, kami akan berusaha menghubungi Anda. Anda dapat memilih untuk:
• Menukar tiket ke jadwal baru (jika tersedia)
• Mendapatkan refund (jika tidak dapat hadir di jadwal baru)`,
  },
  {
    id: 'tanggung-jawab',
    title: 'Tanggung Jawab',
    content: `8.1 Batasan Tanggung Jawab Tixo
Tixo tidak bertanggung jawab atas:
• Kerugian tidak langsung, insidental, atau konsekuensial
• Kehilangan keuntungan atau peluang bisnis
• Kerusakan atau cedera yang terjadi di venue event
• Tindakan atau kelalaian penyelenggara event

8.2 Ganti Rugi
Anda setuju untuk mengganti rugi dan membebaskan Tixo dari setiap klaim, tindakan, atau permintaan yang timbul dari penggunaan layanan kami.`,
  },
  {
    id: 'kebijakan-privasi',
    title: 'Kebijakan Privasi',
    content: `Kami menghargai privasi Anda. Informasi pribadi Anda dikumpulkan dan diproses sesuai dengan Kebijakan Privasi kami yang terpisah.

Dengan menggunakan layanan kami, Anda menyetujui pengumpulan dan penggunaan data sesuai dengan Kebijakan Privasi Tixo.`,
  },
  {
    id: 'kekayaan-intelektual',
    title: 'Kekayaan Intelektual',
    content: `Semua konten di situs web Tixo, termasuk namun tidak terbatas pada teks, grafik, logo, gambar, dan perangkat lunak, adalah milik Tixo atau pemberi lisensinya dan dilindungi oleh hukum kekayaan intelektual.

Anda tidak diperkenankan mereproduksi, mendistribusikan, memodifikasi, atau menggunakan konten kami untuk tujuan komersial tanpa izin tertulis dari kami.`,
  },
  {
    id: 'link-ke-situs-lain',
    title: 'Link ke Situs Lain',
    content: `Situs web kami mungkin berisi tautan ke situs web pihak ketiga. Tautan ini disediakan untuk kenyamanan Anda. Kami tidak memiliki kendali atas konten atau praktik privasi situs web pihak ketiga dan tidak bertanggung jawab atas konten atau praktik mereka.

Saran kami, tinjau kebijakan privasi dan syarat ketentuan dari setiap situs yang Anda kunjungi.`,
  },
  {
    id: 'hukum-yang-berlaku',
    title: 'Hukum yang Berlaku',
    content: `Syarat dan Ketentuan ini diatur oleh dan ditafsirkan sesuai dengan hukum Republik Indonesia. Setiap perselisihan yang timbul dari atau terkait dengan syarat ini akan diselesaikan melalui pengadilan yang berwenang di Indonesia.

Jika ada bagian dari Syarat dan Ketentuan ini yang dianggap tidak berlaku atau tidak dapat ditegakkan, sisa ketentuan akan tetap berlaku penuh.`,
  },
  {
    id: 'informasi-kontak',
    title: 'Informasi Kontak',
    content: `Jika Anda memiliki pertanyaan tentang Syarat dan Ketentuan ini, silakan hubungi kami:

Tixo
Email: ${SUPPORT_EMAIL}`,
  },
  {
    id: 'organizer',
    title: 'Ketentuan Organizer',
    content: ORGANIZER_RULES.map((rule, i) => `14.${i + 1} ${rule.title}\n${rule.body}`).join('\n\n'),
  },
];

export default function TermsPage() {
  return <LegalDocument eyebrow="Legal" title="Syarat & ketentuan" updated="15 Januari 2026" intro="Aturan pemakaian Tixo untuk penonton dan organizer. Dengan memakai Tixo, kamu setuju dengan ketentuan di bawah." sections={sections} />;
}
