import { render, screen } from '@testing-library/react';
import TermsPage from '@/app/terms/page';
import RefundPage from '@/app/refund/page';
import HelpPage from '@/app/help/page';
import AboutPage from '@/app/about/page';

test('ketentuan organizer punya jangkar dan daftar isi', () => {
  render(<TermsPage />);
  expect(document.getElementById('organizer')).toHaveTextContent('Harga terkunci setelah diajukan');
  expect(screen.getByRole('link', { name: /Ketentuan Organizer/ })).toHaveAttribute('href', '#organizer');
  expect(document.body).not.toHaveTextContent(/ConserId|1234 5678/);
});

test('halaman refund, bantuan, dan tentang memakai gaya Tixo tanpa klaim karangan', () => {
  render(<><RefundPage /><HelpPage /><AboutPage /></>);
  expect(screen.getByRole('heading', { level: 1, name: 'Kebijakan refund' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'Ada yang bisa dibantu?' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ketentuan organizer' })).toHaveAttribute('href', '/terms#organizer');
  expect(document.body).not.toHaveTextContent(/ConserId|1 Juta|Live Chat/);
});
