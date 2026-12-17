import type { Artist, Concert, MonitoringOrder, MonitoringUser, Payment } from '@/types';
import { apiFetch } from '@/lib/api';

/**
 * Data halaman admin, hanya dari backend. Error diteruskan ke pemanggil;
 * tidak ada data contoh sebagai cadangan.
 */

const shortDate = (value: string) => new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const rupiah = (value: unknown) => `Rp${Number(value).toLocaleString('id-ID')}`;
const listFrom = (res: any) => (Array.isArray(res) ? res : (res?.data ?? []));
const customerOf = (order: any) => (order.user ? (order.user.userProfiles?.[0]?.full_name || order.user.email) : 'Pelanggan');

class MonitoringService {
  concerts: Concert[] = [];
  // Backend belum punya endpoint artis.
  artists: Artist[] = [];
  orders: MonitoringOrder[] = [];
  payments: Payment[] = [];
  users: MonitoringUser[] = [];

  async fetchUsersFromApi(filters: Record<string, any> = {}) {
    // limit 100 = batas maksimum backend; tanpa ini backend hanya mengirim 10 baris.
    const query = new URLSearchParams({ limit: '100' });
    if (filters.search) query.set('search', filters.search);
    if (filters.role && filters.role !== 'Semua') {
      const role = filters.role.toLowerCase();
      query.set('role', role === 'customer' ? 'buyer' : role);
    }
    const res = await apiFetch(`/api/v1/admin/users?${query}`);
    this.users = listFrom(res).map((u) => {
      const roleName = u.role?.name || 'buyer';
      return {
        id: String(u.id),
        public_id: u.public_id || String(u.id),
        name: u.userProfiles?.[0]?.full_name || u.email.split('@')[0],
        email: u.email,
        role: roleName === 'buyer' ? 'Customer' : roleName.charAt(0).toUpperCase() + roleName.slice(1),
        status: u.is_active ? 'Aktif' : 'Nonaktif',
        registered: shortDate(u.created_at),
      };
    });
  }

  async updateUserStatusApi(userId, isActive) {
    await apiFetch(`/api/v1/admin/users/${userId}/status`, { method: 'PATCH', body: { is_active: isActive } });
    const user = this.users.find((u) => u.id === String(userId) || u.public_id === String(userId));
    if (user) user.status = isActive ? 'Aktif' : 'Nonaktif';
  }

  async fetchEventsFromApi() {
    const res = await apiFetch('/api/v1/events?limit=100');
    this.concerts = listFrom(res).map((e: any) => {
      const tickets = e.ticketTypes || [];
      const sold = tickets.reduce((acc: number, t: any) => acc + Number(t.sold || 0), 0);
      const quota = tickets.reduce((acc: number, t: any) => acc + Number(t.quota), 0);
      const minPrice = tickets.length > 0 ? Math.min(...tickets.map((t: any) => Number(t.price))) : 0;
      return {
        id: String(e.id),
        public_id: e.public_id || String(e.id),
        name: e.title,
        artist: e.summary || e.title,
        schedule: shortDate(e.start_at),
        location: e.venue?.name ? `${e.venue.name}, ${e.venue.city?.name || ''}` : 'Venue',
        genre: e.category?.name || 'Musik',
        sold,
        quota,
        priceFrom: rupiah(minPrice),
        salesOpen: true,
        organizer: e.organizer?.company_name || 'Organizer',
        image: e.banner || e.thumbnail || '',
        description: e.description || '',
        categories: tickets.map((t: any) => ({
          id: String(t.id),
          name: t.name,
          price: Number(t.price),
          sold: Number(t.sold || 0),
          quota: Number(t.quota),
          remaining: Math.max(0, Number(t.quota) - Number(t.sold || 0)),
          status: t.status === 'active' ? 'Tersedia' : 'Habis',
        })),
      };
    });
  }

  async fetchTransactionLogsFromApi(filters: Record<string, any> = {}) {
    const query = new URLSearchParams({ limit: '100' });
    if (filters.status) query.set('status', filters.status);
    const res = await apiFetch(`/api/v1/admin/transaction-logs?${query}`);
    const logs = listFrom(res);
    this.orders = logs.map((o) => ({
      id: String(o.order_number),
      customer: customerOf(o),
      concert: o.event?.title || '-',
      total: rupiah(o.total),
      amount: Number(o.total),
      status: o.status === 'paid' ? 'Lunas' : (o.status === 'pending' ? 'Tertunda' : 'Dibatalkan'),
      date: shortDate(o.created_at),
      method: o.payments?.[0]?.payment_method || 'Online',
    }));
    this.payments = logs.flatMap((o) => (o.payments || []).map((p) => ({
      id: String(p.public_id),
      orderId: String(o.order_number),
      customer: customerOf(o),
      amount: rupiah(p.gross_amount),
      numericAmount: Number(p.gross_amount),
      method: p.payment_method || 'Transfer Bank',
      date: shortDate(p.paid_at || o.created_at),
      status: p.status === 'settlement' ? 'Terverifikasi' : 'Perlu verifikasi',
    })));
  }
}

export const monitoringService = new MonitoringService();
export default monitoringService;
