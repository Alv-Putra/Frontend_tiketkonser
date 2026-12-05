import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrganizerPromotions from '../OrganizerPromotions';
import { createOrganizerVoucher, fetchOrganizerDashboardEvents, fetchOrganizerTickets, fetchOrganizerVouchers, setOrganizerVoucherActive } from '@/services/dashboardService';

jest.mock('@/services/dashboardService', () => ({
  fetchOrganizerVouchers: jest.fn(),
  fetchOrganizerDashboardEvents: jest.fn(),
  createOrganizerVoucher: jest.fn(),
  fetchOrganizerTickets: jest.fn(),
  setOrganizerVoucherActive: jest.fn(),
  deleteOrganizerVoucher: jest.fn(),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); };
});

const voucher = { id: '5', code: 'EARLY', discount_type: 'percentage', discount_value: '10.00', max_discount: '50000.00', quota: 100, start_at: null, end_at: null, is_active: true, used: 3, event: { id: '9', title: 'Gig Senja' }, ticketType: { id: '7', name: 'VIP' } };

test('menampilkan kupon, menonaktifkan, dan membuat voucher', async () => {
  jest.mocked(fetchOrganizerVouchers).mockResolvedValue([voucher] as never);
  jest.mocked(fetchOrganizerDashboardEvents).mockResolvedValue({ data: [{ id: '9', title: 'Gig Senja', status: 'published' }], totalPages: 1 } as never);
  jest.mocked(setOrganizerVoucherActive).mockResolvedValue({} as never);
  jest.mocked(createOrganizerVoucher).mockResolvedValue({} as never);
  jest.mocked(fetchOrganizerTickets).mockResolvedValue([{ id: '7', name: 'VIP' }] as never);
  render(<OrganizerPromotions />);

  expect(await screen.findByText('EARLY')).toBeInTheDocument();
  expect(screen.getByText('10%')).toBeInTheDocument();
  expect(screen.getByText('VIP')).toBeInTheDocument();
  expect(screen.getByText('3 dipakai dari 100')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Hapus' })).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Nonaktifkan' }));
  expect(setOrganizerVoucherActive).toHaveBeenCalledWith('5', false);

  await waitFor(() => expect(screen.getByRole('button', { name: /Buat voucher/ })).toBeEnabled());
  await userEvent.click(screen.getByRole('button', { name: /Buat voucher/ }));
  await waitFor(() => expect(fetchOrganizerTickets).toHaveBeenCalledWith('9'));
  await userEvent.type(screen.getByLabelText('Kode voucher *'), 'HEMAT');
  await userEvent.click(screen.getByRole('button', { name: 'Nominal' }));
  await userEvent.type(screen.getByLabelText('Potongan (Rp) *'), '25000');
  await userEvent.click(screen.getAllByRole('button', { name: 'Buat voucher' }).at(-1)!);
  expect(createOrganizerVoucher).toHaveBeenCalledWith(expect.objectContaining({ event_id: '9', code: 'HEMAT', discount_type: 'fixed', discount_value: 25000 }));
});
