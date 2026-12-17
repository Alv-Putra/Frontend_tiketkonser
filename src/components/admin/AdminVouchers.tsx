'use client';

import { useId, useState, type FormEvent } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import MotionProvider from '@/components/landing/MotionProvider';
import { DashboardFrame, DashboardHeader, DashboardNotice, DashboardStatus, RefreshButton, ease, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import OrganizerConfirmDialog from '@/components/organizer/OrganizerConfirmDialog';
import OrganizerDialog from '@/components/organizer/OrganizerDialog';
import OrganizerField, { organizerInput } from '@/components/organizer/OrganizerField';
import { useDashboardData } from '@/hooks/useDashboardData';
import { fieldErrorsFrom } from '@/lib/api';
import { formatCurrency } from '@/lib/formatters';
import { createAdminVoucher, deleteAdminVoucher, fetchAdminVouchers, setAdminVoucherActive } from '@/services/dashboardService';
import type { AdminVoucher } from '@/types/dashboard';

const day = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
const discountLabel = (v: AdminVoucher) => (v.discount_type === 'percentage' ? `${Number(v.discount_value)}%` : formatCurrency(Number(v.discount_value)));

function voucherState(v: AdminVoucher, now = Date.now()) {
  if (!v.is_active) return { label: 'Nonaktif', tone: 'neutral' as const };
  if (v.end_at && new Date(v.end_at).getTime() < now) return { label: 'Berakhir', tone: 'neutral' as const };
  if (v.quota !== null && v.used >= v.quota) return { label: 'Kuota habis', tone: 'danger' as const };
  if (v.start_at && new Date(v.start_at).getTime() > now) return { label: 'Terjadwal', tone: 'warning' as const };
  return { label: 'Berlaku', tone: 'positive' as const };
}

function period(v: AdminVoucher) {
  if (!v.start_at && !v.end_at) return 'Tanpa batas waktu';
  if (!v.end_at) return `Mulai ${day.format(new Date(v.start_at!))}`;
  return `${v.start_at ? `${day.format(new Date(v.start_at))} s.d. ` : 'Sampai '}${day.format(new Date(v.end_at))}`;
}

function Coupon({ voucher, index, onToggle, onDelete, busy }: {
  voucher: AdminVoucher;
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
      className={`grid overflow-hidden rounded-2xl border border-ink/10 bg-white sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] ${voucher.is_active ? '' : 'opacity-75'}`}
    >
      <div className="relative bg-ink p-5 text-white sm:border-r-2 sm:border-dashed sm:border-white/25">
        <p className="font-display text-3xl font-semibold leading-none tabular-nums">{discountLabel(voucher)}</p>
        <p className="mt-1 text-xs text-mute">
          {voucher.discount_type === 'percentage' && voucher.max_discount ? `Maks. ${formatCurrency(Number(voucher.max_discount))}` : 'Potongan platform'}
        </p>
        <p className="mt-5 select-all break-all font-mono text-lg tracking-wide text-blaze">{voucher.code}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-sm">
            <span className="block truncate font-semibold">Voucher platform</span>
            <span className="block truncate text-xs text-ink/60">Berlaku di semua event</span>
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
          <button type="button" disabled={busy} onClick={onToggle} className={`${ghostButton} min-h-11 px-3 text-xs`}>
            {voucher.is_active ? 'Nonaktifkan' : 'Aktifkan'}
          </button>
          {voucher.used === 0 && (
            <button type="button" disabled={busy} onClick={onDelete} className={`${ghostButton} min-h-11 px-3 text-xs`}>Hapus</button>
          )}
        </div>
      </div>
    </m.li>
  );
}

function VoucherForm({ onClose, onSaved }: { onClose: () => void; onSaved: (message: string) => void }) {
  const uid = useId();
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const fieldErrors = fieldErrorsFrom(error);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const val = (key: string) => String(form.get(key) ?? '').trim();
    const optional = (key: string) => (val(key) ? Number(val(key)) : undefined);
    const date = (key: string) => (val(key) ? new Date(val(key)).toISOString() : undefined);

    setSubmitting(true);
    setError(null);
    try {
      await createAdminVoucher({
        code: val('code'),
        discount_type: type,
        discount_value: Number(val('discount_value')),
        max_discount: type === 'percentage' ? optional('max_discount') : undefined,
        quota: optional('quota'),
        start_at: date('start_at'),
        end_at: date('end_at'),
      });
      onSaved('Voucher platform berhasil dibuat');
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
    <OrganizerDialog title="Buat voucher platform" onClose={onClose} busy={submitting} error={error} className="max-w-lg">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-4">
          <h2 className="font-display text-lg font-bold">Buat voucher platform</h2>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Tutup" className={ghostButton}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form autoComplete="off" onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error !== null && <DashboardNotice error>{error instanceof Error ? error.message : 'Gagal membuat voucher. Coba lagi.'}</DashboardNotice>}
          <fieldset disabled={submitting} className="min-w-0 space-y-4">
            {input('code', 'Kode voucher *', { required: true, pattern: '[A-Za-z0-9_\\-]{3,32}', placeholder: 'Contoh: TIXOHOLIDAY', className: `${organizerInput} font-mono uppercase` })}
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-xs font-bold">Jenis potongan</legend>
              <div className="flex gap-2">
                {([['percentage', 'Persen'], ['fixed', 'Nominal']] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={type === value}
                    onClick={() => setType(value)}
                    className="min-h-11 flex-1 cursor-pointer rounded-md border border-ink/15 text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze"
                  >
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
            <p className="text-xs text-ink/60">Voucher platform berlaku untuk semua konser di Tixo dan ditanggung oleh biaya layanan platform.</p>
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

type StatusFilter = 'all' | 'active' | 'inactive';

function VoucherList({ filter, search, page, onPage, onNotice }: {
  filter: StatusFilter;
  search: string;
  page: number;
  onPage: (page: number) => void;
  onNotice: (message: string) => void;
}) {
  const isActiveParam = filter === 'all' ? undefined : filter === 'active';
  const { data, status, refresh } = useDashboardData(() =>
    fetchAdminVouchers({ search: search.trim() || undefined, is_active: isActiveParam, page, limit: 10 }),
  );
  const [deleting, setDeleting] = useState<AdminVoucher | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(id: string, work: () => Promise<unknown>, message: string) {
    setBusyId(id);
    setActionError(null);
    try {
      await work();
      onNotice(message);
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Aksi gagal. Coba lagi.');
    } finally {
      setBusyId(null);
    }
  }

  if (!data) {
    return status === 'error' ? (
      <div className="flex flex-wrap items-center gap-3">
        <DashboardNotice error>Daftar voucher gagal dimuat. Pilih Segarkan untuk mencoba lagi.</DashboardNotice>
        <RefreshButton loading={false} refresh={refresh} />
      </div>
    ) : <DashboardNotice>Memuat voucher platform…</DashboardNotice>;
  }

  const vouchers = data.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60">
          <span className="font-mono tabular-nums text-ink">{data.total}</span> voucher platform
        </p>
        <RefreshButton loading={status === 'loading'} refresh={refresh} />
      </div>

      {actionError && <DashboardNotice error>{actionError}</DashboardNotice>}
      {status === 'error' && <DashboardNotice error>Pembaruan gagal. Data terakhir masih ditampilkan.</DashboardNotice>}

      {vouchers.length ? (
        <>
          <ul className="grid gap-4 lg:grid-cols-2">
            {vouchers.map((voucher, index) => (
              <Coupon
                key={voucher.id}
                voucher={voucher}
                index={index}
                busy={busyId === voucher.id}
                onToggle={() => void run(
                  voucher.id,
                  () => setAdminVoucherActive(voucher.id, !voucher.is_active),
                  voucher.is_active ? `Voucher ${voucher.code} dinonaktifkan` : `Voucher ${voucher.code} diaktifkan`,
                )}
                onDelete={() => setDeleting(voucher)}
              />
            ))}
          </ul>

          {data.totalPages > 1 && (
            <nav aria-label="Halaman daftar voucher" className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" className={ghostButton} disabled={page === 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
              <span className="font-mono text-xs tabular-nums text-ink/60">{page} / {data.totalPages}</span>
              <button type="button" className={ghostButton} disabled={page >= data.totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
            </nav>
          )}
        </>
      ) : (
        <section className="rounded-lg border border-ink/10 bg-white px-5 py-12 text-center">
          <p className="font-medium">{search.trim() ? 'Voucher tidak ditemukan' : 'Belum ada voucher platform'}</p>
          <p className="mt-1 text-sm text-ink/60">
            {search.trim() ? 'Ubah kata kunci pencarian atau filter status.' : 'Buat kode promo pertama yang berlaku di semua konser.'}
          </p>
        </section>
      )}

      {deleting && (
        <OrganizerConfirmDialog
          title="Hapus voucher?"
          description={`Kode ${deleting.code} akan dihapus permanen.`}
          action="Hapus"
          busy={busyId === deleting.id}
          onConfirm={() => void run(deleting.id, () => deleteAdminVoucher(deleting.id), `Voucher ${deleting.code} dihapus`).then(() => setDeleting(null))}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

export default function AdminVouchers() {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');

  return (
    <MotionProvider>
      <DashboardFrame>
        <DashboardHeader title="Voucher platform" subtitle="Kode promo global yang berlaku untuk seluruh event di Tixo">
          <label className="sr-only" htmlFor="cari-voucher">Cari kode voucher</label>
          <input
            id="cari-voucher"
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Cari kode voucher"
            className={`${organizerInput} sm:w-48`}
          />
          <div role="group" aria-label="Filter status voucher" className="inline-flex rounded-md border border-ink/10 bg-white p-1">
            {([['all', 'Semua'], ['active', 'Aktif'], ['inactive', 'Nonaktif']] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => { setFilter(key); setPage(1); }}
                className={`min-h-9 cursor-pointer rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze ${filter === key ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setCreating(true)} className={primaryButton}>
            <Plus className="size-4" aria-hidden="true" />Buat voucher
          </button>
        </DashboardHeader>

        {notice && <DashboardNotice>{notice}</DashboardNotice>}

        <VoucherList
          key={`${filter}-${search}-${page}-${version}`}
          filter={filter}
          search={search}
          page={page}
          onPage={setPage}
          onNotice={setNotice}
        />

        {creating && (
          <VoucherForm
            onClose={() => setCreating(false)}
            onSaved={(message) => { setNotice(message); setVersion((v) => v + 1); }}
          />
        )}
      </DashboardFrame>
    </MotionProvider>
  );
}
