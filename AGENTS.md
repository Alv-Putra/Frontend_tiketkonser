# AGENTS.md — UKK 2026 Frontend (Tixo)

> Instruksi operasional untuk AI agent yang mengembangkan project ini.
> Version-controlled. Setiap perubahan behavior/arsitektur harus diikuti update dokumen ini.

---

## 1. Project Overview

Frontend web **Tixo** — platform tiket konser UKK 2026. Web melayani landing page publik, dashboard **admin** dan **organizer**, serta halaman customer. Pembelian tiket utama ada di app mobile (repo terpisah).

**Backend:** repo `Dipsii1/Backend_UKK` (Express + Prisma), base path `/api/v1`.
**Design system:** [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) — wajib diikuti untuk semua UI.
**Kredit foto:** [`docs/photo-credits.md`](docs/photo-credits.md).

---

## 2. Tech Stack

```
Framework:    Next.js 16 (App Router, Turbopack)
UI:           React 19, Tailwind CSS v4, lucide-react
Language:     TypeScript (strict: false) — tidak ada file .js di src/
State:        Zustand (src/stores)
Animasi:      CSS keyframes, Framer Motion (LazyMotion, komponen m.*), GSAP (lazy via useGsap)
Denah kursi:  React-Konva (editor organizer, dimuat lazy), SVG (viewer), socket.io-client (status realtime)
Scan QR:      jsQR + getUserMedia (kamera gerbang, `OrganizerQrScanner`)
Testing:      Jest + Testing Library (@swc/jest, jsdom)
Package mgr:  npm (package-lock.json)
```

