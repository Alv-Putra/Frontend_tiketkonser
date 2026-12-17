'use client';

import { useState } from 'react';
import { Eye, X } from 'lucide-react';
import { DashboardFrame, DashboardHeader, DashboardNotice, DashboardStatus, Panel, RefreshButton, ghostButton } from '@/components/workspace/DashboardKit';
import OrganizerDialog from '@/components/organizer/OrganizerDialog';
import { organizerInput } from '@/components/organizer/OrganizerField';
import Select from '@/components/ui/Select';
import { useDashboardData } from '@/hooks/useDashboardData';
import { fetchAdminActivityLogs, fetchAdminAuditLogs } from '@/services/dashboardService';
import type { AdminAuditAction, AdminAuditLog } from '@/types/dashboard';

type LogTab = 'audit' | 'activity';

const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const actionMeta: Record<AdminAuditAction, { label: string; tone: 'positive' | 'warning' | 'danger' }> = {
  create: { label: 'Tambah', tone: 'positive' },
  update: { label: 'Ubah', tone: 'warning' },
  delete: { label: 'Hapus', tone: 'danger' },
};

function AuditDetailDialog({ log, onClose }: { log: AdminAuditLog; onClose: () => void }) {
  const meta = actionMeta[log.action];
  return (
    <OrganizerDialog title="Detail audit log" onClose={onClose} className="max-w-2xl">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-ink">Detail perubahan data</h2>
            <p className="mt-0.5 font-mono text-xs text-ink/60">
              {log.table_name}{log.record_id ? ` #${log.record_id}` : ''} · {dateTime.format(new Date(log.created_at))} WIB
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className={ghostButton}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink/60">Aktor</dt>
            <dd className="font-medium wrap-anywhere">{log.user?.email ?? 'Sistem'}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink/60">Aksi</dt>
            <dd className="mt-0.5"><DashboardStatus label={meta.label} tone={meta.tone} /></dd>
          </div>
          {log.ip_address && (
            <div>
              <dt className="text-xs text-ink/60">Alamat IP</dt>
              <dd className="font-mono text-xs">{log.ip_address}</dd>
            </div>
          )}
          {log.user_agent && (
            <div>
              <dt className="text-xs text-ink/60">Perangkat</dt>
              <dd className="truncate text-xs text-ink/70">{log.user_agent}</dd>
            </div>
          )}
        </dl>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-md border border-ink/10 bg-paper p-3">
            <h3 className="text-xs font-bold text-ink/70">Data sebelumnya</h3>
            <pre className="mt-2 max-h-60 overflow-auto font-mono text-xs text-ink">
              {log.old_data ? JSON.stringify(log.old_data, null, 2) : 'Tidak ada'}
            </pre>
          </div>
          <div className="min-w-0 rounded-md border border-ink/10 bg-paper p-3">
            <h3 className="text-xs font-bold text-ink/70">Data baru</h3>
            <pre className="mt-2 max-h-60 overflow-auto font-mono text-xs text-ink">
              {log.new_data ? JSON.stringify(log.new_data, null, 2) : 'Tidak ada'}
            </pre>
          </div>
        </div>
      </div>
    </OrganizerDialog>
  );
}

