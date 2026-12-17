import defaultMonitoringService, { monitoringService } from '../monitoringService';
import { apiFetch } from '@/lib/api';

jest.mock('@/lib/api', () => ({ apiFetch: jest.fn() }));
const api = jest.mocked(apiFetch);

const resetService = () => Object.assign(monitoringService, {
  concerts: [], artists: [], orders: [], payments: [], users: [],
});

describe('MonitoringService', () => {
  beforeEach(() => {
    api.mockReset();
    resetService();
  });

  it('mengekspor instance default dan bernama yang sama', () => {
    expect(defaultMonitoringService).toBe(monitoringService);
  });

  it('mulai kosong tanpa data contoh', () => {
    expect(monitoringService.artists).toEqual([]);
    expect(monitoringService.orders).toEqual([]);
    expect(monitoringService.users).toEqual([]);
  });

  describe('fetchUsersFromApi', () => {
    const rawUser = (extra = {}) => ({ id: 7, email: 'budi@mail.com', is_active: true, created_at: '2026-03-01T00:00:00Z', ...extra });

    it('memetakan pengguna dan mengirim filter ke backend', async () => {
      api.mockResolvedValue([
        rawUser({ public_id: 'pub-7', role: { name: 'organizer' }, userProfiles: [{ full_name: 'Budi' }] }),
        rawUser({ id: 8, is_active: false }),
      ]);
      await monitoringService.fetchUsersFromApi({ search: 'budi', role: 'Organizer' });

      expect(api).toHaveBeenCalledWith('/api/v1/admin/users?limit=100&search=budi&role=organizer');
      expect(monitoringService.users).toEqual([
        expect.objectContaining({ id: '7', public_id: 'pub-7', name: 'Budi', role: 'Organizer', status: 'Aktif' }),
        expect.objectContaining({ id: '8', public_id: '8', name: 'budi', role: 'Customer', status: 'Nonaktif' }),
      ]);
    });

    it('tanpa filter memanggil endpoint polos dan menerima bentuk { data }', async () => {
      api.mockResolvedValue({ data: [rawUser()] });
      await monitoringService.fetchUsersFromApi({ role: 'Semua' });
      expect(api).toHaveBeenCalledWith('/api/v1/admin/users?limit=100');
      expect(monitoringService.users).toHaveLength(1);
    });

    it('memetakan filter Customer menjadi role buyer di backend', async () => {
      api.mockResolvedValue({ data: [rawUser()] });
      await monitoringService.fetchUsersFromApi({ role: 'Customer' });
      expect(api).toHaveBeenCalledWith('/api/v1/admin/users?limit=100&role=buyer');
    });

    it('daftar kosong dari backend mengosongkan data lama', async () => {
      monitoringService.users = [{ id: 'lama' }];
      api.mockResolvedValue({});
      await monitoringService.fetchUsersFromApi();
      expect(monitoringService.users).toEqual([]);
    });

    it('meneruskan error dan tidak mengisi data contoh', async () => {
      api.mockRejectedValue(new Error('offline'));
      await expect(monitoringService.fetchUsersFromApi()).rejects.toThrow('offline');
      expect(monitoringService.users).toEqual([]);
    });
  });

  describe('updateUserStatusApi', () => {
    it('mengirim status dan memperbarui pengguna lokal', async () => {
      monitoringService.users = [{ id: '7', public_id: 'pub-7', status: 'Aktif' }, { id: '8', public_id: '8', status: 'Aktif' }];
      api.mockResolvedValue(null);
      await monitoringService.updateUserStatusApi('pub-7', false);
      await monitoringService.updateUserStatusApi(8, false);
      await monitoringService.updateUserStatusApi('x', true);
      expect(monitoringService.users.map((u) => u.status)).toEqual(['Nonaktif', 'Nonaktif']);

      await monitoringService.updateUserStatusApi('7', true);
      expect(api).toHaveBeenCalledWith('/api/v1/admin/users/pub-7/status', { method: 'PATCH', body: { is_active: false } });
      expect(monitoringService.users[0].status).toBe('Aktif');
    });

    it('meneruskan error tanpa mengubah status', async () => {
      monitoringService.users = [{ id: '7', public_id: '7', status: 'Aktif' }];
      api.mockRejectedValue(new Error('ditolak'));
      await expect(monitoringService.updateUserStatusApi('7', false)).rejects.toThrow('ditolak');
      expect(monitoringService.users[0].status).toBe('Aktif');
    });
  });

  describe('fetchEventsFromApi', () => {
    it('memetakan event lengkap dan event minimal', async () => {
      api.mockResolvedValue({
        data: [
          {
            id: 1, public_id: 'ev-1', title: 'Konser A', summary: 'Band A', start_at: '2026-12-01T12:00:00Z',
            venue: { name: 'GBK', city: { name: 'Jakarta' } }, category: { name: 'Rock' },
            organizer: { company_name: 'Promotor' }, banner: 'a.jpg', description: 'Seru',
            ticketTypes: [
              { id: 10, name: 'VIP', price: '500000', sold: 10, quota: 10, status: 'active' },
              { id: 11, name: 'Reguler', price: '200000', quota: 100, status: 'inactive' },
            ],
          },
          { id: 2, title: 'Konser B', start_at: '2026-12-02T12:00:00Z', venue: { name: 'Hall' }, thumbnail: 'b.jpg' },
          { id: 3, title: 'Konser C', start_at: '2026-12-03T12:00:00Z' },
        ],
      });
      await monitoringService.fetchEventsFromApi();
      const [a, b, c] = monitoringService.concerts;

      expect(api).toHaveBeenCalledWith('/api/v1/events?limit=100');
      expect(a).toMatchObject({
        id: '1', public_id: 'ev-1', artist: 'Band A', location: 'GBK, Jakarta', genre: 'Rock', sold: 10, quota: 110,
        priceFrom: 'Rp200.000', organizer: 'Promotor', image: 'a.jpg', description: 'Seru',
      });
      expect(a.categories).toEqual([
        expect.objectContaining({ id: '10', remaining: 0, status: 'Tersedia' }),
        expect.objectContaining({ id: '11', sold: 0, remaining: 100, status: 'Habis' }),
      ]);
      expect(b).toMatchObject({ public_id: '2', artist: 'Konser B', location: 'Hall, ', image: 'b.jpg', quota: 0, priceFrom: 'Rp0' });
      expect(c).toMatchObject({ location: 'Venue', genre: 'Musik', organizer: 'Organizer', image: '', description: '' });
    });

    it('menerima array langsung dan meneruskan error', async () => {
      api.mockResolvedValueOnce([]);
      await monitoringService.fetchEventsFromApi();
      expect(monitoringService.concerts).toEqual([]);

      api.mockRejectedValueOnce(new Error('offline'));
      await expect(monitoringService.fetchEventsFromApi()).rejects.toThrow('offline');
    });
  });

  describe('fetchTransactionLogsFromApi', () => {
    it('memetakan pesanan dan pembayaran dari log transaksi', async () => {
      api.mockResolvedValue({
        data: [
          {
            order_number: 'ORD-1', total: '150000', status: 'paid', created_at: '2026-11-01T00:00:00Z',
            user: { email: 'a@mail.com', userProfiles: [{ full_name: 'Ani' }] },
            payments: [{ public_id: 'pay-1', gross_amount: '150000', payment_method: 'qris', status: 'settlement', paid_at: '2026-11-01T01:00:00Z' }],
          },
          { order_number: 'ORD-2', total: 0, status: 'pending', created_at: '2026-11-02T00:00:00Z', user: { email: 'b@mail.com' }, payments: [{ public_id: 'pay-2', gross_amount: 0, status: 'pending' }] },
          { order_number: 'ORD-3', total: 0, status: 'expired', created_at: '2026-11-03T00:00:00Z' },
        ],
      });
      await monitoringService.fetchTransactionLogsFromApi({ status: 'paid' });

      expect(api).toHaveBeenCalledWith('/api/v1/admin/transaction-logs?limit=100&status=paid');
      expect(monitoringService.orders).toEqual([
        expect.objectContaining({ id: 'ORD-1', customer: 'Ani', concert: '-', total: 'Rp150.000', status: 'Lunas', method: 'qris' }),
        expect.objectContaining({ id: 'ORD-2', customer: 'b@mail.com', status: 'Tertunda', method: 'Online' }),
        expect.objectContaining({ id: 'ORD-3', customer: 'Pelanggan', status: 'Dibatalkan' }),
      ]);
      expect(monitoringService.payments).toEqual([
        expect.objectContaining({ id: 'pay-1', orderId: 'ORD-1', amount: 'Rp150.000', numericAmount: 150000, method: 'qris', status: 'Terverifikasi' }),
        expect.objectContaining({ id: 'pay-2', method: 'Transfer Bank', status: 'Perlu verifikasi' }),
      ]);
    });

    it('memakai nama event bila backend menyertakannya', async () => {
      api.mockResolvedValue([{ order_number: 'ORD-4', total: 1, status: 'paid', created_at: '2026-11-01T00:00:00Z', event: { title: 'Konser A' } }]);
      await monitoringService.fetchTransactionLogsFromApi();
      expect(api).toHaveBeenCalledWith('/api/v1/admin/transaction-logs?limit=100');
      expect(monitoringService.orders[0].concert).toBe('Konser A');
    });

    it('meneruskan error tanpa data contoh', async () => {
      api.mockRejectedValue(new Error('offline'));
      await expect(monitoringService.fetchTransactionLogsFromApi()).rejects.toThrow('offline');
      expect(monitoringService.orders).toEqual([]);
      expect(monitoringService.payments).toEqual([]);
    });
  });
});
