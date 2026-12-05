'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import { DashboardFrame, DashboardHeader, DashboardNotice, DashboardStatus, RefreshButton, ease, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import MotionProvider from '@/components/landing/MotionProvider';
import Select from '@/components/ui/Select';
import { useDashboardData } from '@/hooks/useDashboardData';
import { fieldErrorsFrom } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';
import {
  createOrganizerVoucher, deleteOrganizerVoucher, fetchOrganizerDashboardEvents, fetchOrganizerTickets, fetchOrganizerVouchers, setOrganizerVoucherActive,
} from '@/services/dashboardService';
import type { OrganizerDashboardEvent, OrganizerTicket, OrganizerVoucher } from '@/types/dashboard';
import OrganizerConfirmDialog from './OrganizerConfirmDialog';
import OrganizerDialog from './OrganizerDialog';
import OrganizerField, { organizerInput } from './OrganizerField';

const day = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
const discountLabel = (v: OrganizerVoucher) => (v.discount_type === 'percentage' ? `${Number(v.discount_value)}%` : formatCurrency(Number(v.discount_value)));

function voucherState(v: OrganizerVoucher, now = Date.now()) {
  if (!v.is_active) return { label: 'Nonaktif', tone: 'neutral' as const };
  if (v.end_at && new Date(v.end_at).getTime() < now) return { label: 'Berakhir', tone: 'neutral' as const };
  if (v.quota !== null && v.used >= v.quota) return { label: 'Kuota habis', tone: 'danger' as const };
  if (v.start_at && new Date(v.start_at).getTime() > now) return { label: 'Terjadwal', tone: 'warning' as const };
  return { label: 'Berlaku', tone: 'positive' as const };
}

function period(v: OrganizerVoucher) {
  if (!v.start_at && !v.end_at) return 'Tanpa batas waktu';
  if (!v.end_at) return `Mulai ${day.format(new Date(v.start_at!))}`;
  return `${v.start_at ? `${day.format(new Date(v.start_at))} – ` : 'Sampai '}${day.format(new Date(v.end_at))}`;
}

/** Moment halaman: voucher sebagai kupon sobek, kode besar di kiri, sisa kuota di kanan. */
function Coupon({ voucher, index, onToggle, onDelete, busy }: {
  voucher: OrganizerVoucher;
  index: number;
  onToggle: () => void;
  onDelete: () => void;
  busy: boolean;
}) {
  const reduced = useReducedMotion();
  const state = voucherState(voucher);
  const share = voucher.quota ? Math.min(voucher.used / voucher.quota, 1) : 0;
  return (
    <m.li
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: reduced ? 0 : index * 0.04, ease }}
      className={`grid overflow-hidden rounded-2xl border border-ink/10 bg-white sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] ${voucher.is_active ? '' : 'opacity-70'}`}
    >
      <div className="relative bg-ink p-5 text-white sm:border-r-2 sm:border-dashed sm:border-white/25">
        <p className="font-display text-3xl font-semibold leading-none tabular-nums">{discountLabel(voucher)}</p>
        <p className="mt-1 text-xs text-mute">
          {voucher.discount_type === 'percentage' && voucher.max_discount ? `Maks. ${formatCurrency(Number(voucher.max_discount))}` : 'Potongan harga'}
        </p>
        <p className="mt-5 select-all break-all font-mono text-lg tracking-wide text-blaze">{voucher.code}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-sm">
            <span className="block truncate font-semibold">{voucher.event.title}</span>
            <span className="block truncate text-xs text-ink/60">{voucher.ticketType?.name ?? 'Semua kelas tiket'}</span>
          </p>
          <DashboardStatus label={state.label} tone={state.tone} />
        </div>
        <p className="text-xs text-ink/60">{period(voucher)}</p>
        <div>
          <p className="font-mono text-xs tabular-nums text-ink/60">
            {voucher.used} dipakai{voucher.quota !== null && ` dari ${voucher.quota}`}
          </p>
          {voucher.quota !== null && (
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
              <div className="h-full rounded-full bg-blaze" style={{ width: `${share * 100}%` }} />
            </div>
          )}
        </div>
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <button type="button" disabled={busy} onClick={onToggle} className={`${ghostButton} min-h-9 px-3 text-xs`}>
            {voucher.is_active ? 'Nonaktifkan' : 'Aktifkan'}
          </button>
          {voucher.used === 0 && (
            <button type="button" disabled={busy} onClick={onDelete} className={`${ghostButton} min-h-9 px-3 text-xs`}>Hapus</button>
          )}
        </div>
      </div>
    </m.li>
  );
}