### Keputusan Arsitektur
- **Dashboard:** di admin, `DashboardOverview` dan `DashboardTrend` menyajikan filter periode, metrik, tren, dan status pesanan dari endpoint analitik. Ringkasan organizer (`OrganizerDashboard`) memakai seluruh data `/organizer/dashboard/charts`: filter konser, periode, dan interval; KPI; tren (`OrganizerTrend`); kuota terjual; status pesanan dan konser; perjalanan tiket sampai check-in; konser terlaris; serta kelas tiket (`OrganizerCharts`). Sidebar organizer dikelompokkan menjadi Ikhtisar, Kelola event, Bisnis, dan Organisasi. Menu yang belum punya endpoint backend ditandai "Segera" dan tidak bisa diklik. `/organizer/notifications` (`OrganizerNotifications`) memakai `/notifications`, sedangkan `/organizer/seat-map` (`OrganizerSeatMap`) menampilkan denah dari `/organizer/event/:id/seat-map` hanya untuk dilihat; respons 404 berarti denah belum ada. Ringkasan admin, penjualan per konser organizer, dan check-in memakai endpoint backend melalui store khusus dashboard. Data ringkasan yang gagal dimuat menampilkan status gagal atau data terakhir, tanpa fallback demo. Workspace organizer dilindungi role organizer. Semua data workspace organizer berasal dari server, tanpa mock: pengaturan memakai `/organizer/profile`. Top bar tidak punya kolom cari; tiap halaman admin punya pencarian sendiri. Data halaman admin diminta dengan `limit=100` (batas backend). `AdminDashboardSummary` memuat UI metrik, pesanan terbaru, dan pengajuan admin. Halaman Analitik `/organizer/sales` (`OrganizerAnalytics`) memilih konser lewat `OrganizerEventRail`, lalu menampilkan panel box office hitam (pendapatan, stempel "% terjual", batang kuota bertumpuk per kelas) dari `/organizer/dashboard/sales/:id`, tren penjualan, tiket terjual, check-in, dan status pesanan dari `/organizer/dashboard/charts?event_id=` (periode 7/30/90 hari), serta daftar kelas tiket berperingkat. Halaman Keuangan `/organizer/finance` (`OrganizerFinance`) memakai `GET /organizer/finance` (opsional `start_date`/`end_date`): struk hitam berisi penjualan tiket − diskon = bersih organizer, lalu biaya layanan + pajak yang dibayar pembeli; rincian per konser dan 50 transaksi lunas terakhir. Belum ada saldo/penarikan dana. Halaman Promosi `/organizer/promotions` (`OrganizerPromotions`) memakai `/organizer/vouchers` (GET/POST, PATCH `is_active`, DELETE hanya bila belum dipakai): voucher terikat satu event organizer (`vouchers.event_id`) dan opsional satu kelas tiket (`vouchers.ticket_type_id`); backend hanya menerimanya bila semua tiket di keranjang dari event/kelas tiket itu. Menu Transaksi organizer dihapus. Halaman Tim `/organizer/team` (`OrganizerTeam`) memakai `/organizer/team`: pemilik/Project Manager membuat akun anggota (nama, email, jabatan kru) dan backend mengembalikan kata sandi sementara sekali tampil; anggota masuk lewat `/organizer/login` dan memakai data organizer pemilik. Ada 13 jabatan kru (`TEAM_ROLES` di backend, `roles` di `OrganizerTeam`) yang dipetakan ke 4 akses: kelola tim (Project Manager), ubah data + check-in (Show Director, Finance, Creative, Marketing), check-in saja (FOH/Usher, Security), dan lihat saja (sisanya); dijaga `organizerRoleGuard` dan `CheckInService` di backend. Pengelola tim bisa reset kata sandi anggota (`POST /organizer/team/:id/reset-password`, kata sandi sementara baru sekali tampil, sesi anggota dicabut). Menghapus anggota menonaktifkan akunnya. Tabel peran & izin ada di halaman Tim, jadi menu "Peran & izin" dihapus.
- **Pengelolaan konser organizer:** draf dan event ditolak dapat diedit, diajukan, atau dihapus lewat API organizer. Event dapat mengunggah lima berkas verifikasi (PKS, izin venue, izin keramaian, konfirmasi artis, SPTJM; bersifat opsional saat pengajuan) yang diunggah lewat `OrganizerEventDocuments` (multipart, PDF/JPG/PNG maksimal 5 MB, hanya saat draf atau ditolak). Form tambah event juga punya kolom kelima berkas (opsional); berkas diunggah satu per satu setelah event dibuat, dan bila ada yang gagal, dialog berkas dibuka untuk unggah ulang. `apiFetch` mengirim `FormData` apa adanya tanpa header JSON. Form event juga punya Banner (16:9) dan Poster (4:5) berpratinjau, bukan kolom URL: gambar diubah ke JPEG (`toJpeg`) lalu diunggah setelah event tersimpan ke `PUT /organizer/event/:id/images/:kind` (`uploadOrganizerEventImage`); backend menyimpannya publik di Cloudinary (nama tetap per event, unggah ulang menimpa) dan mengisi `banner`/`poster` (poster juga `thumbnail`). Hanya saat draf atau ditolak. Daftar kembali ke halaman terakhir yang tersedia setelah penghapusan. "Event saya" memakai kartu `EventCards` (sama dengan pemilih event denah/tiket), lengkap dengan filter status (hanya status yang ada di halaman itu). Saat admin menyetujui/menolak, `useEventStatusStream` (socket `event:published`/`event:rejected`) memuat ulang daftar dan menampilkan pemberitahuan, khusus event milik organizer itu; event terpilih membuka `OrganizerEventPanel` berisi aksi, checklist kesiapan (detail, berkas opsional, kelas tiket, denah kursi; tombol Ajukan aktif bila syarat utama lengkap), dan SLA review admin 3×24 jam (`src/lib/reviewSla.ts`, sementara dihitung dari `updated_at` karena backend belum menyimpan waktu pengajuan). Form tidak meminta ID: kategori dan kota dipilih dari `/organizer/categories` dan `/organizer/cities`, venue diketik (nama, alamat, kota) lalu dibuat backend, slug dibuat backend dari judul, dress code opsional. Saat edit, venue hanya dikirim bila berubah. Form menampilkan error validasi backend per kolom. Perubahan kelas tiket setelah event diajukan tidak mengirim harga yang dikunci backend.
- **Denah kursi:** editor organizer `OrganizerSeatMapEditor` (React-Konva, `next/dynamic` tanpa SSR) dengan state di `seatMapEditorStore` dan logika murni di `src/lib/seatMap.ts`; hanya untuk event draf/ditolak. Alur pembuatan event (komponen `Steps`): detail → kelas tiket → denah → ajukan. Setelah "Buat & lanjut ke tiket", `OrganizerEventList` membuka `/organizer/categories?event=<id>`; halaman tiket punya "Lanjut ke denah" bila sudah ada kelas tiket, dan halaman denah punya "Ajukan ke admin" (aktif bila ada kelas tiket, denah berisi, dan sudah disimpan) lalu kembali ke Event saya. Halaman denah dan kelas tiket memilih event lewat kartu `OrganizerEventRail` (mendukung `?event=<id>`), bukan `OrganizerEventPicker`. Viewer `SeatMapViewer` (SVG) dipakai untuk pratinjau, denah terkunci organizer, dan `PublicSeatMap` di detail konser. Editor dan viewer hanya merender elemen yang beririsan dengan viewport. Status kursi realtime lewat `useSeatStatusStream` (event `seat:status-changed`, hanya delta; butuh login dan `NEXT_PUBLIC_SOCKET_URL`). Token socket dibaca ulang setiap menyambung, dan saat tersambung ulang `PublicSeatMap` memuat ulang denah agar perubahan selama terputus tidak hilang. Reservasi dan transaksi anti double booking ada di backend. Elemen denah (panggung, area berdiri, pintu, FOH, toilet, bar, teks, kotak, lingkaran, tribun lengkung) memakai preset `SHAPE_PRESETS`, dipilih dari palet bergambar di atas kanvas, dan bisa diubah ukuran/diputar lewat Transformer Konva. Tribun lengkung (`curve`) digambar dari `curvePath(width, height)` (bentuk C terbuka ke kanan; tanpa kolom backend baru). Panel elemen punya Duplikat, Putar 90°, dan Balik (180°). Area (`seat_sections.shape`) bisa kotak, lingkaran, lengkung kiri, atau lengkung kanan; area non-kotak diisi lewat `fillSectionSeats` (kursi hanya di dalam bentuk, cek `insideShape`), area kotak tetap blok baris × kolom. Kursi yang diseret otomatis masuk area tempat ia dilepas (`sectionAt`, memperhitungkan bentuk dan putaran) beserta kelas tiket area, atau jadi kursi lepas bila di luar semua area. Label elemen dibalik `labelFlip` agar tidak terbaca terbalik. Notifikasi organizer (persetujuan/penolakan event) dibuat backend dan dikirim lewat socket `notification:new`; lonceng memberi titik dan halaman Notifikasi memuat ulang (`useSocketEvents`). Tombol "Impor dari gambar" sementara dimatikan (organizer menyusun denah manual); logikanya tetap ada: membaca piksel gambar di browser (diperkecil maks. 800 px) lalu `imageToDraft` (`src/lib/seatMapImport.ts`) menebak denah: bintik seragam = kursi, dikelompokkan per warna jadi area dan per baris; bidang besar = elemen (terlebar = panggung). Hasil mengganti draf lewat `replaceDraft` dan baru tersimpan saat organizer menekan Simpan. Unggah gambar denah sementara dimatikan lewat `SEAT_MAP_IMAGE_ENABLED = false` (`components/organizer/seatMapImage.ts`): kolom di form, panel gambar + latar editor di halaman denah, dan hitungan checklist disembunyikan; detail konser publik tetap menampilkan gambar lama bila ada. Saat aktif: form buat event punya kolom opsional gambar denah: gambar format apa pun diubah ke JPEG di browser (`toJpeg` di `components/organizer/seatMapImage.ts`) lalu diunggah sebagai berkas event jenis `seat_map` (Cloudinary, tanpa dibaca kursinya). Detail konser publik menerima `seat_map_image` (signed URL) dari `/events/:id`: bila denah punya kursi, `PublicSeatMap` memakai viewer realtime; bila tidak ada kursi, gambar JPEG itu yang ditampilkan. Halaman denah menampilkan dan bisa mengganti gambar ini, dan editor memakainya sebagai latar kanvas (dipaskan ke kanvas, transparansi diatur slider "Latar gambar", tidak ikut disimpan) untuk menjiplak kursi; bila ada, Ajukan aktif tanpa menyusun denah, dan checklist panel menganggap denah lengkap. Impor dari gambar hanya andal untuk denah digital berwarna berlatar polos, bukan foto. Kursi tersedia diwarnai sesuai `color` kelas tiket bila ada; form kelas tiket tidak lagi meminta warna, jadi kursi tanpa warna memakai warna status bawaan.
- **Persetujuan event admin:** `/admin/approvals` (`AdminApprovals`) memakai `GET /admin/events` per tab (Menunggu, Ditolak, Tayang), berkas dari `/admin/event/:id/documents`, serta aksi setujui/tolak lewat `adminApprovalStore`. Tolak wajib alasan (validasi di backend). Setujui dikunci hanya bila organizer belum terverifikasi (berkas event opsional, sama dengan backend); SLA 3×24 jam memakai `reviewSla`.
- **Check-in organizer:** `/organizer/checkin` (`OrganizerCheckIn`) memilih konser lewat `OrganizerEventPicker`, lalu satu panel "Pindai QR tiket" berisi pemindai kamera `OrganizerQrScanner` (jsQR + `getUserMedia`; kamera dinyalakan atas aksi petugas, decode ±8 fps, kode yang sama tidak dikirim ulang selama masih di frame dan baru boleh lagi 2 detik setelah gagal) serta input token manual di bawahnya. Kedua jalur memakai `ticketCheckInStore` → `POST /check-in`; hasilnya tampil di kolom feedback `aria-live` dan di daftar lima verifikasi terakhir. Bila kamera tidak tersedia/ditolak, panel tetap memakai input manual.
- **Halaman customer:** web tidak punya checkout. `/my-tickets` dan `/orders` hanya `AppOnlyNotice` yang mengarahkan ke aplikasi mobile; tiket dan pesanan asli ada di app.
- **Halaman footer:** `/about`, `/help`, `/terms`, `/privacy`, `/refund` memakai `InfoLayout` (gaya landing Tixo) dari `src/components/info/`; dokumen legal memakai `LegalDocument` (semua bagian tampil, daftar isi berjangkar, mis. `/terms#organizer`). Ketentuan organizer diambil dari `ORGANIZER_RULES`, kontak dari `SUPPORT_EMAIL` di `components/landing/data.ts`.
- **Alur data:** `Page/Component → Store (Zustand) → Service → lib/api (apiFetch) → Backend`. Komponen tidak memanggil `fetch` langsung.
- **Proxy API:** request ke `/api/*` diteruskan Next.js ke `${BACKEND_API_URL}/api/v1/*` (lihat `next.config.mjs`). Tidak perlu CORS. Default `BACKEND_API_URL=http://localhost:5000` (lihat `.env.example`).
- **Validasi:** frontend hanya cek kolom wajib & kecocokan input (`src/lib/validators.ts`). Aturan format/kekuatan ada di backend; tampilkan error per kolom dengan `fieldErrorsFrom()` dari `src/lib/api.ts`.
- **Auth:** access token & user disimpan di localStorage (`src/lib/storage.ts`), refresh token di cookie httpOnly dari backend. `/admin/*` dilindungi `src/app/admin/layout.tsx` (role admin); login admin dan organizer memakai UI Backstage bersama di `WorkspaceLogin`, dengan form di `WorkspaceLoginForm` serta latar dan kartu akses di `WorkspaceLoginArtwork`. Semua login (customer, admin, organizer) hanya lewat backend, tanpa akun mock; login workspace mengirim role masing-masing. Access token (15 menit) diperbarui otomatis oleh `apiFetch` lewat `/auth/refresh-token` saat dapat 401, satu refresh bersama untuk request paralel. Parameter `?redirect=` setelah login hanya menerima path internal (`safeRedirect` di `src/lib/redirect.ts`). Akses organizer tanpa sesi dan aksi keluar organizer mengarah ke `/organizer/login`. Pendaftaran organizer ada di `/organizer/register` (`OrganizerRegister`, publik): multipart ke `/auth/register-organizer` dengan empat berkas legalitas; slug profil dibuat dari nama perusahaan dan boleh diubah.
- **Data mock:** tidak ada lagi data mock atau cadangan localStorage; `festivalService` hanya `getFestivalById` (API) untuk detail konser. Jangan pakai mock untuk autentikasi, dan jangan pakai mock di halaman admin. Detail konser (`/concerts/[id]`) menampilkan status memuat dan "tidak ditemukan" bila backend gagal. Tema landing dipasang sebelum paint lewat script di `app/layout.tsx` (`html[data-landing]`) dan disinkronkan `themeStore`. Halaman admin memakai `monitoringStore` yang hanya berisi data backend; gagal muat ditampilkan layout admin lewat `loadError`. Sidebar admin dikelompokkan menjadi Ikhtisar, Persetujuan, Kelola, dan Platform (grup Master data dihapus). Seluruh menu admin sudah terhubung ke backend: `/admin/organizers` (`AdminOrganizers`, verifikasi & berkas legalitas organizer), `/admin/approvals` (`AdminApprovals`), `/admin/users`, `/admin/orders`, `/admin/banners` (`AdminBanners`), `/admin/vouchers` (`AdminVouchers`, voucher platform), `/admin/audit-logs` (`AdminAuditLogs`, audit perubahan & log aktivitas), `/admin/notifications` (`AdminNotifications`, daftar notifikasi & broadcast admin), serta `/admin/settings` (`AdminSettings`, profil `/auth/me` & reset kata sandi). Halaman Pengguna (`/admin/users`) dan Log transaksi (`/admin/orders`) memakai DashboardKit seperti halaman organizer.
- **Next.js 16:** file middleware bernama `src/proxy.ts` (bukan `middleware.ts`). Cek dokumentasi Next 16 sebelum memakai API yang mungkin berubah.

