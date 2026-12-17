import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminOrganizers from '../AdminOrganizers';
import AdminBanners from '../AdminBanners';
import AdminVouchers from '../AdminVouchers';
import AdminAuditLogs from '../AdminAuditLogs';
import AdminNotifications from '../AdminNotifications';
import AdminSettings from '../AdminSettings';
import AdminDashboardSummary from '../AdminDashboardSummary';
import {
  broadcastAdminNotification,
  createAdminBanner,
  createAdminVoucher,
  fetchAdminActivityLogs,
  fetchAdminAuditLogs,
  fetchAdminBanners,
  fetchAdminOrganizerDocuments,
  fetchAdminOrganizers,
  fetchAdminVouchers,
  fetchAuthProfile,
  fetchNotifications,
  requestAuthPasswordReset,
  updateAdminOrganizerStatus,
  updateAuthProfile,
} from '@/services/dashboardService';

jest.mock('@/services/dashboardService', () => ({
  fetchAdminOrganizers: jest.fn(),
  fetchAdminOrganizerDocuments: jest.fn(),
  updateAdminOrganizerStatus: jest.fn(),
  fetchAdminBanners: jest.fn(),
  createAdminBanner: jest.fn(),
  updateAdminBanner: jest.fn(),
  deleteAdminBanner: jest.fn(),
  fetchAdminVouchers: jest.fn(),
  createAdminVoucher: jest.fn(),
  setAdminVoucherActive: jest.fn(),
  deleteAdminVoucher: jest.fn(),
  fetchAdminAuditLogs: jest.fn(),
  fetchAdminActivityLogs: jest.fn(),
  fetchNotifications: jest.fn(),
  markNotificationRead: jest.fn(),
  broadcastAdminNotification: jest.fn(),
  fetchAuthProfile: jest.fn(),
  updateAuthProfile: jest.fn(),
  requestAuthPasswordReset: jest.fn(),
}));

jest.mock('@/hooks/useSocketEvents', () => ({
  useSocketEvents: jest.fn(),
}));

jest.mock('@/services/authService', () => ({
  __esModule: true,
  default: { updateProfileLocal: jest.fn() },
}));

jest.mock('@/stores/authStore', () => ({
  __esModule: true,
  default: (selector: (s: { hydrate: () => void }) => unknown) => selector({ hydrate: jest.fn() }),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); };
});

test('verifikasi organizer memuat dokumen dan menyetujui organizer', async () => {
  jest.mocked(fetchAdminOrganizers).mockResolvedValue({
    data: [{
      id: '9', public_id: 'org-9', company_name: 'PT Suara Kita', slug: 'suara-kita',
      email: 'halo@suara.id', phone: '081234567890', website: null, description: null, address: null,
      status: 'pending', verified_at: null, created_at: '2026-12-01T00:00:00.000Z',
      owner: { id: '2', email: 'owner@suara.id', userProfiles: [{ full_name: 'Budi' }] },
      _count: { events: 2 },
    }],
    total: 1, page: 1, limit: 10, totalPages: 1,
  });
  jest.mocked(fetchAdminOrganizerDocuments).mockResolvedValue([
    { type: 'business_entity', original_name: 'akta.pdf', mime_type: 'application/pdf', size: 100, uploaded_at: '2026-12-01T00:00:00.000Z', url: 'https://cdn/1' },
    { type: 'nib', original_name: 'nib.pdf', mime_type: 'application/pdf', size: 100, uploaded_at: '2026-12-01T00:00:00.000Z', url: 'https://cdn/2' },
    { type: 'npwp', original_name: 'npwp.pdf', mime_type: 'application/pdf', size: 100, uploaded_at: '2026-12-01T00:00:00.000Z', url: 'https://cdn/3' },
    { type: 'pic_ktp', original_name: 'ktp.jpg', mime_type: 'image/jpeg', size: 100, uploaded_at: '2026-12-01T00:00:00.000Z', url: 'https://cdn/4' },
  ]);
  jest.mocked(updateAdminOrganizerStatus).mockResolvedValue({} as never);

  render(<AdminOrganizers />);
  expect(await screen.findByRole('heading', { name: 'PT Suara Kita' })).toBeInTheDocument();
  const verifyBtn = screen.getByRole('button', { name: 'Verifikasi' });
  await waitFor(() => expect(verifyBtn).toBeEnabled());
  await userEvent.click(verifyBtn);
  expect(updateAdminOrganizerStatus).toHaveBeenCalledWith('9', 'verified');
});

