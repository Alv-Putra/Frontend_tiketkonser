import { ApiError, apiFetch } from '@/lib/api';
import type {
  AdminActivityLogList,
  AdminAuditAction,
  AdminAuditLogList,
  AdminBanner,
  AdminBannerInput,
  AdminBannerList,
  AdminBroadcastInput,
  AdminBroadcastResult,
  AdminOrganizer,
  AdminOrganizerList,
  AdminOrganizerStatus,
  AdminProfile,
  AdminProfileUpdateInput,
  AdminVoucher,
  AdminVoucherInput,
  AdminVoucherList,
  OrganizerDocument,
  OrganizerTeam,
  TeamMemberInput,
  TeamRole,
  OrganizerVoucher,
  VoucherCreateInput,
  AdminDashboardData,
  AdminEvent,
  AdminEventList,
  AdminEventStatus,
  CityOption,
  DashboardChartData,
  DashboardChartInterval,
  EventDocument,
  EventCategoryOption,
  EventDocumentType,
  EventImageKind,
  OrganizerChartData,
  OrganizerDashboardEvents,
  OrganizerDashboardSales,
  OrganizerFinance,
  OrganizerProfile,
  OrganizerEventDetail,
  OrganizerTicket,
  SeatMap,
  SeatMapPayload,
  TicketCheckIn,
  WorkspaceNotification,
  WorkspaceNotificationList,
  WorkspaceNotificationPage,
} from '@/types/dashboard';

export function fetchAdminDashboard(): Promise<AdminDashboardData> {
  return apiFetch('/api/v1/admin/dashboard');
}

export function fetchAdminEvents(status: AdminEventStatus, page = 1): Promise<AdminEventList> {
  return apiFetch(`/api/v1/admin/events?status=${status}&page=${page}&limit=10`);
}

export function fetchAdminEventDocuments(eventId: string): Promise<EventDocument[]> {
  return apiFetch(`/api/v1/admin/event/${encodeURIComponent(eventId)}/documents`);
}

export function approveAdminEvent(eventId: string): Promise<AdminEvent> {
  return apiFetch(`/api/v1/admin/event/${encodeURIComponent(eventId)}/approve`, { method: 'PUT' });
}

export function rejectAdminEvent(eventId: string, reason: string): Promise<AdminEvent> {
  return apiFetch(`/api/v1/admin/event/${encodeURIComponent(eventId)}/reject`, { method: 'PUT', body: { reason } });
}

export function fetchOrganizerDashboardEvents(page: number): Promise<OrganizerDashboardEvents> {
  return apiFetch(`/api/v1/organizer/event?page=${page}`);
}

export function fetchOrganizerDashboardSales(eventId: string): Promise<OrganizerDashboardSales> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}/sales`);
}

export function fetchWorkspaceNotifications(): Promise<WorkspaceNotificationList> {
  return apiFetch('/api/v1/notifications?limit=5');
}

export function fetchNotifications(page: number): Promise<WorkspaceNotificationPage> {
  return apiFetch(`/api/v1/notifications?page=${page}&limit=10`);
}

export function markNotificationRead(id: string): Promise<WorkspaceNotification> {
  return apiFetch(`/api/v1/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
}

export function fetchOrganizerSeatMap(eventId: string): Promise<SeatMap> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}/seat-map`);
}

/** Denah organizer, atau null bila belum dibuat (404). */
export function findOrganizerSeatMap(eventId: string): Promise<SeatMap | null> {
  return fetchOrganizerSeatMap(eventId).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
}

export function saveOrganizerSeatMap(eventId: string, map: SeatMapPayload): Promise<SeatMap> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}/seat-map`, { method: 'PUT', body: map });
}

/** Denah publik event; viewport opsional agar server hanya mengirim kursi yang terlihat. */
export function fetchPublicSeatMap(eventId: string, viewport?: { x: number; y: number; width: number; height: number }): Promise<SeatMap> {
  const query = viewport ? `?${new URLSearchParams(Object.entries(viewport).map(([key, value]) => [key, String(Math.round(value))]))}` : '';
  return apiFetch(`/api/v1/events/${encodeURIComponent(eventId)}/seat-map${query}`, { auth: false });
}

export function checkInTicket(eventId: string, qrToken: string): Promise<TicketCheckIn> {
  return apiFetch('/api/v1/check-in', {
    method: 'POST',
    body: { event_id: eventId, qr_token: qrToken },
  });
}

export interface DashboardChartQuery {
  interval?: DashboardChartInterval;
  start_date?: string;
  end_date?: string;
}

type OrganizerChartQuery = DashboardChartQuery & { event_id?: string };