---

## 3. Struktur Project

```
Frontend_tiketkonser/
├── AGENTS.md
├── docs/                    # DESIGN-SYSTEM.md, photo-credits.md
├── public/images/           # bands/ (foto lineup), events/ (sampul tiket JPEG)
├── jest.config.js, jest.setup.js
└── src/
    ├── app/                 # route App Router (page.tsx, layout.tsx per folder)
    │   ├── page.tsx         # landing page
    │   ├── fonts.ts         # font brand (brandFonts)
    │   ├── globals.css      # token warna & utilitas
    │   ├── admin/           # workspace admin + login/ (CSS module sendiri)
    │   ├── organizer/       # workspace organizer
    │   └── auth/, profile/, my-tickets/, ...
    ├── components/
    │   ├── landing/         # section landing + helper animasi (TextRoll, Reveal, MotionProvider, ...)
    │   ├── admin/           # komponen khusus dashboard admin
    │   ├── organizer/       # komponen ringkasan, penjualan, dan check-in organizer
    │   ├── workspace/       # shell, kit dashboard, dan login bersama
    │   ├── customer/        # layout halaman customer
    │   ├── common/          # ErrorBoundary, ProtectedRoute
    │   └── ui/              # komponen dasar (Button, Input, Badge, ...)
    ├── hooks/               # useRateLimit
    ├── lib/                 # api, storage, validators, formatters, gsap, constants
    ├── services/            # pemanggilan API per domain (+ mock cadangan)
    ├── stores/              # Zustand store
    ├── types/               # tipe domain bersama (index.ts)
    └── proxy.ts             # Next.js proxy (redirect /festivals)
```

