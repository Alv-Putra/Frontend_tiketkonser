'use client';

import { useState } from 'react';
import { Check, ExternalLink, FileText, ShieldAlert, X } from 'lucide-react';
import { DashboardFrame, DashboardHeader, DashboardNotice, DashboardStatus, Panel, RefreshButton, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import OrganizerDialog from '@/components/organizer/OrganizerDialog';
import { organizerInput } from '@/components/organizer/OrganizerField';
import { useDashboardData } from '@/hooks/useDashboardData';
import { fetchAdminOrganizerDocuments, fetchAdminOrganizers, updateAdminOrganizerStatus } from '@/services/dashboardService';
import type { AdminOrganizer, AdminOrganizerStatus, OrganizerDocumentType } from '@/types/dashboard';

const tabs: [AdminOrganizerStatus, string][] = [
  ['pending', 'Menunggu'],
  ['verified', 'Terverifikasi'],
  ['rejected', 'Ditolak'],
  ['suspended', 'Ditangguhkan'],
];

const statusMeta: Record<AdminOrganizerStatus, { label: string; tone: 'positive' | 'warning' | 'danger' | 'neutral' }> = {
  pending: { label: 'Menunggu verifikasi', tone: 'warning' },
  verified: { label: 'Terverifikasi', tone: 'positive' },
  rejected: { label: 'Ditolak', tone: 'danger' },
  suspended: { label: 'Ditangguhkan', tone: 'neutral' },
};

const documentLabels: Record<OrganizerDocumentType, string> = {
  business_entity: 'Akta badan usaha',
  nib: 'NIB',
  npwp: 'NPWP perusahaan',
  pic_ktp: 'KTP penanggung jawab',
};

const documentTypes = Object.keys(documentLabels) as OrganizerDocumentType[];
const day = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' });

function StatusConfirmDialog({ title, description, actionLabel, danger, busy, onConfirm, onClose }: {
  title: string;
  description: string;
  actionLabel: string;
  danger?: boolean;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const confirmClass = danger
    ? primaryButton.replace('bg-blaze', 'bg-ink').replace('text-ink', 'text-white').replace('hover:bg-tangerine', 'hover:bg-ink/85')
    : primaryButton;
  return (
    <OrganizerDialog title={title} onClose={onClose} busy={busy} className="max-w-sm">
      <div className="p-6">
        <ShieldAlert className={`mb-3 size-5 ${danger ? 'text-status-danger-bg' : 'text-blaze'}`} aria-hidden="true" />
        <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
        <p className="mt-1.5 text-sm text-ink/65">{description}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={ghostButton}>Batal</button>
          <button type="button" onClick={onConfirm} disabled={busy} className={confirmClass}>
            {busy ? 'Memproses…' : actionLabel}
          </button>
        </div>
      </div>
    </OrganizerDialog>
  );
}

function OrganizerReview({ organizer, onDone }: { organizer: AdminOrganizer; onDone: (message: string) => void }) {
  const documents = useDashboardData(() => fetchAdminOrganizerDocuments(organizer.id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<AdminOrganizerStatus | null>(null);

  const uploaded = new Map((documents.data ?? []).map((doc) => [doc.type, doc]));
  const docsReady = (documents.data?.length ?? 0) >= documentTypes.length;
  const meta = statusMeta[organizer.status];
  const ownerName = organizer.owner.userProfiles?.[0]?.full_name || organizer.owner.email;

  async function applyStatus(nextStatus: AdminOrganizerStatus) {
    setBusy(true);
    setError(null);
    try {
      await updateAdminOrganizerStatus(organizer.id, nextStatus);
      setConfirmAction(null);
      const messages: Record<AdminOrganizerStatus, string> = {
        verified: `${organizer.company_name} berhasil diverifikasi`,
        rejected: `Pengajuan ${organizer.company_name} ditolak`,
        suspended: `Akun ${organizer.company_name} ditangguhkan`,
        pending: `Status ${organizer.company_name} dikembalikan ke menunggu`,
      };
      onDone(messages[nextStatus]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status organizer.');
      setConfirmAction(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="space-y-5 lg:sticky lg:top-0">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="min-w-0 wrap-break-word font-display text-xl font-semibold">{organizer.company_name}</h2>
          <DashboardStatus label={meta.label} tone={meta.tone} />
        </div>
        <p className="mt-1 font-mono text-xs text-ink/60">tixo.id/{organizer.slug}</p>
      </div>

      <dl className="grid gap-2 text-sm">
        {[
          ['Pemilik akun', ownerName],
          ['Email akun', organizer.owner.email],
          ['Email kontak', organizer.email ?? '-'],
          ['Telepon', organizer.phone ?? '-'],
          ['Website', organizer.website ?? '-'],
          ['Alamat', organizer.address ?? '-'],
          ['Total event', String(organizer._count.events)],
          ['Terdaftar', day.format(new Date(organizer.created_at))],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="shrink-0 text-ink/60">{label}</dt>
            <dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>

      {organizer.description && (
        <div className="rounded-md bg-paper p-3 text-sm text-ink/75">{organizer.description}</div>
      )}

      <section aria-labelledby={`berkas-org-${organizer.id}`}>
        <h3 id={`berkas-org-${organizer.id}`} className="flex items-baseline justify-between text-sm font-medium">
          Berkas legalitas
          <span className="font-mono text-xs tabular-nums text-ink/60">{documents.data?.length ?? 0}/{documentTypes.length}</span>
        </h3>
        {documents.status === 'error' && <p role="alert" className="mt-2 text-sm text-ink/60">Berkas gagal dimuat. Muat ulang untuk memeriksa.</p>}
        <ul className="mt-2 divide-y divide-ink/10 rounded-md border border-ink/10">
          {documentTypes.map((type) => {
            const doc = uploaded.get(type);
            return (
              <li key={type} className="flex min-h-11 items-center gap-2.5 px-3 py-2 text-sm">
                <FileText aria-hidden="true" strokeWidth={1.5} className={`size-4 shrink-0 ${doc ? 'text-ink' : 'text-ink/25'}`} />
                <span className={`min-w-0 flex-1 ${doc ? '' : 'text-ink/45'}`}>{documentLabels[type]}</span>
                {doc ? (
                  <a href={doc.url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-blaze">
                    Buka<ExternalLink aria-hidden="true" strokeWidth={1.5} className="size-3.5" /><span className="sr-only"> {documentLabels[type]}</span>
                  </a>
                ) : (
                  <span className="shrink-0 font-mono text-xs text-ink/45">{documents.status === 'loading' && !documents.data ? '…' : 'Belum ada'}</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {error && <DashboardNotice error>{error}</DashboardNotice>}

      {organizer.status !== 'verified' && !docsReady && documents.status === 'ready' && (
        <p className="text-sm text-ink/60">Keempat berkas legalitas wajib lengkap sebelum organizer dapat diverifikasi.</p>
      )}

      <div className="flex flex-wrap gap-2">
        {organizer.status !== 'verified' && (
          <button
            type="button"
            disabled={busy || !docsReady}
            onClick={() => void applyStatus('verified')}
            className={`${primaryButton} flex-1`}
          >
            <Check aria-hidden="true" className="size-4" />
            {busy ? 'Memproses…' : organizer.status === 'pending' ? 'Verifikasi' : 'Aktifkan kembali'}
          </button>
        )}
        {organizer.status === 'pending' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmAction('rejected')}
            className={`${ghostButton} flex-1`}
          >
            <X aria-hidden="true" className="size-4" />Tolak
          </button>
        )}
        {organizer.status === 'verified' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmAction('suspended')}
            className={`${ghostButton} flex-1`}
          >
            Tangguhkan akun
          </button>
        )}
      </div>

      {confirmAction === 'rejected' && (
        <StatusConfirmDialog
          title="Tolak pengajuan organizer?"
          description={`${organizer.company_name} akan ditandai ditolak dan tidak dapat membuat event sebelum diverifikasi ulang.`}
          actionLabel="Tolak"
          danger
          busy={busy}
          onConfirm={() => void applyStatus('rejected')}
          onClose={() => setConfirmAction(null)}
        />
      )}
      {confirmAction === 'suspended' && (
        <StatusConfirmDialog
          title="Tangguhkan organizer?"
          description={`${organizer.company_name} tidak akan bisa mengelola atau mengajukan event baru selama ditangguhkan.`}
          actionLabel="Tangguhkan"
          danger
          busy={busy}
          onConfirm={() => void applyStatus('suspended')}
          onClose={() => setConfirmAction(null)}
        />
      )}
    </Panel>
  );
}

function OrganizerQueue({ status, search, page, onPage, onDone }: {
  status: AdminOrganizerStatus;
  search: string;
  page: number;
  onPage: (page: number) => void;
  onDone: (message: string) => void;
}) {
  const { data, status: loadStatus, refresh } = useDashboardData(() =>
    fetchAdminOrganizers({ status, search: search.trim() || undefined, page, limit: 10 }),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const organizers = data?.data ?? [];
  const selected = organizers.find(({ id }) => id === selectedId) ?? organizers[0];
  const tabLabel = tabs.find(([key]) => key === status)?.[1].toLowerCase() ?? '';

  if (!data) {
    return loadStatus === 'error' ? (
      <div className="flex flex-wrap items-center gap-3">
        <DashboardNotice error>Daftar organizer gagal dimuat. Periksa koneksi server lalu segarkan.</DashboardNotice>
        <RefreshButton loading={false} refresh={refresh} />
      </div>
    ) : <DashboardNotice>Memuat daftar organizer…</DashboardNotice>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60">
          <span className="font-mono tabular-nums text-ink">{data.total}</span> organizer {tabLabel}
        </p>
        <RefreshButton loading={loadStatus === 'loading'} refresh={refresh} />
      </div>
      {loadStatus === 'error' && <DashboardNotice error>Pembaruan gagal. Data terakhir masih ditampilkan.</DashboardNotice>}

      {organizers.length ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <section className="min-w-0 rounded-lg border border-ink/10 bg-white p-2">
            <ul aria-label={`Organizer ${tabLabel}`} className="space-y-1">
              {organizers.map((org) => {
                const active = org.id === selected?.id;
                return (
                  <li key={org.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedId(org.id)}
                      className={`flex min-h-11 w-full flex-col gap-1 rounded-md px-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blaze ${active ? 'bg-paper ring-1 ring-inset ring-ink/10' : 'hover:bg-ink/5'}`}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0 wrap-break-word font-medium">{org.company_name}</span>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-ink/45">{org._count.events} event</span>
                      </span>
                      <span className="text-sm text-ink/60">{org.owner.email}</span>
                      <span className="font-mono text-xs tabular-nums text-ink/45">
                        Daftar {day.format(new Date(org.created_at))}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {data.totalPages > 1 && (
              <nav aria-label="Halaman daftar organizer" className="mt-2 flex items-center justify-between gap-2 border-t border-ink/10 px-1 pt-2">
                <button type="button" className={ghostButton} disabled={page === 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
                <span className="font-mono text-xs tabular-nums text-ink/60">{page} / {data.totalPages}</span>
                <button type="button" className={ghostButton} disabled={page >= data.totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
              </nav>
            )}
          </section>
          {selected && <OrganizerReview key={selected.id} organizer={selected} onDone={onDone} />}
        </div>
      ) : (
        <section className="rounded-lg border border-ink/10 bg-white px-5 py-12 text-center">
          <p className="font-medium">
            {search.trim() ? 'Tidak ada organizer yang cocok dengan pencarian' : `Tidak ada organizer ${tabLabel}`}
          </p>
          <p className="mt-1 text-sm text-ink/60">
            {search.trim() ? 'Ubah kata kunci pencarian atau pilih tab status lain.' : 'Pendaftar organizer baru akan muncul di antrean ini.'}
          </p>
        </section>
      )}
    </div>
  );
}

export default function AdminOrganizers() {
  const [status, setStatus] = useState<AdminOrganizerStatus>('pending');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState('');

  const choose = (next: AdminOrganizerStatus) => {
    setStatus(next);
    setPage(1);
    setMessage('');
  };

  return (
    <DashboardFrame>
      <DashboardHeader title="Verifikasi organizer" subtitle="Periksa profil perusahaan dan empat berkas legalitas sebelum organizer diizinkan membuat event">
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <label className="sr-only" htmlFor="cari-organizer">Cari organizer</label>
          <input
            id="cari-organizer"
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Cari perusahaan atau email"
            className={`${organizerInput} sm:w-56`}
          />
          <div role="group" aria-label="Status organizer" className="inline-flex flex-wrap rounded-md border border-ink/10 bg-white p-1">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={status === key}
                onClick={() => choose(key)}
                className={`min-h-9 cursor-pointer rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze ${status === key ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </DashboardHeader>
      {message && <DashboardNotice>{message}</DashboardNotice>}
      <OrganizerQueue
        key={`${status}-${search}-${page}-${version}`}
        status={status}
        search={search}
        page={page}
        onPage={setPage}
        onDone={(text) => { setMessage(text); setVersion((value) => value + 1); }}
      />
    </DashboardFrame>
  );
}
