'use client';

import { useEffect, useRef, useState } from 'react';
import { getItem, StorageKeys } from '@/lib/storage';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

/** Memanggil onChange saat admin menyetujui/menolak event, agar daftar dimuat ulang tanpa refresh. */
export function useEventStatusStream(onChange: () => void, ownIds: string[]) {
  const handler = useRef(onChange);
  const ids = useRef(ownIds);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => { handler.current = onChange; ids.current = ownIds; }, [onChange, ownIds]);

  useEffect(() => {
    if (typeof getItem(StorageKeys.AUTH_TOKEN) !== 'string') return;
    let cancelled = false;
    let disconnect = () => {};
    import('socket.io-client').then(({ io }) => {
      if (cancelled) return;
      const socket = io(SOCKET_URL, { auth: (cb) => cb({ token: getItem(StorageKeys.AUTH_TOKEN) }), transports: ['websocket'] });
      // Siaran ke semua klien; hanya event milik organizer ini yang diberi tahu.
      const notify = (text: string) => (event: { id?: string | number; title?: string }) => {
        if (!ids.current.includes(String(event?.id))) return;
        setMessage(`${event?.title ?? 'Event'} ${text}`);
        handler.current();
      };
      socket.on('event:published', notify('disetujui admin dan sudah tayang'));
      socket.on('event:rejected', notify('ditolak admin. Cek alasannya di panel event'));
      disconnect = () => socket.disconnect();
    });
    return () => {
      cancelled = true;
      disconnect();
    };
  }, []);

  return { message, dismiss: () => setMessage(null) };
}