test('banner menampilkan daftar dan menambah banner baru', async () => {
  jest.mocked(fetchAdminBanners).mockResolvedValue({
    data: [{ id: '1', public_id: 'b-1', title: 'Konser Tahun Baru', image: 'https://img.test/1.jpg', url: 'https://tixo.id', is_active: true, sort_order: 0, created_at: '2026-12-01T00:00:00.000Z', updated_at: null }],
    total: 1, page: 1, limit: 12, totalPages: 1,
  });
  jest.mocked(createAdminBanner).mockResolvedValue({} as never);

  render(<AdminBanners />);
  expect(await screen.findByText('Konser Tahun Baru')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Tambah banner' }));
  await userEvent.type(screen.getByLabelText('Judul banner'), 'Promo Natal');
  await userEvent.type(screen.getByLabelText('URL gambar *'), 'https://img.test/natal.jpg');
  await userEvent.click(screen.getByRole('button', { name: 'Simpan banner' }));
  expect(createAdminBanner).toHaveBeenCalledWith(expect.objectContaining({ title: 'Promo Natal', image: 'https://img.test/natal.jpg' }));
});

test('voucher platform menampilkan kupon dan membuat voucher baru', async () => {
  jest.mocked(fetchAdminVouchers).mockResolvedValue({
    data: [{ id: '4', code: 'TIXO10', discount_type: 'percentage', discount_value: '10', max_discount: '25000', quota: 50, start_at: null, end_at: null, is_active: true, used: 0, created_at: '2026-12-01T00:00:00.000Z' }],
    total: 1, page: 1, limit: 10, totalPages: 1,
  });
  jest.mocked(createAdminVoucher).mockResolvedValue({} as never);

  render(<AdminVouchers />);
  expect(await screen.findByText('TIXO10')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Buat voucher' }));
  await userEvent.type(screen.getByLabelText('Kode voucher *'), 'AKHIRTAHUN');
  await userEvent.type(screen.getByLabelText('Diskon (%) *'), '15');
  await userEvent.click(screen.getAllByRole('button', { name: 'Buat voucher' }).at(-1)!);
  expect(createAdminVoucher).toHaveBeenCalledWith(expect.objectContaining({ code: 'AKHIRTAHUN', discount_type: 'percentage', discount_value: 15 }));
});

test('audit log menampilkan perubahan data dan beralih ke aktivitas pengguna', async () => {
  jest.mocked(fetchAdminAuditLogs).mockResolvedValue({
    data: [{ id: '1', user_id: '1', action: 'update', table_name: 'events', record_id: '7', old_data: { status: 'pending_review' }, new_data: { status: 'published' }, ip_address: '127.0.0.1', user_agent: 'Chrome', created_at: '2026-12-01T10:00:00.000Z', user: { id: '1', email: 'admin@tixo.id' } }],
    total: 1, page: 1, limit: 20, totalPages: 1,
  });
  jest.mocked(fetchAdminActivityLogs).mockResolvedValue({
    data: [{ id: '2', user_id: '3', activity: 'Login berhasil', reference_type: 'users', reference_id: '3', created_at: '2026-12-01T11:00:00.000Z', user: { id: '3', email: 'buyer@tixo.id' } }],
    total: 1, page: 1, limit: 20, totalPages: 1,
  });

  render(<AdminAuditLogs />);
  expect(await screen.findByText('events')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Lihat/ }));
  expect(screen.getByText('Detail perubahan data')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Tutup' }));

  await userEvent.click(screen.getByRole('button', { name: 'Aktivitas pengguna' }));
  expect(await screen.findByText('Login berhasil')).toBeInTheDocument();
});

test('notifikasi admin menampilkan daftar dan mengirim broadcast', async () => {
  jest.mocked(fetchNotifications).mockResolvedValue({
    data: [{ id: '1', title: 'Event baru diajukan', message: 'Cek antrean review', type: 'event', is_read: false, created_at: '2026-12-01T10:00:00.000Z' }],
    total: 1, unread: 1, totalPages: 1,
  });
  jest.mocked(broadcastAdminNotification).mockResolvedValue({ recipients: 12, push_sent: 5 });

  render(<AdminNotifications />);
  expect(await screen.findByText('Event baru diajukan')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Kirim broadcast' }));
  await userEvent.type(screen.getByLabelText('Judul pengumuman *'), 'Info Pemeliharaan');
  await userEvent.click(screen.getByRole('button', { name: 'Kirim sekarang' }));
  expect(broadcastAdminNotification).toHaveBeenCalledWith(expect.objectContaining({ title: 'Info Pemeliharaan', role: 'all', type: 'system' }));
  expect(await screen.findByText(/Broadcast terkirim ke 12 akun/)).toBeInTheDocument();
});

test('pengaturan admin memuat profil, memperbarui nama, dan mengirim reset kata sandi', async () => {
  jest.mocked(fetchAuthProfile).mockResolvedValue({
    public_id: 'adm-1', email: 'admin@tixo.id', role: 'admin', full_name: 'Admin Tixo',
    phone: '081234567890', gender: 'male', birth_date: '1995-05-10T00:00:00.000Z', avatar: null, address: 'Jakarta',
  });
  jest.mocked(updateAuthProfile).mockResolvedValue({
    public_id: 'adm-1', email: 'admin@tixo.id', role: 'admin', full_name: 'Admin Utama',
    phone: '081234567890', gender: 'male', birth_date: '1995-05-10T00:00:00.000Z', avatar: null, address: 'Jakarta',
  });
  jest.mocked(requestAuthPasswordReset).mockResolvedValue({});

  render(<AdminSettings />);
  const nameInput = await screen.findByLabelText('Nama lengkap *');
  await userEvent.clear(nameInput);
  await userEvent.type(nameInput, 'Admin Utama');
  await userEvent.click(screen.getByRole('button', { name: 'Simpan profil' }));
  expect(updateAuthProfile).toHaveBeenCalledWith(expect.objectContaining({ full_name: 'Admin Utama' }));

  await userEvent.click(screen.getByRole('button', { name: 'Kirim tautan reset kata sandi' }));
  expect(requestAuthPasswordReset).toHaveBeenCalledWith('admin@tixo.id');
});

test('ringkasan dashboard admin menampilkan rincian pembagian revenue dari backend', () => {
  render(
    <AdminDashboardSummary
      totals={{ users: 10, organizers: 2, events: 4, pending_events: 1, paid_orders: 5, paid_revenue: 102500 }}
      revenue={{
        gross_volume: 102500,
        organizer_share: 95000,
        platform_revenue: 2500,
        service_fee: 5000,
        platform_discount: 2500,
        tax_collected: 5000,
      }}
      orders={[]}
    />,
  );
  expect(screen.getByText('Hak organizer')).toBeInTheDocument();
  expect(screen.getByText('Pendapatan platform')).toBeInTheDocument();
  expect(screen.getByText('Diskon voucher platform')).toBeInTheDocument();
  expect(screen.getByText('Pajak terkumpul')).toBeInTheDocument();
});
