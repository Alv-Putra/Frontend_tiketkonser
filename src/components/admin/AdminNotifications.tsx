'use client';

import { useId, useState, type FormEvent } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { Bell, CalendarDays, Check, CreditCard, Megaphone, ShoppingBag, X, type LucideIcon } from 'lucide-react';
import MotionProvider from '@/components/landing/MotionProvider';
import { DashboardFrame, DashboardHeader, DashboardNotice, RefreshButton, ease, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import OrganizerDialog from '@/components/organizer/OrganizerDialog';
import OrganizerField, { organizerInput } from '@/components/organizer/OrganizerField';
import Select from '@/components/ui/Select';
import { useDashboardData } from '@/hooks/useDashboardData';
import { useSocketEvents } from '@/hooks/useSocketEvents';
import { fieldErrorsFrom } from '@/lib/api';
import { broadcastAdminNotification, fetchNotifications, markNotificationRead } from '@/services/dashboardService';
import type { AdminBroadcastInput, WorkspaceNotification } from '@/types/dashboard';

const icons: Record<string, LucideIcon> = { order: ShoppingBag, payment: CreditCard, event: CalendarDays };
const time = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

function BroadcastDialog({ onClose, onSent }: { onClose: () => void; onSent: (message: string) => void }) {
  const uid = useId();
  const [role, setRole] = useState<AdminBroadcastInput['role']>('all');
  const [type, setType] = useState<NonNullable<AdminBroadcastInput['type']>>('system');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const fieldErrors = fieldErrorsFrom(error);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const val = (key: string) => String(form.get(key) ?? '').trim();
    const title = val('title');
    const message = val('message');

    setSubmitting(true);
    setError(null);
    try {
      const res = await broadcastAdminNotification({
        title,
        message: message || undefined,
        role,
        type,
      });
      onSent(`Broadcast terkirim ke ${res.recipients} akun (${res.push_sent} push terkirim).`);
      onClose();
    } catch (err) {
      setError(err ?? new Error('Gagal mengirim broadcast notifikasi.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <OrganizerDialog title="Kirim broadcast notifikasi" onClose={onClose} busy={submitting} error={error} className="max-w-lg">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-4">
          <h2 className="font-display text-lg font-bold">Kirim broadcast notifikasi</h2>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Tutup" className={ghostButton}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error !== null && <DashboardNotice error>{error instanceof Error ? error.message : 'Gagal mengirim broadcast.'}</DashboardNotice>}
          <fieldset disabled={submitting} className="min-w-0 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <OrganizerField id={`${uid}-role`} label="Penerima *" error={fieldErrors.role}>
                <Select
                  id={`${uid}-role`}
                  variant="field"
                  value={role}
                  onChange={(value) => setRole(value as AdminBroadcastInput['role'])}
                  options={[
                    { value: 'all', label: 'Semua pengguna aktif' },
                    { value: 'buyer', label: 'Customer (pembeli)' },
                    { value: 'organizer', label: 'Organizer' },
                  ]}
                />
              </OrganizerField>
              <OrganizerField id={`${uid}-type`} label="Kategori" error={fieldErrors.type}>
                <Select
                  id={`${uid}-type`}
                  variant="field"
                  value={type}
                  onChange={(value) => setType(value as NonNullable<AdminBroadcastInput['type']>)}
                  options={[
                    { value: 'system', label: 'Sistem' },
                    { value: 'event', label: 'Event' },
                    { value: 'order', label: 'Pesanan' },
                    { value: 'payment', label: 'Pembayaran' },
                  ]}
                />
              </OrganizerField>
            </div>

            <OrganizerField id={`${uid}-title`} label="Judul pengumuman *" error={fieldErrors.title}>
              <input
                id={`${uid}-title`}
                name="title"
                required
                maxLength={100}
                placeholder="Mis. Jadwal pemeliharaan server"
                className={organizerInput}
              />
            </OrganizerField>

            <OrganizerField id={`${uid}-message`} label="Isi pesan (opsional)" error={fieldErrors.message}>
              <textarea
                id={`${uid}-message`}
                name="message"
                rows={4}
                maxLength={500}
                placeholder="Tulis informasi singkat yang ingin dikirimkan ke pengguna"
                className={organizerInput}
              />
            </OrganizerField>
          </fieldset>

          <div className="flex flex-wrap justify-end gap-3 border-t border-ink/10 pt-4">
            <button type="button" onClick={onClose} disabled={submitting} className={ghostButton}>Batal</button>
            <button type="submit" disabled={submitting} className={primaryButton}>
              <Megaphone className="size-4" aria-hidden="true" />
              {submitting ? 'Mengirim…' : 'Kirim sekarang'}
            </button>
          </div>
        </form>
      </div>
    </OrganizerDialog>
  );
}

function NotificationItem({ item, index, onRead }: { item: WorkspaceNotification; index: number; onRead: (id: string) => Promise<void> }) {
  const reduced = useReducedMotion();
  const [saving, setSaving] = useState(false);
  const Icon = (item.type && icons[item.type]) || Bell;

  return (
    <m.li
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : index * 0.04, ease }}
      className={`flex gap-3 p-4 sm:gap-4 sm:p-5 ${item.is_read ? '' : 'bg-blaze/5'}`}
    >
      <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${item.is_read ? 'bg-paper text-ink/60' : 'bg-blaze text-ink'}`}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold">
          {!item.is_read && <span className="sr-only">Belum dibaca: </span>}
          {item.title}
        </p>
        {item.message && <p className="mt-1 break-words text-sm text-ink/70">{item.message}</p>}
        <time dateTime={item.created_at} className="mt-1.5 block text-xs text-ink/55">{time.format(new Date(item.created_at))}</time>
      </div>
      {!item.is_read && (
        <button
          type="button"
          disabled={saving}
          onClick={async () => { setSaving(true); await onRead(item.id).finally(() => setSaving(false)); }}
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-md border border-ink/15 bg-white px-3 text-xs font-semibold hover:border-blaze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze disabled:opacity-55"
        >
          <Check aria-hidden="true" className="size-3.5" />{saving ? 'Menyimpan…' : 'Tandai dibaca'}
        </button>
      )}
    </m.li>
  );
}

function NotificationList({ page, onPage }: { page: number; onPage: (page: number) => void }) {
  const { data, status, refresh } = useDashboardData(() => fetchNotifications(page));
  useSocketEvents({ 'notification:new': () => { void refresh(); } });
  const [failed, setFailed] = useState(false);

  async function read(id: string) {
    setFailed(false);
    try {
      await markNotificationRead(id);
      await refresh();
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/70" aria-live="polite">
          {data ? `${data.unread} belum dibaca dari ${data.total} notifikasi` : ''}
        </p>
        <RefreshButton loading={status === 'loading'} refresh={refresh} />
      </div>
      {failed && <DashboardNotice error>Notifikasi gagal ditandai dibaca. Coba lagi.</DashboardNotice>}
      {status === 'loading' && !data && <DashboardNotice>Memuat notifikasi…</DashboardNotice>}
      {status === 'error' && <DashboardNotice error>{data ? 'Pembaruan gagal. Data terakhir masih ditampilkan.' : 'Notifikasi gagal dimuat. Pilih Segarkan untuk mencoba lagi.'}</DashboardNotice>}
      {data && (data.data.length ? (
        <ul className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-white">
          {data.data.map((item, index) => <NotificationItem key={item.id} item={item} index={index} onRead={read} />)}
        </ul>
      ) : <DashboardNotice>Belum ada notifikasi masuk untuk akun admin.</DashboardNotice>)}
      {(page > 1 || (data?.totalPages ?? 0) > 1) && (
        <nav aria-label="Halaman notifikasi" className="flex flex-wrap items-center gap-2">
          <button type="button" className={ghostButton} disabled={page === 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
          <span className="px-2 text-sm">Halaman {page}{data && data.totalPages > 0 ? ` dari ${data.totalPages}` : ''}</span>
          <button type="button" className={ghostButton} disabled={!data || page >= data.totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
        </nav>
      )}
    </>
  );
}

export default function AdminNotifications() {
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [broadcasting, setBroadcasting] = useState(false);
  const [notice, setNotice] = useState('');

  return (
    <MotionProvider>
      <DashboardFrame>
        <DashboardHeader title="Notifikasi" subtitle="Pantau notifikasi masuk dan kirim broadcast ke pengguna maupun organizer">
          <button type="button" onClick={() => setBroadcasting(true)} className={primaryButton}>
            <Megaphone className="size-4" aria-hidden="true" />Kirim broadcast
          </button>
        </DashboardHeader>

        {notice && <DashboardNotice>{notice}</DashboardNotice>}

        <NotificationList key={`${page}-${version}`} page={page} onPage={setPage} />

        {broadcasting && (
          <BroadcastDialog
            onClose={() => setBroadcasting(false)}
            onSent={(message) => { setNotice(message); setVersion((v) => v + 1); }}
          />
        )}
      </DashboardFrame>
    </MotionProvider>
  );
}
