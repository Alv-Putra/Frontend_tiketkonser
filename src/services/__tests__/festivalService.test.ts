import festivalService, { festivalService as named, transformBackendEventToFestival } from '@/services/festivalService';
import { apiFetch } from '@/lib/api';

jest.mock('@/lib/api', () => ({ apiFetch: jest.fn() }));

describe('festivalService', () => {
  beforeEach(() => jest.mocked(apiFetch).mockReset());

  it('mengambil detail dari backend dan mengubah bentuknya', async () => {
    expect(named).toBe(festivalService);
    jest.mocked(apiFetch).mockResolvedValueOnce({ id: 12, title: 'Gig Senja', status: 'published', start_at: '2026-12-20T12:00:00Z' });
    await expect(festivalService.getFestivalById('12')).resolves.toMatchObject({ id: '12', title: 'Gig Senja' });
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/events/12');
  });

  it('mengembalikan null untuk id tidak valid, data kosong, atau backend gagal', async () => {
    await expect(festivalService.getFestivalById('f1')).resolves.toBeNull();
    expect(apiFetch).not.toHaveBeenCalled();
    jest.mocked(apiFetch).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('offline'));
    await expect(festivalService.getFestivalById('1')).resolves.toBeNull();
    await expect(festivalService.getFestivalById('2')).resolves.toBeNull();
  });

  describe('transformBackendEventToFestival and backend API integration', () => {
    it('handles null or undefined input', () => {
      expect(transformBackendEventToFestival(null)).toBeNull();
      expect(transformBackendEventToFestival(undefined)).toBeNull();
    });

    it('transforms full backend event with tickets', () => {
      const beEvent = {
        id: 101,
        public_id: 'pub-101',
        title: 'Konser Hebat',
        slug: 'konser-hebat',
        summary: 'Ringkasan konser',
        description: 'Deskripsi lengkap',
        banner: 'https://example.com/banner.jpg',
        thumbnail: 'https://example.com/thumb.jpg',
        poster: 'https://example.com/poster.jpg',
        start_at: '2026-06-01T10:00:00Z',
        end_at: '2026-06-01T23:00:00Z',
        is_featured: true,
        status: 'published',
        organizer_id: 12,
        category: { name: 'Rock' },
        venue: {
          name: 'Stadion Utama',
          city: { name: 'Bandung', province: { name: 'Jawa Barat' } },
        },
        ticketTypes: [
          { id: 1, name: 'VIP', price: 500000, quota: 100, sold: 20, status: 'active' },
          { id: 2, name: 'Regular', price: 250000, quota: 200, sold: 50, status: 'active' },
        ],
      };
      const result = transformBackendEventToFestival(beEvent);
      expect(result.id).toBe('101');
      expect(result.title).toBe('Konser Hebat');
      expect(result.priceStart).toBe(250000);
      expect(result.ticketStatus).toBe('available');
      expect(result.genre).toBe('Rock');
      expect(result.venue).toBe('Stadion Utama');
      expect(result.city).toBe('Bandung');
      expect(result.province).toBe('Jawa Barat');
    });

    it('transforms event with sold out tickets and fallback venue', () => {
      const beEvent = {
        id: 102,
        title: 'Konser Habis',
        start_at: '2026-06-01T10:00:00Z',
        end_at: '2026-06-01T23:00:00Z',
        status: 'draft',
        ticketTypes: [
          { id: 1, name: 'VIP', price: 500000, quota: 10, sold: 10, status: 'sold_out' },
        ],
      };
      const result = transformBackendEventToFestival(beEvent);
      expect(result.ticketStatus).toBe('sold_out');
      expect(result.priceStart).toBe(500000);
      expect(result.venue).toBe('Venue');
      expect(result.city).toBe('Jakarta');
      expect(result.province).toBe('');
    });

    it('transforms event without tickets', () => {
      const beEvent = {
        id: 103,
        title: 'Tanpa Tiket',
        start_at: '2026-06-01T10:00:00Z',
        end_at: '2026-06-01T23:00:00Z',
        ticketTypes: [],
      };
      const result = transformBackendEventToFestival(beEvent);
      expect(result.priceStart).toBe(0);
      expect(result.ticketStatus).toBe('sold_out');
    });

    it('transforms event with public_id and tickets without explicit price or quota', () => {
      const beEvent = {
        public_id: 'pub-only-1',
        title: 'Pub Only Event',
        start_at: '2026-06-01T10:00:00Z',
        end_at: '2026-06-01T23:00:00Z',
        ticketTypes: [{ public_id: 't-pub' }],
      };
      const result = transformBackendEventToFestival(beEvent);
      expect(result.id).toBe('pub-only-1');
      expect(result.ticketTypes[0].id).toBe('t-pub');
      expect(result.ticketTypes[0].price).toBe(0);
      expect(result.ticketTypes[0].quota).toBe(0);
    });
  });
});
