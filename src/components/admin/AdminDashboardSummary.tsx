import Link from 'next/link';
import { ArrowUpRight, ClipboardCheck } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import type { AdminDashboardData } from '@/types/dashboard';
import { DashboardStatus, Panel, dashboardOrderStatus, ghostButton } from '@/components/workspace/DashboardKit';

const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const number = new Intl.NumberFormat('id-ID');

function LatestOrders({ orders }: { orders: AdminDashboardData['recent_orders'] }) {
  return (
    <Panel>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold">Pesanan terbaru</h3>
        <Link href="/admin/orders" className={ghostButton}>Lihat pesanan <ArrowUpRight aria-hidden="true" strokeWidth={1.5} className="size-4" /></Link>
      </div>
      {orders.length ? (
        <table className="w-full table-fixed text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-ink/10 text-xs text-ink/45">
              <th scope="col" className="w-[55%] py-2 pr-2 font-medium md:w-[37%]">Pesanan</th>
              <th scope="col" className="hidden w-[20%] py-2 pr-2 font-medium md:table-cell">Waktu (WIB)</th>
              <th scope="col" className="w-[45%] py-2 pl-2 text-right font-medium md:w-[23%]">Total</th>
              <th scope="col" className="hidden w-[20%] py-2 pl-2 text-right font-medium md:table-cell">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {orders.map((order) => {
              const time = dateFormat.format(new Date(order.created_at));
              const orderStatus = dashboardOrderStatus[order.status] ?? { label: order.status };
              return (
                <tr key={order.id} className="align-top">
                  <th scope="row" className="py-3 pr-2 font-normal">
                    <div className="wrap-anywhere font-mono text-xs font-medium sm:text-sm">{order.order_number}</div>
                    <div className="mt-1 wrap-anywhere text-ink/60">{order.user.email}</div>
                    <time dateTime={order.created_at} className="mt-1 block text-ink/45 md:hidden">{time} WIB</time>
                  </th>
                  <td className="hidden py-3 pr-2 font-mono text-xs tabular-nums text-ink/60 md:table-cell"><time dateTime={order.created_at}>{time}</time></td>
                  <td className="py-3 pl-2 text-right">
                    <div className="wrap-anywhere font-medium tabular-nums">{formatCurrency(order.total)}</div>
                    <div className="mt-1 md:hidden"><DashboardStatus {...orderStatus} /></div>
                  </td>
                  <td className="hidden py-3 pl-2 text-right md:table-cell"><DashboardStatus {...orderStatus} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="text-sm text-ink/70">Belum ada pesanan.</p>}
    </Panel>
  );
}

function PlatformTotals({ totals, revenue }: {
  totals: AdminDashboardData['totals'];
  revenue?: AdminDashboardData['revenue'];
}) {
  const items: [string, string][] = [
    ['Akun pengguna', number.format(totals.users)],
    ['Organizer terdaftar', number.format(totals.organizers)],
    ['Total konser', number.format(totals.events)],
    ['Total pesanan lunas', number.format(totals.paid_orders)],
    ['Total pendapatan lunas', formatCurrency(totals.paid_revenue)],
  ];
  if (revenue) {
    items.push(
      ['Hak organizer', formatCurrency(revenue.organizer_share)],
      ['Pendapatan platform', formatCurrency(revenue.platform_revenue)],
    );
    if (revenue.platform_discount > 0) items.push(['Diskon voucher platform', formatCurrency(revenue.platform_discount)]);
    if (revenue.tax_collected > 0) items.push(['Pajak terkumpul', formatCurrency(revenue.tax_collected)]);
  }

  return (
    <Panel>
      <h3 className="mb-3 font-display text-lg font-semibold">Total platform</h3>
      <dl className="divide-y divide-ink/10">
        {items.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-2 gap-y-1 py-2.5 text-sm">
            <dt className="text-ink/60">{label}</dt>
            <dd className="wrap-anywhere font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/admin/approvals" className="mt-4 flex min-h-11 items-center gap-2.5 rounded-md bg-ink px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-onyx focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze">
        <ClipboardCheck strokeWidth={1.5} className="size-4 shrink-0 text-blaze" aria-hidden="true" />
        <span className="flex-1"><span className="font-mono tabular-nums">{number.format(totals.pending_events)}</span> menunggu persetujuan</span>
        <ArrowUpRight strokeWidth={1.5} className="size-4 shrink-0 text-white/60" aria-hidden="true" />
      </Link>
    </Panel>
  );
}

export default function AdminDashboardSummary({ totals, revenue, orders }: {
  totals: AdminDashboardData['totals'];
  revenue?: AdminDashboardData['revenue'];
  orders: AdminDashboardData['recent_orders'];
}) {
  return (
    <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,2.15fr)_minmax(0,1fr)]">
      <LatestOrders orders={orders} />
      <PlatformTotals totals={totals} revenue={revenue} />
    </div>
  );
}