### Konvensi
- File komponen/halaman `.tsx`, logika non-UI `.ts`. Nama komponen PascalCase, hook `useXxx`.
- Test di folder `__tests__/` di samping kode (`*.test.ts(x)`).
- Komponen yang dipakai lintas halaman masuk `components/`; helper lintas domain masuk `lib/`.
- Animasi khusus satu halaman → CSS Module di folder halaman itu (contoh `src/components/workspace/login.module.css`).
- Ikuti nama & pola yang sudah ada; bila contoh di dokumen ini berbeda dengan repo, **yang di repo yang menang**.

---

## 4. Setup & Perintah

```bash
npm install
cp .env.example .env.local        # sesuaikan BACKEND_API_URL bila perlu
npm run dev                       # http://localhost:3001
npm run build && npm run start    # produksi lokal
npm test                          # Jest + coverage
npx eslint src                    # lint
npx tsc --noEmit                  # typecheck
```

Backend dijalankan terpisah dari repo `Backend_UKK` (`npm run dev`, port 5000).

---

## 5. UI & Animasi (ringkas)

Detail lengkap di `docs/DESIGN-SYSTEM.md`. Yang paling sering dilanggar:

- Pakai token warna (`bg-ink`, `bg-onyx`, `border-line`, `bg-blaze`, `text-tangerine`, `text-mute`, `bg-paper`), **bukan hex mentah**.
- Teks di atas oranye = `text-ink`.
- Dashboard (admin & organizer) hanya hitam, putih, oranye: kelas `workspace-theme` di `WorkspaceLayout` menimpa `--color-paper` dan `--color-status-*` di `globals.css`. Pakai token status, bukan hex merah/hijau.
- Judul `font-display` (Bricolage), isi `font-body` (Spline); bungkus layout dengan `brandFonts`.
- Animasi hanya `transform`/`opacity`. **Dilarang** `blur-*`, `backdrop-blur`, `mix-blend-mode` pada elemen besar/bergerak.
- Loop harus berhenti saat tidak terlihat; selalu ada fallback `prefers-reduced-motion`.
- Framer: impor `m` (bukan `motion`) dan bungkus halaman dengan `MotionProvider`.
- GSAP hanya untuk efek terikat scroll, selalu lewat `useGsap` (`src/lib/gsap.ts`). Pengecualian: animasi ringkas/buka sidebar workspace memakai `loadGsap` langsung.
- Satu elemen = satu sistem animasi (pisahkan wrapper bila CSS/GSAP/Framer sama-sama butuh `transform`).
- Gambar: JPEG 640×400 ≤ 60 KB, `next/image` dengan `unoptimized`; catat kredit di `docs/photo-credits.md`.
- Teks UI dalam Bahasa Indonesia, singkat dan santai.

