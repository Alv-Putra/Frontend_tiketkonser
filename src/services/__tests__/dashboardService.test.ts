import { ApiError, apiFetch } from '@/lib/api';
import {
  approveAdminEvent,
  fetchAdminEventDocuments,
  fetchAdminEvents,
  rejectAdminEvent,
  checkInTicket,
  createOrganizerEvent,
  createOrganizerTicket,
  deleteOrganizerEvent,
  deleteOrganizerTicket,
  fetchAdminCharts,
  fetchAdminDashboard,
  fetchNotifications,
  fetchOrganizerCategories,
  fetchOrganizerProfile,
  fetchOrganizerCities,
  fetchOrganizerEventDocuments,
  uploadOrganizerEventDocument,
  uploadOrganizerEventImage,
  fetchOrganizerSeatMap,
  findOrganizerSeatMap,
  fetchPublicSeatMap,
  saveOrganizerSeatMap,
  markNotificationRead,
  fetchOrganizerCharts,
  fetchOrganizerFinance,
  fetchOrganizerVouchers,
  fetchOrganizerTeam,
  addOrganizerMember,
  setOrganizerMemberRole,
  removeOrganizerMember,
  resetOrganizerMemberPassword,
  createOrganizerVoucher,
  setOrganizerVoucherActive,
  deleteOrganizerVoucher,
  fetchOrganizerDashboardEvents,
  fetchOrganizerDashboardSales,
  fetchOrganizerEventDetail,
  fetchOrganizerTickets,
  fetchWorkspaceNotifications,
  submitOrganizerEvent,
  updateOrganizerEvent,
  updateOrganizerTicket,
  fetchAdminOrganizers,
  fetchAdminOrganizerDocuments,
  updateAdminOrganizerStatus,
  fetchAdminBanners,
  createAdminBanner,
  updateAdminBanner,
  deleteAdminBanner,
  fetchAdminVouchers,
  createAdminVoucher,
  setAdminVoucherActive,
  deleteAdminVoucher,
  fetchAdminAuditLogs,
  fetchAdminActivityLogs,
  broadcastAdminNotification,
  fetchAuthProfile,
  updateAuthProfile,
  requestAuthPasswordReset,
} from '../dashboardService';

jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiFetch: jest.fn() }));

test('menggunakan endpoint dashboard dan check-in sesuai kontrak backend', async () => {
  const response = { sample: true };
  jest.mocked(apiFetch).mockResolvedValue(response);

  await expect(fetchAdminDashboard()).resolves.toEqual(response);
  await expect(fetchOrganizerDashboardEvents(2)).resolves.toEqual(response);
  await expect(fetchOrganizerDashboardSales('23')).resolves.toEqual(response);
  await expect(checkInTicket('23', 'qr-token')).resolves.toEqual(response);
  await expect(fetchWorkspaceNotifications()).resolves.toEqual(response);
  expect(apiFetch).toHaveBeenNthCalledWith(5, '/api/v1/notifications?limit=5');

  expect(apiFetch).toHaveBeenNthCalledWith(1, '/api/v1/admin/dashboard');
  expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/v1/organizer/event?page=2');
  expect(apiFetch).toHaveBeenNthCalledWith(3, '/api/v1/organizer/event/23/sales');
  expect(apiFetch).toHaveBeenNthCalledWith(4, '/api/v1/check-in', {
    method: 'POST', body: { event_id: '23', qr_token: 'qr-token' },
  });
});

test('memanggil endpoint review event admin', async () => {
  jest.mocked(apiFetch).mockReset().mockResolvedValue({});

  await fetchAdminEvents('pending_review');
  await fetchAdminEvents('rejected', 3);
  await fetchAdminEventDocuments('7');
  await approveAdminEvent('7');
  await rejectAdminEvent('7', 'Izin venue kedaluwarsa');

  expect(jest.mocked(apiFetch).mock.calls).toEqual([
    ['/api/v1/admin/events?status=pending_review&page=1&limit=10'],
    ['/api/v1/admin/events?status=rejected&page=3&limit=10'],
    ['/api/v1/admin/event/7/documents'],
    ['/api/v1/admin/event/7/approve', { method: 'PUT' }],
    ['/api/v1/admin/event/7/reject', { method: 'PUT', body: { reason: 'Izin venue kedaluwarsa' } }],
  ]);
});