function fetchDashboardCharts(role: 'admin' | 'organizer', params?: OrganizerChartQuery) {
  const q = new URLSearchParams();
  if (params?.event_id) q.set('event_id', params.event_id);
  if (params?.interval) q.set('interval', params.interval);
  if (params?.start_date) q.set('start_date', params.start_date);
  if (params?.end_date) q.set('end_date', params.end_date);
  const qs = q.toString();
  return apiFetch(`/api/v1/${role}/dashboard/charts${qs ? `?${qs}` : ''}`);
}

export function fetchAdminCharts(params?: DashboardChartQuery): Promise<DashboardChartData> {
  return fetchDashboardCharts('admin', params);
}

export function fetchOrganizerFinance(range: { start_date?: string; end_date?: string } = {}): Promise<OrganizerFinance> {
  const query = new URLSearchParams(Object.entries(range).filter(([, value]) => value) as [string, string][]);
  return apiFetch(`/api/v1/organizer/finance${query.size ? `?${query}` : ''}`);
}

export function fetchOrganizerVouchers(): Promise<OrganizerVoucher[]> {
  return apiFetch('/api/v1/organizer/vouchers');
}

export function createOrganizerVoucher(data: VoucherCreateInput): Promise<OrganizerVoucher> {
  return apiFetch('/api/v1/organizer/vouchers', { method: 'POST', body: data });
}

export function setOrganizerVoucherActive(id: string, isActive: boolean): Promise<OrganizerVoucher> {
  return apiFetch(`/api/v1/organizer/vouchers/${encodeURIComponent(id)}`, { method: 'PATCH', body: { is_active: isActive } });
}

export function deleteOrganizerVoucher(id: string): Promise<void> {
  return apiFetch(`/api/v1/organizer/vouchers/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function fetchOrganizerTeam(): Promise<OrganizerTeam> {
  return apiFetch('/api/v1/organizer/team');
}

export function addOrganizerMember(data: TeamMemberInput): Promise<{ email: string; temporary_password: string }> {
  return apiFetch('/api/v1/organizer/team', { method: 'POST', body: data });
}

export function setOrganizerMemberRole(id: string, role: TeamRole): Promise<unknown> {
  return apiFetch(`/api/v1/organizer/team/${encodeURIComponent(id)}`, { method: 'PATCH', body: { role } });
}

export function resetOrganizerMemberPassword(id: string): Promise<{ temporary_password: string }> {
  return apiFetch(`/api/v1/organizer/team/${encodeURIComponent(id)}/reset-password`, { method: 'POST' });
}

export function removeOrganizerMember(id: string): Promise<void> {
  return apiFetch(`/api/v1/organizer/team/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function fetchOrganizerCharts(params?: OrganizerChartQuery): Promise<OrganizerChartData> {
  return fetchDashboardCharts('organizer', params);
}

export function fetchOrganizerEventDetail(eventId: string): Promise<OrganizerEventDetail> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}`);
}

export interface EventVenueInput {
  name: string;
  address?: string;
  city_id: string;
}

export interface EventCreateInput {
  category_id: string;
  venue: EventVenueInput;
  title: string;
  slug?: string;
  summary?: string;
  description?: string;
  banner?: string;
  thumbnail?: string;
  poster?: string;
  minimum_age?: number;
  dress_code?: string;
  gate_open_at?: string;
  start_at: string;
  end_at: string;
  sales_start_at?: string;
  sales_end_at?: string;
}

export function createOrganizerEvent(data: EventCreateInput): Promise<OrganizerEventDetail> {
  return apiFetch('/api/v1/organizer/event', { method: 'POST', body: data });
}

export function updateOrganizerEvent(
  eventId: string,
  data: Partial<EventCreateInput>,
): Promise<OrganizerEventDetail> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}`, {
    method: 'PATCH',
    body: data,
  });
}

export function deleteOrganizerEvent(eventId: string): Promise<void> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}`, { method: 'DELETE' });
}

export function submitOrganizerEvent(eventId: string): Promise<OrganizerEventDetail> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}/submit`, {
    method: 'POST',
  });
}

export function fetchOrganizerTickets(eventId: string): Promise<OrganizerTicket[]> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}/tickets`);
}

export interface TicketCreateInput {
  event_id: string;
  name: string;
  description?: string;
  price: number;
  quota: number;
  max_purchase?: number;
  wave?: number;
  sale_start_at?: string;
  sale_end_at?: string;
  status?: 'active' | 'sold_out' | 'inactive';
  color?: string;
}

export function createOrganizerTicket(data: TicketCreateInput): Promise<OrganizerTicket> {
  return apiFetch('/api/v1/organizer/tickets', { method: 'POST', body: data });
}

export function updateOrganizerTicket(
  ticketId: string,
  data: Partial<Omit<TicketCreateInput, 'event_id'>>,
): Promise<OrganizerTicket> {
  return apiFetch(`/api/v1/organizer/tickets/${encodeURIComponent(ticketId)}`, {
    method: 'PATCH',
    body: data,
  });
}

export function deleteOrganizerTicket(ticketId: string): Promise<void> {
  return apiFetch(`/api/v1/organizer/tickets/${encodeURIComponent(ticketId)}`, {
    method: 'DELETE',
  });
}

export function fetchOrganizerEventDocuments(eventId: string): Promise<EventDocument[]> {
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}/documents`);
}

