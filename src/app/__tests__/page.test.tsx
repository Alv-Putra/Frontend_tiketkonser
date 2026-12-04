import { fireEvent, render, screen, within } from '@testing-library/react';
import Home from '../page';

describe('Landing page Tixo', () => {
  it('menampilkan logo Tixo yang menuju beranda', () => {
    render(<Home />);
    expect(screen.getAllByRole('link', { name: /tixo beranda/i })[0]).toHaveAttribute('href', '/');
  });

  it('mengajak penonton membeli tiket lewat app', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/jangan cuma nonton story orang/i);
    expect(screen.getByRole('link', { name: /beli tiket di app/i })).toHaveAttribute('href', '#penonton');
    const audience = document.getElementById('penonton') as HTMLElement;
    expect(within(audience).getByText('Google Play')).toBeInTheDocument();
  });

  it('mengajak pengunjung menjadi organizer', () => {
    render(<Home />);
    expect(screen.getByRole('link', { name: /jadi organizer/i })).toHaveAttribute('href', '#organizer');
    expect(screen.queryByRole('link', { name: /^buka dashboard organizer$/i })).not.toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: /masuk organizer/i })) expect(link).toHaveAttribute('href', '/organizer/register');
  });

  it('menampilkan kelebihan organizer dan tautan ke ketentuan, bukan mock dashboard', () => {
    render(<Home />);
    const organizer = document.getElementById('organizer') as HTMLElement;
    expect(within(organizer).getByRole('heading', { name: 'Kelebihannya' })).toBeInTheDocument();
    expect(within(organizer).getByRole('link', { name: 'Baca ketentuan organizer' })).toHaveAttribute('href', '/terms#organizer');
    expect(within(organizer).queryByText('Pesta Rakyat 2026')).toBeNull();
  });

  it('menampilkan section keamanan tiket', () => {
    render(<Home />);
    const trust = document.getElementById('aman') as HTMLElement;
    expect(within(trust).getAllByRole('listitem')).toHaveLength(4);
    expect(within(trust).getByRole('heading', { name: 'QR sekali pakai' })).toBeInTheDocument();
  });

  it('tidak lagi menampilkan daftar event', () => {
    render(<Home />);
    expect(document.getElementById('event')).toBeNull();
    expect(screen.queryByRole('link', { name: /^event$/i })).not.toBeInTheDocument();
  });

  it('beralih tema terang dan gelap saat tombol tema diklik', () => {
    render(<Home />);
    const toggleButtons = screen.getAllByRole('button', { name: /ganti ke tema terang/i });
    expect(toggleButtons.length).toBeGreaterThan(0);
    fireEvent.click(toggleButtons[0]);
    expect(screen.getAllByRole('button', { name: /ganti ke tema gelap/i })[0]).toBeInTheDocument();
  });
});
