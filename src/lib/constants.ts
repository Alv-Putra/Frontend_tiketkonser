export const ROLES = {
  GUEST: 'guest',
  CUSTOMER: 'customer',
  ORGANIZER: 'organizer',
  ADMIN: 'admin',
  STAFF: 'staff', // Petugas check-in / gate staff
};

export const TICKET_STATUS = {
  ACTIVE: 'active',         // Tiket siap dipakai
  USED: 'used',            // Sudah check-in
  CANCELLED: 'cancelled',   // Dibatalkan
  REFUNDED: 'refunded',     // Direfund
};

export const FESTIVAL_STATUS = {
  DRAFT: 'draft',                       // Organizer masih menyusun
  PENDING_REVIEW: 'pending_review',       // Diajukan ke admin
  APPROVED: 'approved',                 // Disetujui admin, belum publish
  REJECTED: 'rejected',                 // Ditolak
  PUBLISHED: 'published',               // Tampil ke publik, tiket bisa dibeli
  ONGOING: 'ongoing',                  // Festival sedang berlangsung
  FINISHED: 'finished',                 // Festival selesai
  CANCELLED: 'cancelled',              // Dibatalkan
};

// Check-in result enum dari ERD checkin_logs.result
export const CHECKIN_RESULT = {
  VALID: 'valid',                      // Tiket sah, check-in diterima
  NOT_FOUND: 'not_found',              // QR tidak ditemukan
  ALREADY_USED: 'already_used',        // Tiket sudah dipakai
  CANCELLED: 'cancelled',             // Tiket dibatalkan
  WRONG_EVENT: 'wrong_event',          // Tiket milik festival lain
  INVALID_STATUS: 'invalid_status',     // Status tidak memenuhi syarat
};

// Ticket type status untuk penjualan
export const TICKET_TYPE_STATUS = {
  AVAILABLE: 'available',              // Tersedia untuk dibeli
  SOLD_OUT: 'sold_out',              // Habis terjual
  COMING_SOON: 'coming_soon',         // Penjualan belum dibuka
  CLOSED: 'closed',                   // Ditutup manual oleh organizer
};

export const RATE_LIMIT = {
  LOGIN: { maxAttempts: 5, windowMs: 15 * 60 * 1000 },
  REGISTER: { maxAttempts: 3, windowMs: 60 * 60 * 1000 },
  SEARCH: { maxAttempts: 30, windowMs: 1 * 60 * 1000 },
  CHECKIN: { maxAttempts: 20, windowMs: 60 * 1000 }, // Rate limit untuk scan check-in
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'nearest', label: 'Terdekat' },
  { value: 'cheapest', label: 'Harga Termurah' },
  { value: 'expensive', label: 'Harga Termahal' },
  { value: 'popular', label: 'Paling Populer' },
];

// Festival categories dari ERD festival_categories
export const FESTIVAL_CATEGORIES = [
  { name: 'Musik', slug: 'musik' },
  { name: 'Kuliner', slug: 'kuliner' },
  { name: 'Seni', slug: 'seni' },
  { name: 'Budaya', slug: 'budaya' },
  { name: 'Teknologi', slug: 'teknologi' },
  { name: 'Olahraga', slug: 'olahraga' },
  { name: 'Film', slug: 'film' },
  { name: 'Lainnya', slug: 'lainnya' },
];

export const GENRE_OPTIONS = [
  'Pop', 'Rock', 'Jazz', 'Hip Hop', 'EDM', 'Dangdut',
  'R&B', 'Indie', 'Folk', 'Metal', 'Reggae', 'Classical',
];

export const PRICE_RANGES = [
  { label: 'Di bawah Rp200.000', min: 0, max: 200000 },
  { label: 'Rp200.000 - Rp500.000', min: 200000, max: 500000 },
  { label: 'Rp500.000 - Rp1.000.000', min: 500000, max: 1000000 },
  { label: 'Di atas Rp1.000.000', min: 1000000, max: Infinity },
];