function AuditTable({ action, tableName, startDate, endDate, page, onPage }: {
  action: string;
  tableName: string;
  startDate: string;
  endDate: string;
  page: number;
  onPage: (page: number) => void;
}) {
  const { data, status, refresh } = useDashboardData(() =>
    fetchAdminAuditLogs({
      action: (action || undefined) as AdminAuditAction | undefined,
      table_name: tableName.trim() || undefined,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      page,
      limit: 20,
    }),
  );
  const [detail, setDetail] = useState<AdminAuditLog | null>(null);

  if (!data) {
    return status === 'error' ? (
      <div className="flex flex-wrap items-center gap-3">
        <DashboardNotice error>Audit log gagal dimuat. Periksa rentang tanggal atau muat ulang.</DashboardNotice>
        <RefreshButton loading={false} refresh={refresh} />
      </div>
    ) : <DashboardNotice>Memuat audit log…</DashboardNotice>;
  }

  return (
    <Panel className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60">
          <span className="font-mono tabular-nums text-ink">{data.total}</span> catatan perubahan data
        </p>
        <RefreshButton loading={status === 'loading'} refresh={refresh} />
      </div>

      {status === 'error' && <DashboardNotice error>Pembaruan gagal. Data terakhir masih ditampilkan.</DashboardNotice>}

      {data.data.length ? (
        <>
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs text-ink/55">
                  <th scope="col" className="px-1 pb-2 font-medium">Waktu (WIB)</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Aktor</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Aksi</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Tabel</th>
                  <th scope="col" className="px-1 pb-2 font-medium">ID data</th>
                  <th scope="col" className="px-1 pb-2 text-right font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {data.data.map((log) => {
                  const meta = actionMeta[log.action] ?? { label: log.action, tone: 'neutral' as const };
                  return (
                    <tr key={log.id} className="transition-colors hover:bg-paper">
                      <td className="px-1 py-3 font-mono text-xs tabular-nums text-ink/65">{dateTime.format(new Date(log.created_at))}</td>
                      <td className="max-w-52 truncate px-1 py-3">{log.user?.email ?? 'Sistem'}</td>
                      <td className="px-1 py-3"><DashboardStatus label={meta.label} tone={meta.tone} /></td>
                      <td className="px-1 py-3 font-mono text-xs">{log.table_name}</td>
                      <td className="px-1 py-3 font-mono text-xs text-ink/60">{log.record_id ?? '-'}</td>
                      <td className="px-1 py-2 text-right">
                        <button type="button" onClick={() => setDetail(log)} className={`${ghostButton} min-h-9 px-3 py-1 text-xs`}>
                          <Eye className="size-3.5" aria-hidden="true" />Lihat
                          <span className="sr-only"> perubahan {log.table_name}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <nav aria-label="Halaman audit log" className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3">
              <button type="button" className={ghostButton} disabled={page === 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
              <span className="font-mono text-xs tabular-nums text-ink/60">{page} / {data.totalPages}</span>
              <button type="button" className={ghostButton} disabled={page >= data.totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
            </nav>
          )}
        </>
      ) : (
        <p className="py-10 text-center text-sm text-ink/60">Belum ada audit log yang sesuai dengan filter.</p>
      )}

      {detail && <AuditDetailDialog log={detail} onClose={() => setDetail(null)} />}
    </Panel>
  );
}

function ActivityTable({ page, onPage }: { page: number; onPage: (page: number) => void }) {
  const { data, status, refresh } = useDashboardData(() => fetchAdminActivityLogs({ page, limit: 20 }));

  if (!data) {
    return status === 'error' ? (
      <div className="flex flex-wrap items-center gap-3">
        <DashboardNotice error>Log aktivitas gagal dimuat. Pilih Segarkan untuk mencoba lagi.</DashboardNotice>
        <RefreshButton loading={false} refresh={refresh} />
      </div>
    ) : <DashboardNotice>Memuat log aktivitas…</DashboardNotice>;
  }

  return (
    <Panel className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60">
          <span className="font-mono tabular-nums text-ink">{data.total}</span> catatan aktivitas pengguna
        </p>
        <RefreshButton loading={status === 'loading'} refresh={refresh} />
      </div>

      {status === 'error' && <DashboardNotice error>Pembaruan gagal. Data terakhir masih ditampilkan.</DashboardNotice>}

      {data.data.length ? (
        <>
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs text-ink/55">
                  <th scope="col" className="px-1 pb-2 font-medium">Waktu (WIB)</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Pengguna</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Aktivitas</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Referensi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {data.data.map((log) => (
                  <tr key={log.id} className="transition-colors hover:bg-paper">
                    <td className="px-1 py-3 font-mono text-xs tabular-nums text-ink/65">{dateTime.format(new Date(log.created_at))}</td>
                    <td className="max-w-52 truncate px-1 py-3">{log.user?.email ?? 'Sistem'}</td>
                    <td className="px-1 py-3 font-medium">{log.activity}</td>
                    <td className="px-1 py-3 font-mono text-xs text-ink/60">
                      {log.reference_type ? `${log.reference_type}${log.reference_id ? ` #${log.reference_id}` : ''}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <nav aria-label="Halaman log aktivitas" className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3">
              <button type="button" className={ghostButton} disabled={page === 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
              <span className="font-mono text-xs tabular-nums text-ink/60">{page} / {data.totalPages}</span>
              <button type="button" className={ghostButton} disabled={page >= data.totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
            </nav>
          )}
        </>
      ) : (
        <p className="py-10 text-center text-sm text-ink/60">Belum ada catatan aktivitas pengguna.</p>
      )}
    </Panel>
  );
}

export default function AdminAuditLogs() {
  const [tab, setTab] = useState<LogTab>('audit');
  const [action, setAction] = useState('');
  const [tableName, setTableName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [activityPage, setActivityPage] = useState(1);

  return (
    <DashboardFrame>
      <DashboardHeader title="Audit log" subtitle="Riwayat perubahan data admin dan aktivitas pengguna di platform">
        <div role="group" aria-label="Jenis log" className="inline-flex rounded-md border border-ink/10 bg-white p-1">
          {([['audit', 'Perubahan data'], ['activity', 'Aktivitas pengguna']] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={`min-h-9 cursor-pointer rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze ${tab === key ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </DashboardHeader>

      {tab === 'audit' && (
        <>
          <Panel>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="filter-aksi" className="mb-1 block text-xs font-bold text-ink">Aksi</label>
                <Select
                  id="filter-aksi"
                  variant="field"
                  value={action}
                  onChange={(value) => { setAction(value); setAuditPage(1); }}
                  options={[
                    { value: '', label: 'Semua aksi' },
                    { value: 'create', label: 'Tambah (create)' },
                    { value: 'update', label: 'Ubah (update)' },
                    { value: 'delete', label: 'Hapus (delete)' },
                  ]}
                />
              </div>
              <div>
                <label htmlFor="filter-tabel" className="mb-1 block text-xs font-bold text-ink">Nama tabel</label>
                <input
                  id="filter-tabel"
                  type="search"
                  value={tableName}
                  onChange={(e) => { setTableName(e.target.value); setAuditPage(1); }}
                  placeholder="Mis. events, users"
                  className={organizerInput}
                />
              </div>
              <div>
                <label htmlFor="filter-mulai" className="mb-1 block text-xs font-bold text-ink">Dari tanggal</label>
                <input
                  id="filter-mulai"
                  type="date"
                  value={startDate}
                  onChange={(e) => { setStartDate(e.target.value); setAuditPage(1); }}
                  className={organizerInput}
                />
              </div>
              <div>
                <label htmlFor="filter-selesai" className="mb-1 block text-xs font-bold text-ink">Sampai tanggal</label>
                <input
                  id="filter-selesai"
                  type="date"
                  value={endDate}
                  onChange={(e) => { setEndDate(e.target.value); setAuditPage(1); }}
                  className={organizerInput}
                />
              </div>
            </div>
          </Panel>
          <AuditTable
            key={`${action}-${tableName}-${startDate}-${endDate}-${auditPage}`}
            action={action}
            tableName={tableName}
            startDate={startDate}
            endDate={endDate}
            page={auditPage}
            onPage={setAuditPage}
          />
        </>
      )}

      {tab === 'activity' && <ActivityTable key={activityPage} page={activityPage} onPage={setActivityPage} />}
    </DashboardFrame>
  );
}