function VoucherForm({ events, onClose, onSaved }: { events: OrganizerDashboardEvent[]; onClose: () => void; onSaved: () => void }) {
  const uid = useId();
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [eventId, setEventId] = useState(events[0]?.id ?? '');
  const [tickets, setTickets] = useState<OrganizerTicket[]>([]);
  useEffect(() => {
    let alive = true;
    setTickets([]);
    if (eventId) fetchOrganizerTickets(eventId).then((rows) => { if (alive) setTickets(rows); }, () => {});
    return () => { alive = false; };
  }, [eventId]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const fieldErrors = fieldErrorsFrom(error);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (key: string) => String(form.get(key) ?? '').trim();
    const optional = (key: string) => (value(key) ? Number(value(key)) : undefined);
    const date = (key: string) => (value(key) ? new Date(value(key)).toISOString() : undefined);
    setSubmitting(true);
    setError(null);
    try {
      await createOrganizerVoucher({
        event_id: eventId,
        ticket_type_id: value('ticket_type_id') || undefined,
        code: value('code'),
        discount_type: type,
        discount_value: Number(value('discount_value')),
        max_discount: type === 'percentage' ? optional('max_discount') : undefined,
        quota: optional('quota'),
        start_at: date('start_at'),
        end_at: date('end_at'),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err ?? new Error('Gagal membuat voucher. Coba lagi.'));
    } finally {
      setSubmitting(false);
    }
  }

  const input = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <OrganizerField id={`${uid}-${name}`} label={label} error={fieldErrors[name]}>
      <input id={`${uid}-${name}`} name={name} className={organizerInput} {...props} />
    </OrganizerField>
  );

  return (
    <OrganizerDialog title="Buat voucher" onClose={onClose} busy={submitting} error={error} className="max-w-lg">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-4">
          <h2 className="font-display text-lg font-bold">Buat voucher</h2>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Tutup" className={ghostButton}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <form autoComplete="off" onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error !== null && <DashboardNotice error>{error instanceof Error ? error.message : 'Gagal membuat voucher. Coba lagi.'}</DashboardNotice>}
          <fieldset disabled={submitting} className="min-w-0 space-y-4">
            <OrganizerField id={`${uid}-event_id`} label="Event *" error={fieldErrors.event_id}>
              <Select id={`${uid}-event_id`} variant="field" required value={eventId} onChange={setEventId} options={events.map((event) => ({ value: event.id, label: event.title }))} />
            </OrganizerField>
            <OrganizerField id={`${uid}-ticket_type_id`} label="Kelas tiket" error={fieldErrors.ticket_type_id}>
              <Select key={eventId} id={`${uid}-ticket_type_id`} name="ticket_type_id" variant="field" defaultValue="" options={[{ value: '', label: 'Semua kelas tiket' }, ...tickets.map((ticket) => ({ value: ticket.id, label: ticket.name }))]} />
            </OrganizerField>
            {input('code', 'Kode voucher *', { required: true, pattern: '[A-Za-z0-9_\\-]{3,32}', placeholder: 'Contoh: EARLYBIRD', className: `${organizerInput} font-mono uppercase` })}
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-xs font-bold">Jenis potongan</legend>
              <div className="flex gap-2">
                {([['percentage', 'Persen'], ['fixed', 'Nominal']] as const).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={type === value} onClick={() => setType(value)} className="min-h-11 flex-1 cursor-pointer rounded-md border border-ink/15 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze">
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              {input('discount_value', type === 'percentage' ? 'Diskon (%) *' : 'Potongan (Rp) *', { required: true, type: 'number', min: 1, max: type === 'percentage' ? 100 : undefined, inputMode: 'numeric' })}
              {input('quota', 'Kuota pemakaian', { type: 'number', min: 1, inputMode: 'numeric', placeholder: 'Tanpa batas' })}
            </div>
            {type === 'percentage' && input('max_discount', 'Maks. potongan (Rp)', { type: 'number', min: 1, inputMode: 'numeric', placeholder: 'Tanpa batas' })}
            <div className="grid gap-3 sm:grid-cols-2">
              {input('start_at', 'Mulai berlaku', { type: 'datetime-local' })}
              {input('end_at', 'Berakhir', { type: 'datetime-local' })}
            </div>
            <p className="text-xs text-ink/60">Satu pembeli hanya bisa memakai voucher sekali. Voucher berlaku bila semua tiket di keranjang dari event (dan kelas tiket) yang dipilih</p>
          </fieldset>
          <div className="flex flex-wrap justify-end gap-3 border-t border-ink/10 pt-4">
            <button type="button" onClick={onClose} disabled={submitting} className={ghostButton}>Batal</button>
            <button type="submit" disabled={submitting} className={primaryButton}>{submitting ? 'Menyimpan…' : 'Buat voucher'}</button>
          </div>
        </form>
      </div>
    </OrganizerDialog>
  );
}

export default function OrganizerPromotions() {
  const { data, status, refresh } = useDashboardData(fetchOrganizerVouchers);
  // shortcut: hanya halaman pertama event; tambah pemilih bertingkat bila organizer punya banyak event.
  const { data: eventPage } = useDashboardData(() => fetchOrganizerDashboardEvents(1));
  const events = (eventPage?.data ?? []).filter((event) => event.status !== 'cancelled' && event.status !== 'completed');
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<OrganizerVoucher | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(id: string, action: () => Promise<unknown>) {
    setBusyId(id);
    setActionError(null);
    try {
      await action();
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Aksi gagal. Coba lagi.');
    } finally {
      setBusyId(null);
    }
  }

  const vouchers = data ?? [];
  return (
    <MotionProvider>
      <DashboardFrame>
        <DashboardHeader title="Promosi" subtitle="Kode voucher untuk tiket event kamu. Diskon dipotong dari pendapatan organizer">
          <button type="button" disabled={!events.length} onClick={() => setCreating(true)} className={primaryButton}>
            <Plus className="size-4" aria-hidden="true" /> Buat voucher
          </button>
        </DashboardHeader>
        {actionError && <DashboardNotice error>{actionError}</DashboardNotice>}
        {status === 'error' && <DashboardNotice error>Daftar voucher gagal dimuat. Pilih Segarkan untuk mencoba lagi.</DashboardNotice>}
        {status === 'loading' && !data && <DashboardNotice>Memuat voucher…</DashboardNotice>}
        {status === 'ready' && !vouchers.length && <DashboardNotice>Belum ada voucher. Buat kode pertama untuk event kamu.</DashboardNotice>}
        {vouchers.length > 0 && (
          <ul className="grid gap-4 lg:grid-cols-2">
            {vouchers.map((voucher, index) => (
              <Coupon
                key={voucher.id}
                voucher={voucher}
                index={index}
                busy={busyId === voucher.id}
                onToggle={() => void run(voucher.id, () => setOrganizerVoucherActive(voucher.id, !voucher.is_active))}
                onDelete={() => setDeleting(voucher)}
              />
            ))}
          </ul>
        )}
        <div className="flex justify-end"><RefreshButton loading={status === 'loading'} refresh={refresh} /></div>
        {creating && <VoucherForm events={events} onClose={() => setCreating(false)} onSaved={refresh} />}
        {deleting && (
          <OrganizerConfirmDialog
            title="Hapus voucher?"
            description={`Kode ${deleting.code} akan dihapus permanen.`}
            action="Hapus"
            busy={busyId === deleting.id}
            onConfirm={() => void run(deleting.id, () => deleteOrganizerVoucher(deleting.id)).then(() => setDeleting(null))}
            onCancel={() => setDeleting(null)}
          />
        )}
      </DashboardFrame>
    </MotionProvider>
  );
}
