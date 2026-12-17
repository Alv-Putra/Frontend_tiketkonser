import { render, screen } from '@testing-library/react';
import WorkspaceSidebar from '../WorkspaceSidebar';

jest.mock('next/navigation', () => ({
  usePathname: () => '/admin',
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/stores/authStore', () => ({
  __esModule: true,
  default: (selector: (s: { logout: () => Promise<void> }) => unknown) => selector({ logout: jest.fn() }),
}));

jest.mock('@/stores/themeStore', () => ({
  useThemeStore: (selector: (s: { workspaceTheme: string }) => unknown) => selector({ workspaceTheme: 'light' }),
}));

test('sidebar admin menghapus grup Master data dan tidak menampilkan label Segera', () => {
  render(<WorkspaceSidebar />);

  expect(screen.queryByText('Master data')).not.toBeInTheDocument();
  expect(screen.queryByText('Kategori event')).not.toBeInTheDocument();
  expect(screen.queryByText('Venue & denah')).not.toBeInTheDocument();
  expect(screen.queryByText('Tag')).not.toBeInTheDocument();
  expect(screen.queryByText('Wilayah')).not.toBeInTheDocument();
  expect(screen.queryByText('Segera')).not.toBeInTheDocument();

  for (const [label, href] of [
    ['Dashboard', '/admin'],
    ['Verifikasi organizer', '/admin/organizers'],
    ['Review event', '/admin/approvals'],
    ['Pengguna', '/admin/users'],
    ['Log transaksi', '/admin/orders'],
    ['Banner', '/admin/banners'],
    ['Voucher', '/admin/vouchers'],
    ['Audit log', '/admin/audit-logs'],
    ['Notifikasi', '/admin/notifications'],
    ['Pengaturan', '/admin/settings'],
  ]) {
    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
  }
});
