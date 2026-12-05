'use client';

import { useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { DashboardFrame, DashboardHeader, DashboardNotice, Panel, PanelHead, RefreshButton, ease } from '@/components/workspace/DashboardKit';
import { dateQuery } from '@/components/workspace/DashboardOverview';
import MotionProvider from '@/components/landing/MotionProvider';
import { useDashboardData } from '@/hooks/useDashboardData';
import { formatCurrency } from '@/lib/formatters';
import { fetchOrganizerFinance } from '@/services/dashboardService';
import type { OrganizerFinance as Finance } from '@/types/dashboard';
import { Segmented } from './OrganizerDashboard';

const number = new Intl.NumberFormat('id-ID');
const paidAt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const periods: [number, string][] = [[30, '30 hari'], [90, '90 hari'], [0, 'Semua']];
const periodLabel = (days: number) => (days ? `${days} hari terakhir` : 'Sejak awal');
// Tepi bawah bergerigi seperti struk kasir.
const receiptEdge = { WebkitMask: 'radial-gradient(circle at 8px 100%, transparent 6px, #000 6.5px) 0 0 / 16px 100% repeat-x', mask: 'radial-gradient(circle at 8px 100%, transparent 6px, #000 6.5px) 0 0 / 16px 100% repeat-x' };

function Line({ label, value, muted = false, sign = '' }: { label: string; value: number; muted?: boolean; sign?: string }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-2 ${muted ? 'text-mute' : 'text-white/85'}`}>
      <dt className="text-sm">{label}</dt>
      <dd className="font-mono text-sm tabular-nums">{sign}{formatCurrency(value)}</dd>
    </div>
  );
}

/** Moment halaman: struk setoran, dari penjualan tiket sampai pendapatan bersih organizer. */
function Receipt({ summary, days }: { summary: Finance['summary']; days: number }) {
  return (
    <section aria-label="Struk pendapatan" className="pb-3" style={receiptEdge}>
      <div className="rounded-t-[28px] bg-ink p-6 pb-9 text-white sm:p-8 sm:pb-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-mute">Pendapatan bersih organizer</p>
            <p className="mt-3 wrap-anywhere font-display text-4xl font-semibold leading-none tabular-nums sm:text-5xl">{formatCurrency(summary.net)}</p>
          </div>
          <p className="text-right font-mono text-xs leading-5 tabular-nums text-mute">
            {periodLabel(days)}<br />{number.format(summary.orders)} pesanan · {number.format(summary.tickets)} tiket
          </p>
        </div>

        <dl className="mt-8 border-t border-dashed border-white/20 pt-3">
          <Line label="Penjualan tiket" value={summary.ticket_sales} />
          <Line label="Diskon voucher" value={summary.discount} sign="− " />
          <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-dashed border-white/20 py-3">
            <dt className="text-sm font-medium">Bersih untuk organizer</dt>
            <dd className="font-mono text-base font-semibold tabular-nums text-blaze">{formatCurrency(summary.net)}</dd>
          </div>
          <p className="pt-3 text-xs text-mute">Dibayar pembeli di luar harga tiket, bukan bagian organizer</p>
          <Line label="Biaya layanan" value={summary.service_fee} muted sign="+ " />
          <Line label="Pajak" value={summary.tax} muted sign="+ " />
          <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-dashed border-white/20 pt-3">
            <dt className="text-sm text-mute">Total ditagih ke pembeli</dt>
            <dd className="font-mono text-sm tabular-nums text-white/85">{formatCurrency(summary.total)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function EventRanking({ events, total }: { events: Finance['events']; total: number }) {
  const reduced = useReducedMotion();
  return (
    <Panel>
      <PanelHead title="Per konser" subtitle="Penjualan tiket, dari yang terbesar" />
      {events.length ? (
        <ol className="divide-y divide-ink/10">
          {events.map((event, index) => {
            const share = total > 0 ? (event.ticket_sales / total) * 100 : 0;
            return (
              <li key={event.id} className="py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 items-baseline gap-3">
                    <span className="font-mono text-xs tabular-nums text-ink/45">{index + 1}</span>
                    <span className="truncate font-medium">{event.title}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatCurrency(event.ticket_sales)}</span>
                </div>
                <div className="mt-2 flex items-center gap-3 pl-6">
                  <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper">
                    <m.span className={`block h-full origin-left rounded-full ${index === 0 ? 'bg-blaze' : 'bg-ink/35'}`} style={{ width: `${share}%` }} initial={reduced ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: reduced ? 0 : 0.5, ease }} />
                  </span>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-ink/55">{number.format(event.tickets)} tiket · {number.format(event.orders)} pesanan</span>
                </div>
              </li>
            );
          })}
        </ol>
      ) : <p className="text-sm text-ink/60">Belum ada penjualan di periode ini</p>}
    </Panel>
  );
}

function Transactions({ rows }: { rows: Finance['transactions'] }) {
  return (
    <Panel>
      <PanelHead title="Transaksi terbaru" subtitle={rows.length >= 50 ? '50 pesanan lunas terakhir' : 'Pesanan lunas di periode ini'} />
      {rows.length ? (
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-xs text-ink/55">
                <th scope="col" className="px-1 pb-2 font-medium">Pesanan</th>
                <th scope="col" className="px-1 pb-2 font-medium">Konser</th>
                <th scope="col" className="px-1 pb-2 font-medium">Dibayar</th>
                <th scope="col" className="px-1 pb-2 text-right font-medium">Tiket</th>
                <th scope="col" className="px-1 pb-2 text-right font-medium">Bersih</th>
                <th scope="col" className="px-1 pb-2 text-right font-medium">Ditagih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {rows.map((row) => (
                <tr key={row.order_number} className="transition-colors hover:bg-paper">
                  <td className="px-1 py-3 font-mono text-xs">{row.order_number}</td>
                  <td className="max-w-48 truncate px-1 py-3">{row.event ?? '-'}</td>
                  <td className="px-1 py-3 text-ink/65"><time dateTime={row.paid_at}>{paidAt.format(new Date(row.paid_at))}</time>{row.payment_method && <span className="ml-2 font-mono text-xs uppercase text-ink/45">{row.payment_method}</span>}</td>
                  <td className="px-1 py-3 text-right tabular-nums">{number.format(row.tickets)}</td>
                  <td className="px-1 py-3 text-right font-medium tabular-nums">{formatCurrency(row.ticket_sales - row.discount)}</td>
                  <td className="px-1 py-3 text-right tabular-nums text-ink/60">{formatCurrency(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-ink/60">Belum ada transaksi lunas</p>}
    </Panel>
  );
}

function Report({ days }: { days: number }) {
  const { data, status, refresh } = useDashboardData(() => {
    const { start_date, end_date } = dateQuery(days || 1, 'day');
    return fetchOrganizerFinance(days ? { start_date, end_date } : {});
  });
  if (!data) {
    return status === 'error'
      ? <div className="flex flex-wrap items-center gap-3"><DashboardNotice error>Laporan keuangan gagal dimuat</DashboardNotice><RefreshButton loading={false} refresh={refresh} /></div>
      : <DashboardNotice>Memuat laporan keuangan…</DashboardNotice>;
  }
  return (
    <div className="space-y-4">
      {status === 'error' && <DashboardNotice error>Pembaruan gagal. Data terakhir masih ditampilkan</DashboardNotice>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Receipt summary={data.summary} days={days} />
        <EventRanking events={data.events} total={data.summary.ticket_sales} />
      </div>
      <Transactions rows={data.transactions} />
      <div className="flex justify-end"><RefreshButton loading={status === 'loading'} refresh={refresh} /></div>
    </div>
  );
}

export default function OrganizerFinance() {
  const [days, setDays] = useState(30);
  return (
    <MotionProvider>
      <DashboardFrame>
        <DashboardHeader title="Keuangan" subtitle="Pendapatan tiket dari pesanan lunas, terpisah dari biaya layanan dan pajak pembeli">
          <Segmented<number> label="Periode laporan" value={days} onChange={setDays} options={periods} />
        </DashboardHeader>
        <Report key={days} days={days} />
      </DashboardFrame>
    </MotionProvider>
  );
}
