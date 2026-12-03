import { act, renderHook, waitFor } from '@testing-library/react';
import { io } from 'socket.io-client';
import { StorageKeys, setItem } from '@/lib/storage';
import { useSeatStatusStream } from '../useSeatStatusStream';

const handlers: Record<string, (payload?: unknown) => void> = {};
const socket = { on: jest.fn((event, fn) => { handlers[event] = fn; }), disconnect: jest.fn() };
jest.mock('socket.io-client', () => ({ io: jest.fn(() => socket) }));

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

test('memakai token terbaru tiap menyambung dan memuat ulang setelah tersambung ulang', async () => {
  setItem(StorageKeys.AUTH_TOKEN, 'lama');
  const onDelta = jest.fn();
  const onReconnect = jest.fn();
  const { result, unmount } = renderHook(() => useSeatStatusStream('9', onDelta, onReconnect));
  await waitFor(() => expect(io).toHaveBeenCalled());

  const { auth } = jest.mocked(io).mock.calls[0][1] as { auth: (cb: (data: object) => void) => void };
  setItem(StorageKeys.AUTH_TOKEN, 'baru');
  const cb = jest.fn();
  auth(cb);
  expect(cb).toHaveBeenCalledWith({ token: 'baru' });

  act(() => handlers.connect());
  expect(result.current).toBe(true);
  expect(onReconnect).not.toHaveBeenCalled();

  act(() => handlers.disconnect());
  expect(result.current).toBe(false);
  act(() => handlers.connect());
  expect(onReconnect).toHaveBeenCalledTimes(1);

  handlers['seat:status-changed']({ seat_map_id: 8, seats: [] });
  handlers['seat:status-changed']({ seat_map_id: 9, seats: [] });
  expect(onDelta).toHaveBeenCalledTimes(1);

  unmount();
  expect(socket.disconnect).toHaveBeenCalled();
});

test('tidak menyambung tanpa login atau tanpa denah', async () => {
  renderHook(() => useSeatStatusStream('9', jest.fn()));
  setItem(StorageKeys.AUTH_TOKEN, 'token');
  renderHook(() => useSeatStatusStream(null, jest.fn()));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(io).not.toHaveBeenCalled();
});
