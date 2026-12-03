import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminApprovals from '../AdminApprovals';
import { ApiError } from '@/lib/api';
import { approveAdminEvent, fetchAdminEventDocuments, fetchAdminEvents, rejectAdminEvent } from '@/services/dashboardService';

jest.mock('@/services/dashboardService', () => ({
  fetchAdminEvents: jest.fn(),
  fetchAdminEventDocuments: jest.fn(),
  approveAdminEvent: jest.fn(),
  rejectAdminEvent: jest.fn(),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); };
});

const types = ['cooperation_agreement', 'venue_permit', 'crowd_permit', 'artist_confirmation', 'liability_statement'];
const docs = types.map((type) => ({ type, original_name: `${type}.pdf`, mime_type: 'application/pdf', size: 1, uploaded_at: '2026-11-28T00:00:00Z', url: `https://x/${type}` }));
const event = (extra = {}) => ({
  id: '5', public_id: 'ev-5', title: 'Jazz Senja', status: 'pending_review', start_at: '2026-12-20T12:00:00Z',
  updated_at: new Date().toISOString(), created_at: '2026-11-01T00:00:00Z', rejected_reason: null,
  category: { name: 'Jazz' }, venue: { name: 'Taman Budaya', city: { name: 'Bandung' } },
  organizer: { id: '2', company_name: 'Senja Live', status: 'verified' },
  _count: { documents: 5, ticketTypes: 2 },
  ...extra,
});
const list = (items) => ({ data: items, total: items.length, page: 1, limit: 10, totalPages: 1 });

beforeEach(() => {
  jest.mocked(fetchAdminEventDocuments).mockResolvedValue(docs as never);
});

test('menampilkan antrean, berkas, lalu menyetujui event', async () => {
  jest.mocked(fetchAdminEvents).mockResolvedValueOnce(list([event()]) as never).mockResolvedValueOnce(list([]) as never);
  jest.mocked(approveAdminEvent).mockResolvedValue({} as never);
  render(<AdminApprovals />);

  expect(await screen.findByRole('heading', { name: 'Jazz Senja' })).toBeInTheDocument();
  expect(fetchAdminEvents).toHaveBeenCalledWith('pending_review', 1);
  expect(await screen.findByRole('link', { name: /Buka Izin venue/ })).toHaveAttribute('href', 'https://x/venue_permit');
  expect(screen.getAllByText(/Sisa \d+ jam/).length).toBeGreaterThan(0);

  await userEvent.click(screen.getByRole('button', { name: 'Setujui' }));

  expect(approveAdminEvent).toHaveBeenCalledWith('5');
  expect(await screen.findByText('Jazz Senja disetujui dan tayang')).toBeInTheDocument();
  expect(await screen.findByText('Tidak ada pengajuan yang menunggu')).toBeInTheDocument();
});

test('mengunci persetujuan hanya bila organizer belum terverifikasi', async () => {
  jest.mocked(fetchAdminEvents).mockResolvedValue(list([
    event({ organizer: { id: '2', company_name: 'Senja Live', status: 'pending' } }),
    event({ id: '6', title: 'Rock Malam', updated_at: null, created_at: '2026-01-01T00:00:00Z', _count: { documents: 3, ticketTypes: 0 } }),
  ]) as never);
  jest.mocked(fetchAdminEventDocuments).mockResolvedValue(docs.slice(0, 3) as never);
  render(<AdminApprovals />);

  expect(await screen.findByText('Organizer belum terverifikasi, jadi event belum bisa disetujui')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Setujui' })).toBeDisabled();

  await userEvent.click(screen.getByRole('button', { name: /Rock Malam/ }));
  // Berkas opsional: event dengan 3 berkas tetap bisa disetujui.
  expect(await screen.findByRole('button', { name: 'Setujui' })).toBeEnabled();
  expect(screen.getAllByText('Lewat batas review').length).toBeGreaterThan(0);
  expect(await screen.findAllByText('Belum ada')).toHaveLength(2);
});

test('menolak event dengan alasan dan menampilkan error validasi backend', async () => {
  jest.mocked(fetchAdminEvents).mockResolvedValueOnce(list([event()]) as never).mockResolvedValueOnce(list([]) as never);
  jest.mocked(rejectAdminEvent)
    .mockRejectedValueOnce(new ApiError('Validasi gagal', { errors: [{ field: 'reason', message: 'Alasan minimal 10 karakter' }] }))
    .mockResolvedValueOnce({} as never);
  render(<AdminApprovals />);

  await userEvent.click(await screen.findByRole('button', { name: 'Tolak' }));
  const dialog = screen.getByRole('dialog', { name: 'Tolak event' });
  await userEvent.type(within(dialog).getByLabelText('Alasan penolakan'), 'kurang');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Tolak event' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Alasan minimal 10 karakter');

  await userEvent.type(within(dialog).getByLabelText('Alasan penolakan'), ', izin keramaian kedaluwarsa');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Tolak event' }));

  expect(rejectAdminEvent).toHaveBeenLastCalledWith('5', 'kurang, izin keramaian kedaluwarsa');
  expect(await screen.findByText('Jazz Senja ditolak dan dikembalikan ke organizer')).toBeInTheDocument();
});

test('menampilkan alasan di tab Ditolak dan error aksi', async () => {
  jest.mocked(fetchAdminEvents)
    .mockResolvedValueOnce(list([event()]) as never)
    .mockResolvedValueOnce(list([event({ status: 'rejected', rejected_reason: 'SPTJM tidak bertanda tangan' })]) as never);
  jest.mocked(approveAdminEvent).mockRejectedValue(new Error('Berkas verifikasi event belum lengkap'));
  render(<AdminApprovals />);

  await userEvent.click(await screen.findByRole('button', { name: 'Setujui' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Berkas verifikasi event belum lengkap');

  await userEvent.click(screen.getByRole('button', { name: 'Ditolak' }));
  expect(await screen.findByText('Alasan penolakan: SPTJM tidak bertanda tangan')).toBeInTheDocument();
  expect(fetchAdminEvents).toHaveBeenLastCalledWith('rejected', 1);
  expect(screen.queryByRole('button', { name: 'Setujui' })).not.toBeInTheDocument();
});

test('menampilkan gagal muat dan halaman berikutnya', async () => {
  jest.mocked(fetchAdminEvents)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ ...list([event()]), total: 11, totalPages: 2 } as never)
    .mockResolvedValueOnce({ ...list([event({ id: '9', title: 'Pop Pagi' })]), total: 11, page: 2, totalPages: 2 } as never);
  render(<AdminApprovals />);

  expect(await screen.findByText('Daftar event gagal dimuat')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Segarkan' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Berikutnya' }));

  await waitFor(() => expect(fetchAdminEvents).toHaveBeenLastCalledWith('pending_review', 2));
  expect(await screen.findByRole('heading', { name: 'Pop Pagi' })).toBeInTheDocument();
});
