import { Suspense } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConcertDetailPage from '../page';
import festivalService from '@/services/festivalService';

jest.mock('@/services/festivalService', () => ({ __esModule: true, default: { getFestivalById: jest.fn() } }));
jest.mock('@/components/seatmap/PublicSeatMap', () => function PublicSeatMap() { return null; });

const live = {
  id: '12', title: 'Gig Senja', artist: 'Band Senja', genre: 'Indie', venue: 'Taman Budaya', city: 'Bandung',
  date: '2026-12-20T12:00:00Z', endDate: '2026-12-20T16:00:00Z', priceStart: 150000, ticketStatus: 'available',
  image: '/a.jpg', description: 'Sore yang santai', status: 'published', lineup: ['Gig Senja'],
  ticketTypes: [{ id: '1', name: 'Reguler', price: 150000, quota: 100, sold: 40 }],
};

async function renderPage(id: string) {
  await act(async () => {
    render(<Suspense fallback={null}><ConcertDetailPage params={Promise.resolve({ id })} /></Suspense>);
  });
}

test('menampilkan data backend tanpa campuran konser contoh', async () => {
  jest.mocked(festivalService.getFestivalById).mockResolvedValue(live);
  await renderPage('12');

  expect(await screen.findAllByText('Gig Senja')).not.toHaveLength(0);
  expect(festivalService.getFestivalById).toHaveBeenCalledWith('12', { useApi: true });
  expect(screen.getAllByText('Rp150.000').length).toBeGreaterThan(0);
  await userEvent.click(screen.getByRole('button', { name: 'Lineup & Rundown' }));
  expect(screen.getByText('19.00 WIB')).toBeInTheDocument();
  expect(screen.getByText('23.00 WIB')).toBeInTheDocument();
  expect(screen.queryByText(/Guns N Roses|Java Jazz|Coldplay/)).not.toBeInTheDocument();
});

test('menampilkan halaman tidak ditemukan saat data kosong atau gagal', async () => {
  jest.mocked(festivalService.getFestivalById).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('offline'));
  for (const id of ['99', '100']) {
    await renderPage(id);
    expect(await screen.findByRole('heading', { name: 'Konser tidak ditemukan' })).toBeInTheDocument();
    expect(screen.queryByText(/Java Jazz/)).not.toBeInTheDocument();
    cleanup();
  }
});

test('menampilkan status memuat lebih dulu', async () => {
  jest.mocked(festivalService.getFestivalById).mockReturnValue(new Promise(() => {}));
  await renderPage('12');
  expect(screen.getByRole('status')).toHaveTextContent('Memuat detail konser…');
});