test('mengirim filter analitik hanya saat diberikan', async () => {
  const response = { charts: {} };
  jest.mocked(apiFetch).mockResolvedValue(response);

  await expect(fetchOrganizerCharts()).resolves.toBe(response);
  expect(apiFetch).toHaveBeenLastCalledWith('/api/v1/organizer/dashboard/charts');
  await expect(fetchOrganizerCharts({})).resolves.toBe(response);
  expect(apiFetch).toHaveBeenLastCalledWith('/api/v1/organizer/dashboard/charts');
  await expect(fetchOrganizerCharts({
    event_id: '23',
    interval: 'week',
    start_date: '2026-11-01',
    end_date: '2026-11-25',
  })).resolves.toBe(response);
  expect(apiFetch).toHaveBeenLastCalledWith('/api/v1/organizer/dashboard/charts?event_id=23&interval=week&start_date=2026-11-01&end_date=2026-11-25');
});

const event = {
  venue: { name: 'GBK', city_id: '9007199254740993' },
  category_id: '1',
  title: 'Tixo Live',
  start_at: '2026-11-25T12:00:00Z',
  end_at: '2026-11-25T15:00:00Z',
};
const ticket = { event_id: '23', name: 'Festival', price: 150000, quota: 200 };

test.each([
  ['detail event', () => fetchOrganizerEventDetail('23'), ['/api/v1/organizer/event/23']],
  ['buat event', () => createOrganizerEvent(event), ['/api/v1/organizer/event', { method: 'POST', body: event }]],
  ['ubah event', () => updateOrganizerEvent('23', { title: 'Konser baru' }), ['/api/v1/organizer/event/23', { method: 'PATCH', body: { title: 'Konser baru' } }]],
  ['hapus event', () => deleteOrganizerEvent('23'), ['/api/v1/organizer/event/23', { method: 'DELETE' }]],
  ['ajukan event', () => submitOrganizerEvent('23'), ['/api/v1/organizer/event/23/submit', { method: 'POST' }]],
  ['daftar tiket', () => fetchOrganizerTickets('23'), ['/api/v1/organizer/event/23/tickets']],
  ['buat tiket', () => createOrganizerTicket(ticket), ['/api/v1/organizer/tickets', { method: 'POST', body: ticket }]],
  ['ubah kuota tiket', () => updateOrganizerTicket('42', { quota: 300 }), ['/api/v1/organizer/tickets/42', { method: 'PATCH', body: { quota: 300 } }]],
  ['hapus tiket', () => deleteOrganizerTicket('42'), ['/api/v1/organizer/tickets/42', { method: 'DELETE' }]],
] as const)('menggunakan kontrak backend untuk %s', async (_label, request, args) => {
  const response = { id: '23' };
  jest.mocked(apiFetch).mockResolvedValue(response);

  await expect(request()).resolves.toBe(response);
  expect(apiFetch).toHaveBeenLastCalledWith(...args);
});

test('memuat tren admin untuk rentang dan interval yang dipilih', async () => {
  const response = { chart: 'admin sales' };
  jest.mocked(apiFetch).mockResolvedValue(response);
  await expect(fetchAdminCharts({ interval: 'month', start_date: '2026-09-01', end_date: '2026-11-25' })).resolves.toBe(response);
  expect(apiFetch).toHaveBeenLastCalledWith('/api/v1/admin/dashboard/charts?interval=month&start_date=2026-09-01&end_date=2026-11-25');
});

test('memakai endpoint notifikasi dan denah organizer', async () => {
  jest.mocked(apiFetch).mockReset().mockResolvedValue({});

  await fetchNotifications(3);
  await markNotificationRead('7');
  await fetchOrganizerSeatMap('23');

  expect(apiFetch).toHaveBeenNthCalledWith(1, '/api/v1/notifications?page=3&limit=10');
  expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/v1/notifications/7/read', { method: 'PATCH' });
  expect(apiFetch).toHaveBeenNthCalledWith(3, '/api/v1/organizer/event/23/seat-map');
});

test('findOrganizerSeatMap mengubah 404 menjadi null dan meneruskan error lain', async () => {
  const map = { id: '1' };
  jest.mocked(apiFetch).mockReset()
    .mockResolvedValueOnce(map)
    .mockRejectedValueOnce(new ApiError('Tidak ada', { status: 404 }))
    .mockRejectedValueOnce(new ApiError('Gagal', { status: 500 }));

  await expect(findOrganizerSeatMap('23')).resolves.toBe(map);
  await expect(findOrganizerSeatMap('23')).resolves.toBeNull();
  await expect(findOrganizerSeatMap('23')).rejects.toThrow('Gagal');
});

