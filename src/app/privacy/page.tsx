import LegalDocument, { type LegalSection } from '@/components/info/LegalDocument';
import { SUPPORT_EMAIL } from '@/components/landing/data';

const sections: LegalSection[] = [
  {
    id: 'informasi-yang-kami-kumpulkan',
    title: 'Informasi yang Kami Kumpulkan',
    content: `Kami mengumpulkan informasi yang Anda berikan langsung kepada kami, termasuk:

a) Informasi Akun:
• Nama lengkap
• Alamat email
• Nomor telepon
• Kata sandi (terenkripsi)

b) Informasi Pembayaran:
• Metode pembayaran yang dipilih
• Riwayat transaksi (kami tidak menyimpan nomor kartu lengkap)

c) Informasi Penggunaan:
• Data aplikasi seperti cookies dan similar technologies
• Informasi perangkat (model, sistem operasi)
• Log aktivitas dan interaksi dengan layanan kami

d) Informasi dari Pihak Ketiga:
• Data dari partner pembayaran
• Informasi verifikasi dari integrator`,
  },
  {
    id: 'cara-kami-menggunakan-informasi',
    title: 'Cara Kami Menggunakan Informasi',
    content: `Kami menggunakan informasi yang dikumpulkan untuk:

a) Menyediakan Layanan:
• Memproses pembelian tiket
• Mengirimkan e-ticket dan notifikasi
• Memberikan layanan pelanggan

b) Meningkatkan Layanan:
• Menganalisis pola penggunaan
• Mengembangkan fitur baru
• Memperbaiki keamanan

c) Komunikasi:
• Mengirim konfirmasi pesanan
• Memberikan informasi event
• Merespons pertanyaan dan komplain

d) Kewajiban Hukum:
• Mematuhi kewajiban hukum
• Mencegah penipuan
• Melindungi hak kami dan pengguna`,
  },
  {
    id: 'dasar-hukum-pemrosesan',
    title: 'Dasar Hukum Pemrosesan',
    content: `Kami memproses data Anda berdasarkan:

a) Persetujuan (Consent)
Dengan membuat akun atau membeli tiket, Anda memberikan persetujuan untuk pemrosesan data Anda sebagaimana dijelaskan dalam kebijakan ini.

b) Pelaksanaan Kontrak (Contract)
Pemrosesan data diperlukan untuk pelaksanaan kontrak pembelian tiket antara Anda dan Tixo.

c) Kepentingan Sah (Legitimate Interest)
Kami mungkin memproses data untuk kepentingan sah kami, seperti pencegahan penipuan, dengan memastikan hak tersebut tidak mengabaikan hak Anda.

d) Kewajiban Hukum (Legal Obligation)
Dalam beberapa kasus, kami diharuskan oleh hukum untuk memproses data tertentu.`,
  },
  {
    id: 'berbagi-informasi-dengan-pihak-ketiga',
    title: 'Berbagi Informasi dengan Pihak Ketiga',
    content: `Kami tidak menjual data pribadi Anda. Kami mungkin berbagi informasi dengan:

a) Penyelenggara Event:
• Nama Anda (sesuai data pemesanan)
• Jumlah tiket yang dibeli
• Informasi check-in

b) Penyedia Layanan Pembayaran:
• Proses transaksi pembayaran
• Pencegahan penipuan

c) Penyedia Infrastruktur:
• Hosting dan penyimpanan data
• Layanan cloud
• Analitik

d) Otoritas Hukum:
• Jika diminta oleh otoritas yang berwenang
• Untuk mematuhi subpoena atau perintah pengadilan
• Untuk melindungi hak dan keamanan kami`,
  },
  {
    id: 'keamanan-data',
    title: 'Keamanan Data',
    content: `Kami mengambil langkah-langkah keamanan yang sesuai, termasuk:

a) Enkripsi:
• Data ditransmisikan menggunakan HTTPS/TLS
• Kata sandi di-hash menggunakan algoritma kuat

b) Kontrol Akses:
• Akses data dibatasi berdasarkan prinsip need-to-know
• Autentikasi multi-faktor untuk staff

c) Monitoring:
• Sistem deteksi intrusi
• Audit log reguler

d) Respons Insiden:
• Prosedur respons insiden data
• Pemberitahuan jika terjadi pelanggaran`,
  },
  {
    id: 'retensi-data',
    title: 'Retensi Data',
    content: `Kami menyimpan data Anda selama diperlukan untuk tujuan yang dijelaskan:

a) Data Akun:
• Disimpan selama akun aktif
• Dihapus 2 tahun setelah akun tidak aktif

b) Data Transaksi:
• Disimpan minimal 10 tahun sesuai kewajiban perpajakan
• Arsip dapat disimpan lebih lama untuk keperluan hukum

c) Log Aktivitas:
• Disimpan maksimal 2 tahun
• Log keamanan disimpan 1 tahun

Anda dapat meminta penghapusan data lebih awal (lihat bagian Hak Anda).`,
  },
  {
    id: 'hak-anda',
    title: 'Hak Anda',
    content: `Sebagai pengguna, Anda memiliki hak untuk:

a) Akses:
• Mendapatkan salinan data pribadi Anda
• Meminta informasi tentang cara data digunakan

b) Koreksi:
• Mengoreksi data yang tidak akurat
• Melengkapi data yang tidak lengkap

c) Penghapusan:
• Meminta penghapusan data dalam kondisi tertentu
• "Hak untuk dilupakan"

d) Pembatasan:
• Meminta pembatasan pemrosesan dalam kondisi tertentu

e) Portabilitas:
• Menerima data dalam format yang terstruktur
• Mentransfer data ke pengendali lain

f) Keberatan:
• Menolak pemrosesan untuk kepentingan sah tertentu

Untuk menggunakan hak Anda, hubungi kami di ${SUPPORT_EMAIL}. Kami akan merespons dalam 30 hari.`,
  },
  {
    id: 'cookies-dan-teknologi-serupa',
    title: 'Cookies dan Teknologi Serupa',
    content: `Kami menggunakan cookies dan teknologi serupa untuk:

a) Cookies Wajib:
• Session cookies untuk fungsi dasar
• Tidak dapat dinonaktifkan

b) Cookies Analitik:
• Google Analytics untuk memahami penggunaan
• Dapat dinonaktifkan melalui pengaturan browser

c) Cookies Preferensi:
• Menyimpan preferensi Anda
• Mengingat pengaturan bahasa

Anda dapat mengontrol cookies melalui pengaturan browser Anda. Menonaktifkan cookies mungkin mempengaruhi fungsionalitas situs.`,
  },
  {
    id: 'anak-anak',
    title: 'Anak-anak',
    content: `Layanan kami tidak ditujukan untuk anak-anak di bawah 17 tahun. Kami tidak secara sengaja mengumpulkan informasi dari anak-anak di bawah batas usia ini.

Jika kami mengetahui bahwa kami telah mengumpulkan informasi dari anak di bawah 17 tahun tanpa persetujuan orang tua, kami akan mengambil langkah untuk menghapus informasi tersebut secepat mungkin.`,
  },
  {
    id: 'perubahan-kebijakan',
    title: 'Perubahan Kebijakan',
    content: `Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Perubahan akan dipublikasikan di halaman ini dengan tanggal "Terakhir diperbarui" yang baru.

Untuk perubahan signifikan, kami akan:
• Memberi tahu melalui email
• Menampilkan pemberitahuan di aplikasi
• Meminta persetujuan ulang jika diperlukan

Kami mendorong Anda untuk meninjau kebijakan ini secara berkala.`,
  },
  {
    id: 'kontak',
    title: 'Kontak',
    content: `Jika Anda memiliki pertanyaan tentang Kebijakan Privasi ini atau ingin menggunakan hak Anda:

Petugas Perlindungan Data (DPO)
Tixo
Email: ${SUPPORT_EMAIL}

Kami akan merespons pertanyaan Anda dalam 30 hari kerja.`,
  },
];

export default function PrivacyPage() {
  return <LegalDocument eyebrow="Legal" title="Kebijakan privasi" updated="15 Januari 2026" intro="Data apa yang Tixo kumpulkan, untuk apa dipakai, dan bagaimana kamu bisa mengaturnya." sections={sections} />;
}
