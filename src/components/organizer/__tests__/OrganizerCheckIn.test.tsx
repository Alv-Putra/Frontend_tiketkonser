import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { checkInTicket, fetchOrganizerDashboardEvents } from '@/services/dashboardService';
import OrganizerCheckIn from '../OrganizerCheckIn';

jest.mock('@/services/dashboardService', () => ({
  checkInTicket: jest.fn(),
  fetchOrganizerDashboardEvents: jest.fn(),
}));

const event = { id: '9', title: 'Gig Senja', start_at: '2026-12-01T12:00:00Z', status: 'published', venue: { name: 'Gedung Seni' } };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(fetchOrganizerDashboardEvents).mockResolvedValue({ data: [event], totalPages: 1 } as never);
});

test('memverifikasi token manual lalu mencatatnya di aktivitas check-in', async () => {
  jest.mocked(checkInTicket).mockResolvedValue({ ticket_code: 'TIX-1', ticket_type: 'Reguler', checked_in_at: '2026-12-01T12:00:00Z' } as never);
  render(<OrganizerCheckIn />);

  const input = await screen.findByLabelText('Token QR manual');
  await userEvent.type(input, 'TIX-1');
  await userEvent.click(screen.getByRole('button', { name: /Verifikasi masuk/ }));

  expect(await screen.findByText('Tiket TIX-1 terverifikasi.')).toBeInTheDocument();
  expect(checkInTicket).toHaveBeenCalledWith('9', 'TIX-1');
  expect(screen.getByText('Sudah masuk')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Nyalakan kamera/ })).toBeInTheDocument();
});

test('menampilkan kegagalan verifikasi tanpa menghapus token', async () => {
  jest.mocked(checkInTicket).mockRejectedValue(new Error('Tiket sudah digunakan'));
  render(<OrganizerCheckIn />);

  const input = await screen.findByLabelText('Token QR manual');
  await userEvent.type(input, 'TIX-9');
  await userEvent.click(screen.getByRole('button', { name: /Verifikasi masuk/ }));

  expect(await screen.findByText('Tiket sudah digunakan')).toBeInTheDocument();
  expect(input).toHaveValue('TIX-9');
  expect(screen.getByText('Belum ada tiket terverifikasi.')).toBeInTheDocument();
});
