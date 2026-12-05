'use client';

import { useState } from 'react';
import { useSocketEvents } from './useSocketEvents';

/** Memuat ulang daftar dan memberi pesan saat admin menyetujui/menolak event milik organizer ini. */
export function useEventStatusStream(onChange: () => void, ownIds: string[]) {
  const [message, setMessage] = useState<string | null>(null);
  // event:published disiarkan ke semua klien; hanya event sendiri yang diberi tahu.
  const notify = (text: string) => (event: { id?: string | number; title?: string }) => {
    if (!ownIds.includes(String(event?.id))) return;
    setMessage(`${event?.title ?? 'Event'} ${text}`);
    onChange();
  };
  useSocketEvents({
    'event:published': notify('disetujui admin dan sudah tayang'),
    'event:rejected': notify('ditolak admin. Cek alasannya di panel event'),
  });
  return { message, dismiss: () => setMessage(null) };
}
