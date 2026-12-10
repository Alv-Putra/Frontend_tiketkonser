'use client';

import { useEffect, useState } from 'react';
import { DashboardFrame, DashboardHeader, DashboardStatus, MetricGrid, Panel, PanelHead, RefreshButton, ghostButton } from '@/components/workspace/DashboardKit';
import { organizerInput } from '@/components/organizer/OrganizerField';
import useMonitoringStore from '@/stores/monitoringStore';

const roles: [string, string][] = [['Semua', 'Semua peran'], ['Admin', 'Admin'], ['Organizer', 'Organizer'], ['Customer', 'Customer']];

export default function AdminUsersPage() {
  const users = useMonitoringStore((state) => state.users);
  const fetchUserData = useMonitoringStore((state) => state.fetchUserData);
  const updateUserStatus = useMonitoringStore((state) => state.updateUserStatus);

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('Semua');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchUserData({ role }).catch(() => {}).finally(() => setLoading(false));
  }, [fetchUserData, role]);

  const refresh = () => {
    setLoading(true);
    fetchUserData({ role }).catch(() => {}).finally(() => setLoading(false));
  };

  const query = search.trim().toLowerCase();
  const shown = users.filter((u) => !query || `${u.name} ${u.email}`.toLowerCase().includes(query));
  const count = (name: string) => users.filter((u) => u.role === name).length;

  const toggle = async (user: (typeof users)[number]) => {
    setUpdatingId(user.id);
    setActionError('');
    try {
      await updateUserStatus(user.public_id || user.id, user.status !== 'Aktif');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Gagal memperbarui status pengguna');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <DashboardFrame>
      <DashboardHeader title="Pengguna" subtitle="Akun terdaftar, peran, dan status akses">
        <RefreshButton loading={loading} refresh={refresh} />
      </DashboardHeader>

      <MetricGrid items={[
        { label: 'Akun ditampilkan', value: users.length },
        { label: 'Admin', value: count('Admin') },
        { label: 'Organizer', value: count('Organizer') },
        { label: 'Customer', value: count('Customer') },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <PanelHead title="Daftar pengguna" subtitle={`${shown.length} akun`} />
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="sr-only" htmlFor="cari-pengguna">Cari pengguna</label>
            <input id="cari-pengguna" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau email" className={`${organizerInput} sm:w-64`} />
            <label className="sr-only" htmlFor="filter-peran">Peran</label>
            <select id="filter-peran" value={role} onChange={(e) => { setLoading(true); setRole(e.target.value); }} className={`${organizerInput} sm:w-40`}>
              {roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>

        {actionError && <p role="alert" className="mb-3 text-sm text-ink">{actionError}</p>}

        {shown.length ? (
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs text-ink/55">
                  <th scope="col" className="px-1 pb-2 font-medium">Nama</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Email</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Peran</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Status</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Terdaftar</th>
                  <th scope="col" className="px-1 pb-2 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {shown.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-paper">
                    <td className="px-1 py-3 font-medium">{u.name}</td>
                    <td className="max-w-56 truncate px-1 py-3 text-ink/65">{u.email}</td>
                    <td className="px-1 py-3">{u.role}</td>
                    <td className="px-1 py-3"><DashboardStatus label={u.status} tone={u.status === 'Aktif' ? 'positive' : 'neutral'} /></td>
                    <td className="px-1 py-3 text-ink/65">{u.registered}</td>
                    <td className="px-1 py-2 text-right">
                      <button type="button" onClick={() => toggle(u)} disabled={updatingId === u.id} className={`${ghostButton} min-h-9 px-3 py-1`}>
                        {updatingId === u.id ? 'Menyimpan…' : u.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                        <span className="sr-only"> {u.name}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-ink/60">{loading ? 'Memuat pengguna…' : 'Tidak ada pengguna yang cocok'}</p>
        )}
      </Panel>
    </DashboardFrame>
  );
}
