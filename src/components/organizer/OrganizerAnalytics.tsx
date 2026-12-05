'use client';

import { useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { CalendarDays, MapPin } from 'lucide-react';
import { DashboardFrame, DashboardHeader, DashboardNotice, Panel, PanelHead, RefreshButton, dashboardOrderStatus, ease } from '@/components/workspace/DashboardKit';
import { dateQuery } from '@/components/workspace/DashboardOverview';
import MotionProvider from '@/components/landing/MotionProvider';
import { useDashboardData } from '@/hooks/useDashboardData';
import { formatCurrency } from '@/lib/formatters';
import { fetchOrganizerCharts, fetchOrganizerDashboardSales } from '@/services/dashboardService';
import type { DashboardChart, OrganizerDashboardEvent, OrganizerDashboardSales } from '@/types/dashboard';
import { StatusBar } from './OrganizerCharts';
import { Segmented } from './OrganizerDashboard';
import OrganizerEventRail from './OrganizerEventRail';
import { eventDate } from './OrganizerEventPicker';
import OrganizerTrend from './OrganizerTrend';

const number = new Intl.NumberFormat('id-ID');
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
// Kelas terlaris paling pekat; sisanya memudar agar satu aksen tetap memimpin.
const shade = (index: number) => `color-mix(in srgb, var(--color-blaze) ${Math.max(35, 100 - index * 20)}%, var(--color-onyx))`;
const countOf = (chart: DashboardChart, key: string) => chart.series[0]?.data[chart.labels.indexOf(key)] ?? 0;
const totalOf = (chart: DashboardChart) => chart.series[0]?.data.reduce((a, b) => a + b, 0) ?? 0;

type Ticket = OrganizerDashboardSales['ticket_types'][number];

/** Moment halaman: pendapatan dan satu batang kuota bertumpuk per kelas tiket. */
function BoxOffice({ summary, tickets }: { summary: OrganizerDashboardSales['summary']; tickets: Ticket[] }) {
  const reduced = useReducedMotion();
  const sold = pct(summary.sold, summary.quota);
  const quota = Math.max(summary.quota, 1);
  return (
    <section aria-label="Box office" className="rounded-[28px] bg-ink p-6 text-white sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="text-sm text-mute">Pendapatan tiket</p>
          <p className="mt-3 wrap-anywhere font-display text-4xl font-semibold leading-none tabular-nums sm:text-5xl">{formatCurrency(summary.revenue)}</p>
          <p className="mt-3 font-mono text-xs tabular-nums text-mute">{number.format(summary.paid_tickets)} tiket dari {number.format(summary.paid_orders)} pesanan lunas</p>
        </div>
        <p className="-rotate-2 rounded-md border-2 border-dashed border-blaze px-4 py-2 font-mono text-sm font-semibold tabular-nums text-blaze">{sold}% terjual</p>
      </div>

      <div className="mt-8">
        <div className="mb-2 flex justify-between font-mono text-xs tabular-nums text-mute">
          <span>{number.format(summary.sold)} terjual</span>
          <span>Kuota {number.format(summary.quota)}</span>
        </div>
        <div role="img" aria-label={`${sold}% kuota terjual`} className="flex h-10 overflow-hidden rounded-lg bg-onyx">
          {tickets.map((ticket, index) => (
            <m.span
              key={ticket.id}
              title={`${ticket.name}: ${number.format(ticket.paid_tickets)}`}
              className="h-full origin-left border-r border-ink last:border-r-0"
              style={{ width: `${(ticket.paid_tickets / quota) * 100}%`, backgroundColor: shade(index) }}
              initial={reduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: reduced ? 0 : 0.6, delay: reduced ? 0 : index * 0.06, ease }}
            />
          ))}
        </div>
        {tickets.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {tickets.map((ticket, index) => (
              <li key={ticket.id} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: shade(index) }} />
                <span className="text-white/80">{ticket.name}</span>
                <span className="font-mono text-xs tabular-nums text-mute">{number.format(ticket.paid_tickets)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-ink/10 bg-white p-5">
      <p className="text-sm text-ink/60">{label}</p>
      <p className="mt-3 font-display text-2xl font-semibold leading-none tabular-nums">{value}</p>
      <p className="mt-2 font-mono text-xs tabular-nums text-ink/45">{note}</p>
    </div>
  );
}

function TicketRanking({ tickets }: { tickets: Ticket[] }) {
  const reduced = useReducedMotion();
  return (
    <Panel>
      <PanelHead title="Kelas tiket" subtitle="Diurutkan dari pendapatan terbesar" />
      {tickets.length ? (
        <ol className="divide-y divide-ink/10">
          {tickets.map((ticket, index) => {
            const share = pct(ticket.paid_tickets, ticket.quota);
            return (
              <li key={ticket.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4 sm:grid-cols-[1.5rem_minmax(0,12rem)_minmax(0,1fr)_auto]">
                <span className="font-mono text-xs tabular-nums text-ink/45">{index + 1}</span>
                <span className="min-w-0 truncate font-medium">{ticket.name}</span>
                <span className="col-span-3 col-start-2 flex items-center gap-3 sm:col-span-1 sm:col-start-auto">
                  <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper">
                    <m.span className="block h-full origin-left rounded-full" style={{ width: `${share}%`, backgroundColor: shade(index) }} initial={reduced ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: reduced ? 0 : 0.5, ease }} />
                  </span>
                  <span className="w-28 shrink-0 text-right font-mono text-xs tabular-nums text-ink/60">{number.format(ticket.paid_tickets)}/{number.format(ticket.quota)}</span>
                </span>
                <span className="row-start-1 text-right font-semibold tabular-nums sm:row-start-auto">{formatCurrency(ticket.revenue)}</span>
              </li>
            );
          })}
        </ol>
      ) : <p className="text-sm text-ink/60">Belum ada kelas tiket untuk konser ini</p>}
    </Panel>
  );
}

function Trends({ event, days }: { event: OrganizerDashboardEvent; days: number }) {
  const interval = days > 30 ? 'week' : 'day';
  const { data, status, refresh } = useDashboardData(() => fetchOrganizerCharts({ ...dateQuery(days, interval), event_id: event.id }));
  if (!data) {
    return status === 'error'
      ? <div className="flex flex-wrap items-center gap-3"><DashboardNotice error>Tren gagal dimuat</DashboardNotice><RefreshButton loading={false} refresh={refresh} /></div>
      : <DashboardNotice>Memuat tren…</DashboardNotice>;
  }
  const { charts, summary } = data;
  const series = charts.sales_trend.series.find(({ key }) => key === 'gross_sales');
  const tickets = totalOf(charts.check_in);
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {series
        ? <OrganizerTrend labels={charts.sales_trend.labels} series={series} interval={interval} total={formatCurrency(summary.gross_sales.value)} />
        : <DashboardNotice>Tren penjualan belum tersedia</DashboardNotice>}
      <div className="grid gap-4">
        <Stat label="Tiket terjual" value={number.format(summary.tickets_sold.value)} note={summary.tickets_sold.change_pct === null ? `Sebelumnya ${number.format(summary.tickets_sold.previous)}` : `${summary.tickets_sold.change_pct > 0 ? '+' : ''}${summary.tickets_sold.change_pct}% vs periode lalu`} />
        <Stat label="Sudah check-in" value={number.format(countOf(charts.check_in, 'checked_in'))} note={`${pct(countOf(charts.check_in, 'checked_in'), tickets)}% dari ${number.format(tickets)} e-ticket`} />
        <StatusBar title="Status pesanan" subtitle={`${days} hari terakhir`} unit="pesanan" chart={charts.order_status} legend={dashboardOrderStatus} />
      </div>
    </div>
  );
}

function EventAnalytics({ event }: { event: OrganizerDashboardEvent }) {
  const [days, setDays] = useState(30);
  const { data, status, refresh } = useDashboardData(() => fetchOrganizerDashboardSales(event.id));
  const tickets = [...(data?.ticket_types ?? [])].sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="wrap-break-word font-display text-2xl font-extrabold leading-tight">{event.title}</h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink/60">
            <span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden="true" className="size-4" /><time dateTime={event.start_at}>{eventDate.format(new Date(event.start_at))}</time></span>
            {event.venue && <span className="inline-flex min-w-0 items-center gap-1.5"><MapPin aria-hidden="true" className="size-4 shrink-0" />{event.venue.name}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Segmented<number> label="Periode tren" value={days} onChange={setDays} options={[[7, '7 hari'], [30, '30 hari'], [90, '90 hari']]} />
          <RefreshButton loading={status === 'loading'} refresh={refresh} />
        </div>
      </div>
      {status === 'error' && <DashboardNotice error>{data ? 'Pembaruan gagal. Data terakhir masih ditampilkan' : 'Penjualan gagal dimuat'}</DashboardNotice>}
      {!data && status === 'loading' && <DashboardNotice>Memuat penjualan…</DashboardNotice>}
      {data && <BoxOffice summary={data.summary} tickets={tickets} />}
      <Trends key={days} event={event} days={days} />
      {data && <TicketRanking tickets={tickets} />}
    </div>
  );
}

export default function OrganizerAnalytics() {
  return (
    <MotionProvider>
      <DashboardFrame>
        <DashboardHeader title="Analitik" subtitle="Penjualan, kelas tiket, dan check-in per konser" />
        <OrganizerEventRail>{(event) => <EventAnalytics event={event} />}</OrganizerEventRail>
      </DashboardFrame>
    </MotionProvider>
  );
}
