'use client';

import { useEffect, useState } from 'react';
import { DashboardFrame, DashboardHeader, DashboardStatus, MetricGrid, Panel, PanelHead, RefreshButton } from '@/components/workspace/DashboardKit';
import { organizerInput } from '@/components/organizer/OrganizerField';
import { formatCurrency } from '@/lib/formatters';
import useMonitoringStore from '@/stores/monitoringStore';

const tabs = ['Semua', 'Lunas', 'Tertunda', 'Dibatalkan'] as const;
const tone = { Lunas: 'positive', Tertunda: 'warning', Dibatalkan: 'neutral' } as const;

export default function AdminOrdersPage() {
  const orders = useMonitoringStore((state) => state.orders);
  const fetchAdminData = useMonitoringStore((state) => state.fetchAdminData);

  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<(typeof tabs)[number]>('Semua');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData().catch(() => {}).finally(() => setLoading(false));
  }, [fetchAdminData]);

  const refresh = () => {
    setLoading(true);
    fetchAdminData().catch(() => {}).finally(() => setLoading(false));
  };

  const query = search.trim().toLowerCase();
  const count = (status: string) => orders.filter((o) => o.status === status).length;
  const paid = orders.filter((o) => o.status === 'Lunas').reduce((sum, o) => sum + o.amount, 0);
  const shown = orders.filter((o) =>
    (tab === 'Semua' || o.status === tab) && (!query || `${o.id} ${o.customer} ${o.concert}`.toLowerCase().includes(query)));

  return (
    <DashboardFrame>
      <DashboardHeader title="Log transaksi" subtitle="Pesanan dan pembayaran dari seluruh konser">
        <RefreshButton loading={loading} refresh={refresh} />
      </DashboardHeader>

      <MetricGrid items={[
        { label: 'Total pesanan', value: orders.length },
        { label: 'Lunas', value: count('Lunas'), note: formatCurrency(paid) },
        { label: 'Menunggu pembayaran', value: count('Tertunda') },
        { label: 'Dibatalkan', value: count('Dibatalkan') },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <PanelHead title="Riwayat pesanan" subtitle={`${shown.length} pesanan`} />
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <div role="group" aria-label="Status pesanan" className="inline-flex rounded-md border border-ink/10 bg-white p-1">
              {tabs.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={tab === key}
                  onClick={() => setTab(key)}
                  className={`min-h-9 cursor-pointer rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze ${tab === key ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink'}`}
                >
                  {key}
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="cari-pesanan">Cari pesanan</label>
            <input id="cari-pesanan" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari ID, pelanggan, konser" className={`${organizerInput} sm:w-64`} />
          </div>
        </div>

        {shown.length ? (
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs text-ink/55">
                  <th scope="col" className="px-1 pb-2 font-medium">Pesanan</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Pelanggan</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Konser</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Tanggal</th>
                  <th scope="col" className="px-1 pb-2 font-medium">Status</th>
                  <th scope="col" className="px-1 pb-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {shown.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-paper">
                    <td className="px-1 py-3 font-mono text-xs">{o.id}</td>
                    <td className="max-w-44 truncate px-1 py-3">{o.customer}</td>
                    <td className="max-w-48 truncate px-1 py-3">{o.concert}</td>
                    <td className="px-1 py-3 text-ink/65">{o.date}<span className="ml-2 font-mono text-xs uppercase text-ink/45">{o.method}</span></td>
                    <td className="px-1 py-3"><DashboardStatus label={o.status} tone={tone[o.status as keyof typeof tone] ?? 'neutral'} /></td>
                    <td className="px-1 py-3 text-right font-medium tabular-nums">{formatCurrency(o.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-ink/60">{loading ? 'Memuat transaksi…' : 'Tidak ada pesanan yang cocok'}</p>
        )}
      </Panel>
    </DashboardFrame>
  );
}
