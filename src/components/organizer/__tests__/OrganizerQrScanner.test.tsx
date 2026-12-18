import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import jsQR from 'jsqr';
import OrganizerQrScanner from '../OrganizerQrScanner';

jest.mock('jsqr', () => jest.fn());
const decode = jest.mocked(jsQR);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const track = { stop: jest.fn() };
const stream = { getTracks: () => [track] } as unknown as MediaStream;

function primeVideo() {
  const video = document.querySelector('video')!;
  Object.defineProperty(video, 'readyState', { value: 4, configurable: true });
  Object.defineProperty(video, 'videoWidth', { value: 640, configurable: true });
  Object.defineProperty(video, 'videoHeight', { value: 360, configurable: true });
}

function useCamera() {
  Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: jest.fn().mockResolvedValue(stream) },
    configurable: true,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  decode.mockReturnValue(null as never);
  useCamera();
  jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: jest.fn(),
    getImageData: jest.fn(() => ({ data: new Uint8ClampedArray(640 * 360 * 4) })),
  } as never);
});

async function startCamera() {
  await userEvent.click(screen.getByRole('button', { name: /Nyalakan kamera/ }));
  expect(await screen.findByRole('button', { name: /Matikan kamera/ })).toBeInTheDocument();
  primeVideo();
}

test('menampilkan pesan bila kamera tidak tersedia', async () => {
  Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
  render(<OrganizerQrScanner busy={false} onScan={jest.fn()} />);

  await userEvent.click(screen.getByRole('button', { name: 'Nyalakan kamera' }));

  expect(await screen.findByRole('status')).toHaveTextContent('Browser ini tidak mendukung kamera. Gunakan kolom token di bawah.');
  expect(screen.getByRole('button', { name: /Nyalakan kamera/ })).toBeEnabled();
});

test('menyalakan lalu mematikan kamera', async () => {
  render(<OrganizerQrScanner busy={false} onScan={jest.fn()} />);

  await startCamera();
  expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({ video: { facingMode: { ideal: 'environment' } } });
  expect(screen.getByRole('status')).toHaveTextContent('Arahkan kamera ke QR tiket.');

  await userEvent.click(screen.getByRole('button', { name: /Matikan kamera/ }));
  expect(screen.getByRole('button', { name: /Nyalakan kamera/ })).toBeInTheDocument();
  expect(track.stop).toHaveBeenCalled();
});

test('mengirim token terbaca hanya sekali selama QR masih di frame', async () => {
  const onScan = jest.fn().mockResolvedValue(true);
  render(<OrganizerQrScanner busy={false} onScan={onScan} />);
  await startCamera();

  decode.mockReturnValue({ data: 'TIX-1' } as never);
  await waitFor(() => expect(onScan).toHaveBeenCalledWith('TIX-1'));
  await sleep(400);
  expect(onScan).toHaveBeenCalledTimes(1);
});

test('mengirim ulang setelah QR menjauh dari frame', async () => {
  const onScan = jest.fn().mockResolvedValue(true);
  render(<OrganizerQrScanner busy={false} onScan={onScan} />);
  await startCamera();

  decode.mockReturnValue({ data: 'TIX-1' } as never);
  await waitFor(() => expect(onScan).toHaveBeenCalledTimes(1));

  decode.mockReturnValue(null as never);
  await sleep(300);
  decode.mockReturnValue({ data: 'TIX-1' } as never);
  await waitFor(() => expect(onScan).toHaveBeenCalledTimes(2), { timeout: 3000 });
});

test('mengulang verifikasi yang gagal setelah jeda', async () => {
  const onScan = jest.fn().mockResolvedValue(false);
  render(<OrganizerQrScanner busy={false} onScan={onScan} />);
  await startCamera();

  decode.mockReturnValue({ data: 'TIX-2' } as never);
  await waitFor(() => expect(onScan).toHaveBeenCalledTimes(1));
  await sleep(2300);
  expect(onScan).toHaveBeenCalledTimes(2);
});

test('tidak mengirim apa pun selama verifikasi sedang berjalan', async () => {
  const onScan = jest.fn().mockResolvedValue(true);
  render(<OrganizerQrScanner busy onScan={onScan} />);
  await startCamera();

  decode.mockReturnValue({ data: 'TIX-3' } as never);
  await sleep(400);
  expect(onScan).not.toHaveBeenCalled();
});

test('menampilkan kegagalan saat kamera tidak diizinkan', async () => {
  Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: jest.fn().mockRejectedValue(Object.assign(new Error('diblokir'), { name: 'NotAllowedError' })) },
    configurable: true,
  });
  render(<OrganizerQrScanner busy={false} onScan={jest.fn()} />);

  await userEvent.click(screen.getByRole('button', { name: 'Nyalakan kamera' }));

  expect(await screen.findByRole('status')).toHaveTextContent('Kamera tidak diizinkan. Izinkan akses kamera di browser lalu nyalakan lagi.');
  expect(screen.getByText('Kamera tidak aktif')).toBeInTheDocument();
});