export function uploadOrganizerEventDocument(eventId: string, type: EventDocumentType | 'seat_map', file: File): Promise<EventDocument> {
  const body = new FormData();
  body.append('file', file);
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}/documents/${type}`, { method: 'PUT', body });
}

export function uploadOrganizerEventImage(eventId: string, kind: EventImageKind, file: File): Promise<Partial<Record<EventImageKind, string>>> {
  const body = new FormData();
  body.append('file', file);
  return apiFetch(`/api/v1/organizer/event/${encodeURIComponent(eventId)}/images/${kind}`, { method: 'PUT', body });
}

export function fetchOrganizerCategories(): Promise<EventCategoryOption[]> {
  return apiFetch('/api/v1/organizer/categories');
}

export function fetchOrganizerCities(): Promise<CityOption[]> {
  return apiFetch('/api/v1/organizer/cities');
}

export function fetchOrganizerProfile(): Promise<OrganizerProfile> {
  return apiFetch('/api/v1/organizer/profile');
}

function withQuery(path: string, params?: Record<string, string | number | boolean | undefined>): string {
  if (!params) return path;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const qs = query.toString();
  return qs ? `${path}?${qs}` : path;
}

export function fetchAdminOrganizers(params?: {
  status?: AdminOrganizerStatus;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<AdminOrganizerList> {
  return apiFetch(withQuery('/api/v1/admin/organizers', params));
}

export function fetchAdminOrganizerDocuments(organizerId: string): Promise<OrganizerDocument[]> {
  return apiFetch(`/api/v1/admin/organizers/${encodeURIComponent(organizerId)}/documents`);
}

export function updateAdminOrganizerStatus(organizerId: string, status: AdminOrganizerStatus): Promise<AdminOrganizer> {
  return apiFetch(`/api/v1/admin/organizers/${encodeURIComponent(organizerId)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export function fetchAdminBanners(params?: {
  search?: string;
  page?: number;
  limit?: number;
}): Promise<AdminBannerList> {
  return apiFetch(withQuery('/api/v1/admin/banners', params));
}

export function createAdminBanner(data: AdminBannerInput): Promise<AdminBanner> {
  return apiFetch('/api/v1/admin/banners', { method: 'POST', body: data });
}

export function updateAdminBanner(id: string, data: Partial<AdminBannerInput>): Promise<AdminBanner> {
  return apiFetch(`/api/v1/admin/banners/${encodeURIComponent(id)}`, { method: 'PATCH', body: data });
}

export function deleteAdminBanner(id: string): Promise<void> {
  return apiFetch(`/api/v1/admin/banners/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function fetchAdminVouchers(params?: {
  search?: string;
  is_active?: boolean;
  page?: number;
  limit?: number;
}): Promise<AdminVoucherList> {
  return apiFetch(withQuery('/api/v1/admin/vouchers', params));
}

export function createAdminVoucher(data: AdminVoucherInput): Promise<AdminVoucher> {
  return apiFetch('/api/v1/admin/vouchers', { method: 'POST', body: data });
}

export function setAdminVoucherActive(id: string, isActive: boolean): Promise<AdminVoucher> {
  return apiFetch(`/api/v1/admin/vouchers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { is_active: isActive },
  });
}

export function deleteAdminVoucher(id: string): Promise<void> {
  return apiFetch(`/api/v1/admin/vouchers/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function fetchAdminAuditLogs(params?: {
  action?: AdminAuditAction;
  table_name?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  limit?: number;
}): Promise<AdminAuditLogList> {
  return apiFetch(withQuery('/api/v1/admin/audit-logs', params));
}

export function fetchAdminActivityLogs(params?: {
  page?: number;
  limit?: number;
}): Promise<AdminActivityLogList> {
  return apiFetch(withQuery('/api/v1/admin/activity-logs', params));
}

export function broadcastAdminNotification(data: AdminBroadcastInput): Promise<AdminBroadcastResult> {
  return apiFetch('/api/v1/notifications/broadcast', { method: 'POST', body: data });
}

export function fetchAuthProfile(): Promise<AdminProfile> {
  return apiFetch('/api/v1/auth/me');
}

export function updateAuthProfile(data: AdminProfileUpdateInput): Promise<AdminProfile> {
  return apiFetch('/api/v1/auth/me', { method: 'PATCH', body: data });
}

export function requestAuthPasswordReset(email: string): Promise<unknown> {
  return apiFetch('/api/v1/auth/reset-password/request', { method: 'POST', auth: false, body: { email } });
}
