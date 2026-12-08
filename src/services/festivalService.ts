import { FESTIVAL_STATUS } from '@/lib/constants';
import { apiFetch } from '@/lib/api';

export function transformBackendEventToFestival(event) {
  if (!event) return null;
  const rawTickets = event.ticketTypes || [];
  const ticketTypes = rawTickets.map((t) => ({
    id: String(t.id != null ? t.id : t.public_id),
    name: t.name,
    price: t.price != null ? Number(t.price) : 0,
    quota: t.quota != null ? Number(t.quota) : 0,
    sold: t.sold != null ? Number(t.sold) : 0,
    status: t.status,
  }));
  const activeTickets = ticketTypes.filter((t) => t.sold < t.quota);
  const priceStart = activeTickets.length > 0
    ? Math.min(...activeTickets.map((t) => t.price))
    : (ticketTypes.length > 0 ? Math.min(...ticketTypes.map((t) => t.price)) : 0);

  const venue = event.venue;
  const city = venue?.city;
  const province = city?.province;

  return {
    id: String(event.id != null ? event.id : event.public_id),
    public_id: event.public_id,
    title: event.title,
    slug: event.slug,
    artist: event.summary || event.title,
    lineup: [event.title],
    genre: event.category?.name || 'Festival',
    date: event.start_at,
    endDate: event.end_at,
    venue: venue ? venue.name : 'Venue',
    city: city ? city.name : 'Jakarta',
    province: province ? province.name : '',
    priceStart,
    image: event.banner || event.thumbnail || event.poster || 'https://dynamicmedia.livenationinternational.com/e/m/k/4f5826ee-8f2d-4d6c-b64f-3c642549e385.png',
    status: event.status === 'published' ? FESTIVAL_STATUS.PUBLISHED : event.status,
    ticketStatus: activeTickets.length > 0 ? 'available' : 'sold_out',
    featured: Boolean(event.is_featured),
    organizerId: event.organizer_id ? String(event.organizer_id) : undefined,
    description: event.description || event.summary || '',
    ticketTypes,
    seatMapImage: event.seat_map_image || undefined,
    views: 0,
  };
}

/** Detail konser publik dari backend; null bila id tidak valid, tidak ada, atau backend gagal. */
async function getFestivalById(id: string) {
  if (!/^\d+$/.test(String(id))) return null;
  try {
    return transformBackendEventToFestival(await apiFetch(`/api/v1/events/${id}`));
  } catch {
    return null;
  }
}

export const festivalService = { getFestivalById };
export default festivalService;