### Skills design

Gunakan skill agent populer berikut untuk tugas UI. **`docs/DESIGN-SYSTEM.md` selalu menang**: skill dipakai untuk proses dan kualitas, bukan untuk mengganti palet, font, atau gaya Tixo.

| Skill | Sumber | Kapan dipakai |
|---|---|---|
| `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Sebelum membuat/mendesain ulang halaman atau komponen: arah visual, tipografi, menghindari tampilan template |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) | Setelah UI jadi: review aksesibilitas & UX (fokus, kontras, label, keyboard) |
| `vercel-react-best-practices` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) | Saat menulis/mereview komponen React & halaman Next.js: performa, bundle, data fetching |
| `webapp-testing` | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/webapp-testing) | Verifikasi di browser (Playwright): screenshot desktop & 390 px, cek console error |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Referensi pola UX/layout & chart (mis. dashboard). **Jangan** ambil palet/font-nya — pakai token Tixo |

**Pemasangan** (pilih sesuai agent; ikuti README sumbernya):
- CLI `skills` (sama seperti repo backend, tercatat di `skills-lock.json`): `npx skills add anthropics/skills` dan `npx skills add vercel-labs/agent-skills`, lalu pilih skill di atas.
- Claude Code (`ui-ux-pro-max`): `/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill` lalu `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill`.

---

## 6. Testing

- Jest dengan threshold **coverage 100%** (statements, branches, functions, lines) untuk `src/lib`, `src/stores`, `src/services` (kecuali `mockData.ts` dan `lib/gsap.ts`). Kode baru di folder tersebut wajib diberi test.
- Halaman/komponen diuji dengan Testing Library; cari elemen lewat role/label, bukan class CSS.
- `jest.setup.js` menyediakan polyfill `matchMedia` & `IntersectionObserver` (langsung melapor terlihat).
- Mock `fetch` dengan pola `jsonResponse({...})` seperti di `src/services/__tests__/authService.test.ts`.

---

## 7. Constraints & Rules (untuk AI Agent)

### Yang BOLEH
- Edit file di `src/`, `public/`, `docs/`, konfigurasi (`jest.config.js`, `next.config.mjs`, `eslint.config.mjs`).
- Menambah komponen/halaman mengikuti struktur di Section 3 dan design system.
- Update `AGENTS.md` / `docs/DESIGN-SYSTEM.md` bila behavior atau pola berubah.

### Yang TIDAK BOLEH
- Commit secret, `.env.local`, atau credential (hanya `.env.example` yang boleh di-commit).
- Menambah file `.js`/`.jsx` di `src/`.
- Menaruh aturan validasi bisnis di frontend (biarkan backend yang memutuskan).
- Memakai data/akun mock untuk login admin atau melewati pengecekan role.
- Memanggil `fetch` langsung dari komponen (lewat service + `apiFetch`).
- Menambah dependency berat tanpa alasan jelas (cek ukuran bundle; GSAP & Framer sudah tersedia).
- Mengubah repo backend dari sini tanpa diminta.
- Menambah fitur di luar permintaan, atau refactor/rename/reformat kode di luar scope.
- Mencantumkan AI sebagai co-author/penulis (mis. trailer `Co-Authored-By`) di commit atau PR.
- `console.log` sisa debug, dan komentar panjang — komentar cukup satu baris singkat.

### Perubahan Minimal
- Ubah hanya yang diminta. Pertahankan teks/label yang dipakai test kecuali memang diminta berubah.

### Output Format
- Conventional commits berbahasa Indonesia: `feat:`, `fix:`, `refactor:`, `perf:`, `test:`, `docs:`, `chore:`.
- Ringkasan tugas: apa yang diubah, file terdampak, hasil verifikasi.

---

## 8. Workflow per Task

1. Baca file terkait (halaman, komponen, store, service) dan `docs/DESIGN-SYSTEM.md` untuk tugas UI; gunakan skill `frontend-design` sebelum mendesain.
2. Untuk fitur yang memakai API: cek endpoint & format respons di repo backend (`src/modules/<domain>/`).
3. Implementasi dari bawah ke atas: `types` → `service` → `store` → komponen/halaman.
4. Tambah/ubah test; jalankan `npm test`, `npx eslint src`, `npx tsc --noEmit` sampai bersih.
5. Untuk perubahan UI: review dengan `web-design-guidelines`, lalu cek di browser (`webapp-testing`) pada desktop dan lebar 390 px (tanpa scroll horizontal).
6. Commit dengan conventional commit; update dokumen ini bila arsitektur/behavior berubah.
