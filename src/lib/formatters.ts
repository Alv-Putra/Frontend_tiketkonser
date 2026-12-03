import { format, formatDistanceToNow, isPast } from 'date-fns';
import { id } from 'date-fns/locale';

export function formatCurrency(amount) {
  return `Rp${Number(amount).toLocaleString('id-ID')}`;
}

export function formatDate(dateString) {
  return format(new Date(dateString), 'd MMMM yyyy', { locale: id });
}

export function formatDateShort(dateString) {
  return format(new Date(dateString), 'd MMM yyyy', { locale: id });
}

export function formatDateTime(dateString) {
  return format(new Date(dateString), 'd MMMM yyyy, HH:mm', { locale: id });
}

export function formatDateTimeInput(dateString?: string | null) {
  return dateString ? format(new Date(dateString), "yyyy-MM-dd'T'HH:mm") : '';
}

export function formatTimeAgo(dateString) {
  return formatDistanceToNow(new Date(dateString), { addSuffix: true, locale: id });
}

export function isExpired(dateString) {
  return isPast(new Date(dateString));
}

export function getTicketQuotaStatus(sold, quota) {
  const remaining = quota - sold;
  const percentage = Math.round((sold / quota) * 100);
  return { remaining, percentage, isSoldOut: remaining <= 0 };
}

/** Teks bebas menjadi slug URL: huruf kecil, angka, dan tanda hubung. */
export function slugify(text: string) {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}