test('memakai endpoint berkas verifikasi event organizer', async () => {
  jest.mocked(apiFetch).mockReset().mockResolvedValue({});
  const file = new File(['pdf'], 'pks.pdf', { type: 'application/pdf' });

  await fetchOrganizerEventDocuments('23');
  await uploadOrganizerEventDocument('23', 'venue_permit', file);

  expect(apiFetch).toHaveBeenNthCalledWith(1, '/api/v1/organizer/event/23/documents');
  const [path, options] = jest.mocked(apiFetch).mock.calls[1];
  expect(path).toBe('/api/v1/organizer/event/23/documents/venue_permit');
  expect(options.method).toBe('PUT');
  expect((options.body as FormData).get('file')).toBe(file);
});

test('mengunggah banner atau poster event organizer', async () => {
  jest.mocked(apiFetch).mockReset().mockResolvedValue({ poster: 'https://img' });
  const file = new File(['jpg'], 'poster.jpg', { type: 'image/jpeg' });

  await expect(uploadOrganizerEventImage('23', 'poster', file)).resolves.toEqual({ poster: 'https://img' });
  const [path, options] = jest.mocked(apiFetch).mock.calls[0];
  expect(path).toBe('/api/v1/organizer/event/23/images/poster');
  expect(options.method).toBe('PUT');
  expect((options.body as FormData).get('file')).toBe(file);
});

test('memakai endpoint master data form event organizer', async () => {
  jest.mocked(apiFetch).mockReset().mockResolvedValue([]);

  await fetchOrganizerCategories();
  await fetchOrganizerCities();
  await fetchOrganizerProfile();

  expect(apiFetch).toHaveBeenNthCalledWith(1, '/api/v1/organizer/categories');
  expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/v1/organizer/cities');
  expect(apiFetch).toHaveBeenNthCalledWith(3, '/api/v1/organizer/profile');
});

test('menyimpan denah organizer dan mengambil denah publik dengan viewport', async () => {
  jest.mocked(apiFetch).mockReset().mockResolvedValue({});
  const payload = { width: 800, height: 600, sections: [], seats: [], shapes: [] };

  await saveOrganizerSeatMap('23', payload);
  await fetchPublicSeatMap('23');
  await fetchPublicSeatMap('23', { x: 10.4, y: 0, width: 400.6, height: 300 });

  expect(apiFetch).toHaveBeenNthCalledWith(1, '/api/v1/organizer/event/23/seat-map', { method: 'PUT', body: payload });
  expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/v1/events/23/seat-map', { auth: false });
  expect(apiFetch).toHaveBeenNthCalledWith(3, '/api/v1/events/23/seat-map?x=10&y=0&width=401&height=300', { auth: false });
});

test('fetchOrganizerFinance mengirim rentang tanggal hanya bila ada', async () => {
  jest.mocked(apiFetch).mockClear().mockResolvedValue({});
  await fetchOrganizerFinance();
  await fetchOrganizerFinance({ start_date: '2026-11-06', end_date: '' });
  expect(apiFetch).toHaveBeenNthCalledWith(1, '/api/v1/organizer/finance');
  expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/v1/organizer/finance?start_date=2026-11-06');
});

test('voucher organizer memakai endpoint /organizer/vouchers', async () => {
  jest.mocked(apiFetch).mockClear().mockResolvedValue({});
  await fetchOrganizerVouchers();
  await createOrganizerVoucher({ event_id: '3', code: 'HEMAT', discount_type: 'fixed', discount_value: 5000 });
  await setOrganizerVoucherActive('5', false);
  await deleteOrganizerVoucher('5');
  expect(apiFetch).toHaveBeenNthCalledWith(1, '/api/v1/organizer/vouchers');
  expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/v1/organizer/vouchers', { method: 'POST', body: { event_id: '3', code: 'HEMAT', discount_type: 'fixed', discount_value: 5000 } });
  expect(apiFetch).toHaveBeenNthCalledWith(3, '/api/v1/organizer/vouchers/5', { method: 'PATCH', body: { is_active: false } });
  expect(apiFetch).toHaveBeenNthCalledWith(4, '/api/v1/organizer/vouchers/5', { method: 'DELETE' });
});

