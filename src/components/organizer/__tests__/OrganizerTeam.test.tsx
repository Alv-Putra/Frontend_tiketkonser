import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrganizerTeam from '../OrganizerTeam';
import { addOrganizerMember, fetchOrganizerTeam, removeOrganizerMember, resetOrganizerMemberPassword } from '@/services/dashboardService';

jest.mock('@/services/dashboardService', () => ({
  fetchOrganizerTeam: jest.fn(),
  addOrganizerMember: jest.fn(),
  setOrganizerMemberRole: jest.fn(),
  removeOrganizerMember: jest.fn(),
  resetOrganizerMemberPassword: jest.fn(),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); };
});

const team = {
  me: 'owner',
  owner: { email: 'owner@x.id', full_name: 'Rina Owner' },
  members: [{ id: '3', role: 'creative', created_at: '2026-12-01T00:00:00Z', email: 'budi@x.id', full_name: 'Budi' }],
};

test('pemilik melihat anggota, menambah akun, dan menghapus anggota', async () => {
  jest.mocked(fetchOrganizerTeam).mockResolvedValue(team as never);
  jest.mocked(addOrganizerMember).mockResolvedValue({ email: 'sari@x.id', temporary_password: 'Tmp-Pass-123' });
  jest.mocked(removeOrganizerMember).mockResolvedValue(undefined);
  render(<OrganizerTeam />);

  expect(await screen.findByText('Rina Owner')).toBeInTheDocument();
  expect(screen.getByText('Pemilik')).toBeInTheDocument();
  expect(screen.getByText('Budi')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /Tambah anggota/ }));
  await userEvent.type(screen.getByLabelText('Nama *'), 'Sari');
  await userEvent.type(screen.getByLabelText('Email *'), 'sari@x.id');
  await userEvent.click(screen.getByRole('button', { name: 'Buat akun' }));
  expect(addOrganizerMember).toHaveBeenCalledWith({ email: 'sari@x.id', full_name: 'Sari', role: 'front_of_house' });
  expect(await screen.findByText('Tmp-Pass-123')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Selesai' }));

  jest.mocked(resetOrganizerMemberPassword).mockResolvedValue({ temporary_password: 'Baru-456' });
  await userEvent.click(screen.getByRole('button', { name: 'Reset kata sandi Budi' }));
  await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Ganti' }));
  expect(await screen.findByText('Baru-456')).toBeInTheDocument();
  expect(resetOrganizerMemberPassword).toHaveBeenCalledWith('3');
  await userEvent.click(screen.getByRole('button', { name: 'Selesai' }));

  await userEvent.click(screen.getByRole('button', { name: 'Hapus Budi' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Hapus' }));
  await waitFor(() => expect(removeOrganizerMember).toHaveBeenCalledWith('3'));
});

test('viewer tidak melihat kontrol kelola tim', async () => {
  jest.mocked(fetchOrganizerTeam).mockResolvedValue({ ...team, me: 'documentation' } as never);
  render(<OrganizerTeam />);
  expect(await screen.findByText('Budi')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Tambah anggota/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Hapus Budi' })).not.toBeInTheDocument();
});
