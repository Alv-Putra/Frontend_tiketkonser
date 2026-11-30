'use client';

import { useId, useState, type FormEvent } from 'react';
import { useStore } from 'zustand';
import { Check, ExternalLink, FileText, X } from 'lucide-react';
import { DashboardFrame, DashboardHeader, DashboardNotice, DashboardStatus, Panel, RefreshButton, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import OrganizerDialog from '@/components/organizer/OrganizerDialog';
import { eventDocumentLabels } from '@/components/organizer/OrganizerEventDocuments';
import { useDashboardData } from '@/hooks/useDashboardData';
import { reviewSla } from '@/lib/reviewSla';
import { fetchAdminEventDocuments, fetchAdminEvents } from '@/services/dashboardService';
import { createAdminApprovalStore } from '@/stores/adminApprovalStore';
import type { AdminEvent, AdminEventStatus, EventDocumentType } from '@/types/dashboard';

const tabs: [AdminEventStatus, string][] = [['pending_review', 'Menunggu'], ['rejected', 'Ditolak'], ['published', 'Tayang']];
const documentTypes = Object.keys(eventDocumentLabels) as EventDocumentType[];
const day = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' });
const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

const place = (event: AdminEvent) => [event.venue?.name, event.venue?.city?.name].filter(Boolean).join(', ') || 'Venue belum diisi';
// shortcut: backend belum menyimpan waktu pengajuan, jadi updated_at dipakai sebagai perkiraan.
const submittedAt = (event: AdminEvent) => event.updated_at ?? event.created_at;

function SlaLabel({ event }: { event: AdminEvent }) {
  const sla = reviewSla(submittedAt(event));
  return (
    <span className={`font-mono text-xs tabular-nums ${sla.overdue ? 'text-blaze' : 'text-ink/45'}`}>
      {sla.overdue ? 'Lewat batas review' : `Sisa ${sla.hoursLeft} jam`}
    </span>
  );
}

function RejectDialog({ title, busy, error, onSubmit, onClose }: {
  title: string;
  busy: boolean;
  error: string | null;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(reason.trim());
  };

  return (
    <OrganizerDialog title="Tolak event" onClose={onClose} busy={busy} error={error} className="max-w-md">
      <form onSubmit={submit} className="p-6">
        <h2 className="font-display text-lg font-semibold">Tolak event</h2>
        <p className="mt-1 text-sm text-ink/60">{title} dikembalikan ke organizer bersama alasanmu</p>
        <label htmlFor={id} className="mt-5 block text-sm font-medium">Alasan penolakan</label>
        <textarea
          id={id}
          required
          rows={4}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder="Mis. izin keramaian sudah kedaluwarsa"
          className="mt-2 w-full rounded-md border border-ink/15 bg-white p-3 text-sm text-ink placeholder:text-ink/45 focus-visible:outline-2 focus-visible:outline-blaze"
        />
        {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-ink">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={ghostButton}>Batal</button>
          <button type="submit" disabled={busy} className={primaryButton}>{busy ? 'Memproses…' : 'Tolak event'}</button>
        </div>
      </form>
    </OrganizerDialog>
  );
}

function EventReview({ event, onDone }: { event: AdminEvent; onDone: (message: string) => void }) {
  const documents = useDashboardData(() => fetchAdminEventDocuments(event.id));
  const [store] = useState(createAdminApprovalStore);
  const { busy, error, approve, reject, clearError } = useStore(store);
  const [rejecting, setRejecting] = useState(false);
  const pending = event.status === 'pending_review';
  const organizerVerified = event.organizer.status === 'verified';
  const documentsComplete = event._count.documents >= documentTypes.length;
  const blocker = !organizerVerified ? 'Organizer belum terverifikasi' : !documentsComplete ? 'Berkas verifikasi belum lengkap' : null;
  const uploaded = new Map((documents.data ?? []).map((document) => [document.type, document]));

  const runApprove = async () => {
    if (await approve(event.id)) onDone(`${event.title} disetujui dan tayang`);
  };
  const runReject = async (reason: string) => {
    if (await reject(event.id, reason)) onDone(`${event.title} ditolak dan dikembalikan ke organizer`);
  };

  return (
    <Panel className="space-y-5 lg:sticky lg:top-0">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="min-w-0 wrap-break-word font-display text-xl font-semibold">{event.title}</h2>
          {pending && <SlaLabel event={event} />}
        </div>
        <p className="mt-1 text-sm text-ink/60">{event.organizer.company_name}</p>
      </div>

      <dl className="grid gap-2 text-sm">
        {[
          ['Jadwal', day.format(new Date(event.start_at))],
          ['Lokasi', place(event)],
          ['Kategori', event.category?.name ?? '-'],
          ['Diperbarui', dateTime.format(new Date(submittedAt(event)))],
          ['Kelas tiket', String(event._count.ticketTypes)],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-ink/60">{label}</dt>
            <dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4">
          <dt className="text-ink/60">Organizer</dt>
          <dd><DashboardStatus label={organizerVerified ? 'Terverifikasi' : 'Belum terverifikasi'} tone={organizerVerified ? 'positive' : 'warning'} /></dd>
        </div>
      </dl>

      {event.status === 'rejected' && event.rejected_reason && (
        <DashboardNotice>Alasan penolakan: {event.rejected_reason}</DashboardNotice>
      )}

      <section aria-labelledby={`berkas-${event.id}`}>
        <h3 id={`berkas-${event.id}`} className="flex items-baseline justify-between text-sm font-medium">
          Berkas verifikasi
          <span className="font-mono text-xs tabular-nums text-ink/60">{event._count.documents}/{documentTypes.length}</span>
        </h3>
        {documents.status === 'error' && <p role="alert" className="mt-2 text-sm text-ink/60">Berkas gagal dimuat</p>}
        <ul className="mt-2 divide-y divide-ink/10 rounded-md border border-ink/10">
          {documentTypes.map((type) => {
            const document = uploaded.get(type);
            return (
              <li key={type} className="flex min-h-11 items-center gap-2.5 px-3 py-2 text-sm">
                <FileText aria-hidden="true" strokeWidth={1.5} className={`size-4 shrink-0 ${document ? 'text-ink' : 'text-ink/25'}`} />
                <span className={`min-w-0 flex-1 ${document ? '' : 'text-ink/45'}`}>{eventDocumentLabels[type].label}</span>
                {document ? (
                  <a href={document.url} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-blaze">
                    Buka<ExternalLink aria-hidden="true" strokeWidth={1.5} className="size-3.5" /><span className="sr-only"> {eventDocumentLabels[type].label}</span>
                  </a>
                ) : (
                  <span className="shrink-0 font-mono text-xs text-ink/45">{documents.status === 'loading' && !documents.data ? '…' : 'Belum ada'}</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {pending && (
        <div className="space-y-3">
          {error && !rejecting && <DashboardNotice error>{error}</DashboardNotice>}
          {blocker && <p className="text-sm text-ink/60">{blocker}, jadi event belum bisa disetujui</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={runApprove} disabled={busy || Boolean(blocker)} className={`${primaryButton} flex-1`}>
              <Check aria-hidden="true" className="size-4" />{busy && !rejecting ? 'Memproses…' : 'Setujui'}
            </button>
            <button type="button" onClick={() => { clearError(); setRejecting(true); }} disabled={busy} className={`${ghostButton} flex-1`}>
              <X aria-hidden="true" className="size-4" />Tolak
            </button>
          </div>
        </div>
      )}

      {rejecting && (
        <RejectDialog
          title={event.title}
          busy={busy}
          error={error}
          onSubmit={runReject}
          onClose={() => { clearError(); setRejecting(false); }}
        />
      )}
    </Panel>
  );
}

function ApprovalQueue({ status, page, onPage, onDone }: {
  status: AdminEventStatus;
  page: number;
  onPage: (page: number) => void;
  onDone: (message: string) => void;
}) {
  const { data, status: loadStatus, refresh } = useDashboardData(() => fetchAdminEvents(status, page));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const events = data?.data ?? [];
  const selected = events.find(({ id }) => id === selectedId) ?? events[0];
  const label = tabs.find(([key]) => key === status)[1].toLowerCase();

  if (!data) {
    return loadStatus === 'error' ? (
      <div className="flex flex-wrap items-center gap-3">
        <DashboardNotice error>Daftar event gagal dimuat</DashboardNotice>
        <RefreshButton loading={false} refresh={refresh} />
      </div>
    ) : <DashboardNotice>Memuat daftar event…</DashboardNotice>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60"><span className="font-mono tabular-nums text-ink">{data.total}</span> event {label}</p>
        <RefreshButton loading={loadStatus === 'loading'} refresh={refresh} />
      </div>
      {loadStatus === 'error' && <DashboardNotice error>Pembaruan gagal. Data terakhir masih ditampilkan.</DashboardNotice>}

      {events.length ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <section className="min-w-0 rounded-lg border border-ink/10 bg-white p-2">
            <ul aria-label={`Event ${label}`} className="space-y-1">
              {events.map((event) => {
                const active = event.id === selected?.id;
                return (
                  <li key={event.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedId(event.id)}
                      className={`flex w-full flex-col gap-1 rounded-md px-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blaze ${active ? 'bg-paper ring-1 ring-inset ring-ink/10' : 'hover:bg-ink/5'}`}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0 wrap-break-word font-medium">{event.title}</span>
                        {status === 'pending_review' && <SlaLabel event={event} />}
                      </span>
                      <span className="text-sm text-ink/60">{event.organizer.company_name} · {place(event)}</span>
                      <span className="font-mono text-xs tabular-nums text-ink/45">
                        {day.format(new Date(event.start_at))} · berkas {event._count.documents}/{documentTypes.length} · {event._count.ticketTypes} kelas tiket
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {data.totalPages > 1 && (
              <nav aria-label="Halaman daftar event" className="mt-2 flex items-center justify-between gap-2 border-t border-ink/10 px-1 pt-2">
                <button type="button" className={ghostButton} disabled={page === 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
                <span className="font-mono text-xs tabular-nums text-ink/60">{page} / {data.totalPages}</span>
                <button type="button" className={ghostButton} disabled={page >= data.totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
              </nav>
            )}
          </section>
          {selected && <EventReview key={selected.id} event={selected} onDone={onDone} />}
        </div>
      ) : (
        <section className="rounded-lg border border-ink/10 bg-white px-5 py-12 text-center">
          <p className="font-medium">{status === 'pending_review' ? 'Tidak ada pengajuan yang menunggu' : `Belum ada event ${label}`}</p>
          <p className="mt-1 text-sm text-ink/60">Pengajuan baru dari organizer muncul di sini</p>
        </section>
      )}
    </div>
  );
}

export default function AdminApprovals() {
  const [status, setStatus] = useState<AdminEventStatus>('pending_review');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState('');

  const choose = (next: AdminEventStatus) => {
    setStatus(next);
    setPage(1);
    setMessage('');
  };

  return (
    <DashboardFrame>
      <DashboardHeader title="Persetujuan event" subtitle="Periksa detail dan lima berkas verifikasi sebelum event tayang">
        <div role="group" aria-label="Status event" className="inline-flex rounded-md border border-ink/10 bg-white p-1">
          {tabs.map(([key, text]) => (
            <button
              key={key}
              type="button"
              aria-pressed={status === key}
              onClick={() => choose(key)}
              className={`min-h-9 cursor-pointer rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze ${status === key ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink'}`}
            >
              {text}
            </button>
          ))}
        </div>
      </DashboardHeader>
      {message && <DashboardNotice>{message}</DashboardNotice>}
      <ApprovalQueue
        key={`${status}-${page}-${version}`}
        status={status}
        page={page}
        onPage={setPage}
        onDone={(text) => { setMessage(text); setVersion((value) => value + 1); }}
      />
    </DashboardFrame>
  );
}