test('tim organizer memakai endpoint /organizer/team', async () => {
  jest.mocked(apiFetch).mockClear().mockResolvedValue({});
  await fetchOrganizerTeam();
  await addOrganizerMember({ email: 'a@x.id', full_name: 'A', role: 'marketing' });
  await setOrganizerMemberRole('3', 'documentation');
  await removeOrganizerMember('3');
  await resetOrganizerMemberPassword('3');
  expect(apiFetch).toHaveBeenNthCalledWith(1, '/api/v1/organizer/team');
  expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/v1/organizer/team', { method: 'POST', body: { email: 'a@x.id', full_name: 'A', role: 'marketing' } });
  expect(apiFetch).toHaveBeenNthCalledWith(3, '/api/v1/organizer/team/3', { method: 'PATCH', body: { role: 'documentation' } });
  expect(apiFetch).toHaveBeenNthCalledWith(4, '/api/v1/organizer/team/3', { method: 'DELETE' });
  expect(apiFetch).toHaveBeenNthCalledWith(5, '/api/v1/organizer/team/3/reset-password', { method: 'POST' });
});

test('endpoint verifikasi organizer, banner, voucher, log, broadcast, dan profil admin', async () => {
  jest.mocked(apiFetch).mockClear().mockResolvedValue({});

  await fetchAdminOrganizers();
  await fetchAdminOrganizers({ status: 'pending', search: 'tixo', page: 2, limit: 10 });
  await fetchAdminOrganizerDocuments('9');
  await updateAdminOrganizerStatus('9', 'verified');

  await fetchAdminBanners();
  await fetchAdminBanners({ search: undefined });
  await fetchAdminBanners({ search: '', page: 1 });
  await createAdminBanner({ title: 'Promo', image: 'https://img.test/a.jpg', sort_order: 1, is_active: true });
  await updateAdminBanner('4', { is_active: false });
  await deleteAdminBanner('4');

  await fetchAdminVouchers();
  await fetchAdminVouchers({ search: 'PROMO', is_active: true, page: 1, limit: 10 });
  await createAdminVoucher({ code: 'PROMO', discount_type: 'percentage', discount_value: 10 });
  await setAdminVoucherActive('6', false);
  await deleteAdminVoucher('6');

  await fetchAdminAuditLogs();
  await fetchAdminAuditLogs({ action: 'update', table_name: 'events', start_date: '2026-12-01', page: 1, limit: 20 });
  await fetchAdminActivityLogs();
  await fetchAdminActivityLogs({ page: 2, limit: 20 });

  await broadcastAdminNotification({ title: 'Info', message: 'Maintenance', role: 'all', type: 'system' });
  await fetchAuthProfile();
  await updateAuthProfile({ full_name: 'Admin Baru' });
  await requestAuthPasswordReset('admin@tixo.id');

  expect(jest.mocked(apiFetch).mock.calls).toEqual([
    ['/api/v1/admin/organizers'],
    ['/api/v1/admin/organizers?status=pending&search=tixo&page=2&limit=10'],
    ['/api/v1/admin/organizers/9/documents'],
    ['/api/v1/admin/organizers/9/status', { method: 'PATCH', body: { status: 'verified' } }],
    ['/api/v1/admin/banners'],
    ['/api/v1/admin/banners'],
    ['/api/v1/admin/banners?page=1'],
    ['/api/v1/admin/banners', { method: 'POST', body: { title: 'Promo', image: 'https://img.test/a.jpg', sort_order: 1, is_active: true } }],
    ['/api/v1/admin/banners/4', { method: 'PATCH', body: { is_active: false } }],
    ['/api/v1/admin/banners/4', { method: 'DELETE' }],
    ['/api/v1/admin/vouchers'],
    ['/api/v1/admin/vouchers?search=PROMO&is_active=true&page=1&limit=10'],
    ['/api/v1/admin/vouchers', { method: 'POST', body: { code: 'PROMO', discount_type: 'percentage', discount_value: 10 } }],
    ['/api/v1/admin/vouchers/6', { method: 'PATCH', body: { is_active: false } }],
    ['/api/v1/admin/vouchers/6', { method: 'DELETE' }],
    ['/api/v1/admin/audit-logs'],
    ['/api/v1/admin/audit-logs?action=update&table_name=events&start_date=2026-12-01&page=1&limit=20'],
    ['/api/v1/admin/activity-logs'],
    ['/api/v1/admin/activity-logs?page=2&limit=20'],
    ['/api/v1/notifications/broadcast', { method: 'POST', body: { title: 'Info', message: 'Maintenance', role: 'all', type: 'system' } }],
    ['/api/v1/auth/me'],
    ['/api/v1/auth/me', { method: 'PATCH', body: { full_name: 'Admin Baru' } }],
    ['/api/v1/auth/reset-password/request', { method: 'POST', auth: false, body: { email: 'admin@tixo.id' } }],
  ]);
});
