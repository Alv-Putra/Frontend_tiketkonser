// Konten statis landing page Tixo.

/** Link unduh app; `null` = "Segera hadir". */
export const APP_LINKS: { playStore: string | null; appStore: string | null } = {
  playStore: null,
  appStore: null,
};

// Pintu masuk organizer dari halaman publik: pendaftaran (login ada di halaman itu juga).
export const ORGANIZER_HREF = '/organizer/register';
// shortcut: alamat dukungan sementara; ganti dengan email resmi Tixo sebelum rilis.
export const SUPPORT_EMAIL = 'support@tixo.id';

export interface BandPhoto {
  name: string;
  src: string;
  width: number;
  height: number;
  credit: string;
  license: string;
  source: string;
}

// Foto band (kredit: docs/photo-credits.md).
export const BAND_PHOTOS: BandPhoto[] = [
  {
    name: 'Slank',
    src: '/images/bands/slank.jpg',
    width: 600,
    height: 399,
    credit: '@gueamu',
    license: 'CC BY 2.0',
    source: 'https://commons.wikimedia.org/wiki/File:Slank_at_2009_Java_Jazz_Festival.jpg',
  },
  {
    name: 'Dewa 19',
    src: '/images/bands/dewa19.jpg',
    width: 600,
    height: 398,
    credit: 'Irwandy Mazwir',
    license: 'CC BY 2.0',
    source: 'https://commons.wikimedia.org/wiki/File:Dewa_19.jpg',
  },
  {
    name: 'NOAH',
    src: '/images/bands/noah.jpg',
    width: 600,
    height: 450,
    credit: 'Dhimas Driawan',
    license: 'CC BY-SA 2.0',
    source: 'https://commons.wikimedia.org/wiki/File:Noah_2013.jpg',
  },
  {
    name: 'Sheila on 7',
    src: '/images/bands/sheila-on-7.jpg',
    width: 600,
    height: 225,
    credit: 'Mas Agung Wilis Yudha Baskoro; kolase oleh AnsyahF',
    license: 'CC BY 2.0',
    source: 'https://commons.wikimedia.org/wiki/File:Sheila_on_7.jpg',
  },
];

export const TAPE_WORDS = [
  'Tiket resmi',
  'Anti calo',
  'QR check-in',
  'Bayar sekali tap',
  'Konser',
  'Festival',
  'Gig kecil',
  'Stadion',
];

export const AUDIENCE_STEPS = [
  {
    no: '01',
    title: 'Cari gig-nya',
    body: 'Konser stadion sampai gig di kafe sebelah, semua ada di satu feed.',
  },
  {
    no: '02',
    title: 'Bayar sekali tap',
    body: 'QRIS, e-wallet, atau transfer bank. Harga jelas sejak awal, tanpa biaya kejutan.',
  },
  {
    no: '03',
    title: 'Scan, masuk, teriak',
    body: 'E-ticket ber-QR tersimpan di app. Tunjukkan di gerbang, langsung masuk.',
  },
];

// Ketentuan organizer (dipakai di /terms); sesuaikan bila aturan backend berubah.
export const ORGANIZER_RULES = [
  { title: 'Akun diverifikasi dulu', body: 'Daftar dengan akta PT/CV, NIB, NPWP, dan KTP penanggung jawab. Admin memeriksa sebelum kamu bisa membuat event.' },
  { title: 'Event direview admin', body: 'Setiap event diajukan dulu dan ditinjau admin paling lambat 3×24 jam sebelum tayang di app.' },
  { title: 'Lengkapi sebelum diajukan', body: 'Minimal satu kelas tiket dan denah kursi wajib ada. Berkas izin acara boleh menyusul.' },
  { title: 'Harga terkunci setelah diajukan', body: 'Yang bisa diubah tinggal kuota dan status tiket, jadi harga yang dilihat penonton tidak berubah diam-diam.' },
  { title: 'Ditolak? Perbaiki lalu ajukan ulang', body: 'Admin selalu menyertakan alasan. Event yang ditolak bisa diedit dan diajukan lagi.' },
];

export const ORGANIZER_FEATURES = [
  {
    title: 'Bikin event dalam menit',
    body: 'Isi detail, lineup, dan poster. Ajukan ke admin, lalu tiket langsung tayang di app.',
  },
  {
    title: 'Atur kategori tiket',
    body: 'Presale, reguler, VIP, dengan kuota dan harga masing-masing, plus denah kursi sendiri.',
  },
  {
    title: 'Pantau penjualan live',
    body: 'Lihat tiket terjual dan pendapatan per kategori secara real time dari dashboard.',
  },
  {
    title: 'Check-in pakai QR',
    body: 'Petugas scan tiket di gerbang. Tiket ganda dan tiket palsu langsung ditolak.',
  },
];
