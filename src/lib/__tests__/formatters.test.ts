import {
  slugify,
  formatCurrency,
  formatDate,
  formatDateShort,
  formatDateTime,
  formatDateTimeInput,
  formatTimeAgo,
  isExpired,
  getTicketQuotaStatus,
} from '@/lib/formatters';

describe('formatters', () => {
  describe('formatCurrency', () => {
    it('formats a number as Indonesian Rupiah', () => {
      expect(formatCurrency(350000)).toBe('Rp350.000');
    });

    it('handles string numbers', () => {
      expect(formatCurrency('500000')).toBe('Rp500.000');
    });

    it('formats zero', () => {
      expect(formatCurrency(0)).toBe('Rp0');
    });

    it('formats decimals', () => {
      expect(formatCurrency(1000.5)).toBe('Rp1.000,5');
    });
  });

  describe('formatDate', () => {
    it('formats an ISO date to Indonesian long format', () => {
      expect(formatDate('2026-05-15T00:00:00Z')).toContain('Mei 2026');
    });

    it('formats with local month names', () => {
      expect(formatDate('2026-01-10T00:00:00Z')).toContain('Januari');
    });
  });

  describe('formatDateShort', () => {
    it('formats a date to short Indonesian format', () => {
      expect(formatDateShort('2026-05-15T00:00:00Z')).toContain('Mei');
    });
  });

  describe('formatDateTime', () => {
    it('formats date and time with hour', () => {
      expect(formatDateTime('2026-05-15T14:00:00Z')).toMatch(/Mei 2026, \d{2}:\d{2}/);
    });
  });

  describe('formatDateTimeInput', () => {
    it('uses the same local time as a datetime-local input', () => {
      const localDate = new Date(2026, 10, 25, 19, 30);
      expect(formatDateTimeInput(localDate.toISOString())).toBe('2026-11-25T19:30');
    });

    it('leaves optional dates empty', () => {
      expect(formatDateTimeInput(null)).toBe('');
    });
  });

  describe('formatTimeAgo', () => {
    it('returns a relative time string', () => {
      const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      expect(formatTimeAgo(past)).toContain('lalu');
    });
  });

  describe('isExpired', () => {
    it('returns true for past dates', () => {
      expect(isExpired('2020-01-01T00:00:00Z')).toBe(true);
    });

    it('returns false for future dates', () => {
      expect(isExpired('2099-01-01T00:00:00Z')).toBe(false);
    });
  });

  describe('getTicketQuotaStatus', () => {
    it('computes remaining and percentage', () => {
      expect(getTicketQuotaStatus(75, 200)).toEqual({ remaining: 125, percentage: 38, isSoldOut: false });
    });

    it('marks sold out when remaining is zero', () => {
      expect(getTicketQuotaStatus(200, 200)).toEqual({ remaining: 0, percentage: 100, isSoldOut: true });
    });

    it('rounds percentage', () => {
      const result = getTicketQuotaStatus(1, 3);
      expect(result.percentage).toBe(33);
    });
  });
});

describe('slugify', () => {
  it('membuat slug URL dari teks bebas', () => {
    expect(slugify('  Nusantara Live Entertainment!  ')).toBe('nusantara-live-entertainment');
    expect(slugify('Café Déjà Vu & Co.')).toBe('cafe-deja-vu-co');
    expect(slugify('!!!')).toBe('');
    expect(slugify(`${'a'.repeat(79)} b`)).toBe('a'.repeat(79));
  });
});
