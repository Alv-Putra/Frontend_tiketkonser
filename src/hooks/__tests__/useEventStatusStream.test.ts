import { act, renderHook, waitFor } from '@testing-library/react';
import { io } from 'socket.io-client';
import { StorageKeys, setItem } from '@/lib/storage';
import { useEventStatusStream } from '../useEventStatusStream';

const handlers: Record<string, (payload?: unknown) => void> = {};
const socket = { on: jest.fn((event, fn) => { handlers[event] = fn; }), disconnect: jest.fn() };
jest.mock('socket.io-client', () => ({ io: jest.fn(() => socket) }));

test('memberi tahu dan memuat ulang hanya untuk event milik sendiri', async () => {
  setItem(StorageKeys.AUTH_TOKEN, 'token');
  const onChange = jest.fn();
  const { result, unmount } = renderHook(() => useEventStatusStream(onChange, ['5']));
  await waitFor(() => expect(io).toHaveBeenCalled());

  act(() => handlers['event:published']({ id: 9, title: 'Lain' }));
  expect(onChange).not.toHaveBeenCalled();
  expect(result.current.message).toBeNull();

  act(() => handlers['event:published']({ id: 5, title: 'Jazz Senja' }));
  expect(result.current.message).toBe('Jazz Senja disetujui admin dan sudah tayang');
  act(() => handlers['event:rejected']({ id: '5', title: 'Jazz Senja' }));
  expect(result.current.message).toMatch(/ditolak admin/);
  expect(onChange).toHaveBeenCalledTimes(2);

  act(() => result.current.dismiss());
  expect(result.current.message).toBeNull();
  unmount();
  expect(socket.disconnect).toHaveBeenCalled();
});
