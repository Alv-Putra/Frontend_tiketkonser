'use client';

import { useEffect, useRef } from 'react';
import { getItem, StorageKeys } from '@/lib/storage';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

/** Mendengarkan event socket selama komponen terpasang; butuh login. */
export function useSocketEvents(handlers: Record<string, (payload: any) => void>) {
  const current = useRef(handlers);
  useEffect(() => { current.current = handlers; }, [handlers]);
  const names = Object.keys(handlers).join(',');

  useEffect(() => {
    if (typeof getItem(StorageKeys.AUTH_TOKEN) !== 'string') return;
    let cancelled = false;
    let disconnect = () => {};
    import('socket.io-client').then(({ io }) => {
      if (cancelled) return;
      const socket = io(SOCKET_URL, { auth: (cb) => cb({ token: getItem(StorageKeys.AUTH_TOKEN) }), transports: ['websocket'] });
      for (const name of names.split(',')) socket.on(name, (payload) => current.current[name]?.(payload));
      disconnect = () => socket.disconnect();
    });
    return () => {
      cancelled = true;
      disconnect();
    };
  }, [names]);
}
