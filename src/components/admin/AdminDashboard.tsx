'use client';

import { Building2, ClipboardCheck, Images, ShoppingBag, TicketPercent, Users } from 'lucide-react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { fetchAdminCharts, fetchAdminDashboard } from '@/services/dashboardService';
import { DashboardLinks, DashboardNotice, RefreshButton } from '@/components/workspace/DashboardKit';
import DashboardOverview from '@/components/workspace/DashboardOverview';
import AdminDashboardSummary from './AdminDashboardSummary';

export default function AdminDashboard() {
  const { data, status, refresh } = useDashboardData(fetchAdminDashboard);

  return (
    <DashboardOverview
      title="Dashboard admin"
      subtitle="Penjualan, aktivitas platform, dan pengajuan konser"
      load={fetchAdminCharts}
    >
      <section aria-labelledby="operasional-platform" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="operasional-platform" className="font-display text-xl font-semibold">Operasional platform</h2>
          <RefreshButton loading={status === 'loading'} refresh={refresh} />
        </div>
        {status === 'error' && (
          <DashboardNotice error>{data ? 'Pembaruan gagal. Data terakhir masih ditampilkan.' : 'Ringkasan platform gagal dimuat. Pilih Segarkan untuk mencoba lagi.'}</DashboardNotice>
        )}
        {status === 'loading' && !data && <DashboardNotice>Memuat ringkasan platform…</DashboardNotice>}
        {data && <AdminDashboardSummary totals={data.totals} revenue={data.revenue} orders={data.recent_orders} />}
      </section>

      <DashboardLinks items={[
        { label: 'Verifikasi organizer', href: '/admin/organizers', icon: Building2 },
        { label: 'Review event', href: '/admin/approvals', icon: ClipboardCheck },
        { label: 'Pengguna', href: '/admin/users', icon: Users },
        { label: 'Log transaksi', href: '/admin/orders', icon: ShoppingBag },
        { label: 'Banner', href: '/admin/banners', icon: Images },
        { label: 'Voucher', href: '/admin/vouchers', icon: TicketPercent },
      ]} />
    </DashboardOverview>
  );
}
