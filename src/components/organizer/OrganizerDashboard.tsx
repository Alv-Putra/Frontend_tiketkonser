'use client';

import { useState } from 'react';
import { DashboardFrame, DashboardHeader, DashboardNotice, RefreshButton, dashboardOrderStatus } from '@/components/workspace/DashboardKit';
import { dateQuery } from '@/components/workspace/DashboardOverview';
import { useDashboardData } from '@/hooks/useDashboardData';
import { formatCurrency } from '@/lib/formatters';
import { fetchOrganizerCharts, fetchOrganizerDashboardEvents } from '@/services/dashboardService';
import type { DashboardChart, DashboardChartData, DashboardChartInterval, OrganizerChartData } from '@/types/dashboard';
import { SellGauge, StatusBar, TicketClassSales, TicketFunnel, TopConcertsTable, type Legend } from './OrganizerCharts';
import OrganizerEventPicker from './OrganizerEventPicker';
import OrganizerEventSales, { eventStatuses } from './OrganizerEventSales';
import OrganizerTrend from './OrganizerTrend';
import Select from '@/components/ui/Select';

type MetricKey = keyof DashboardChartData['summary'];

const number = new Intl.NumberFormat('id-ID');
const percent = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const day = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const metrics: { key: MetricKey; title: string; format: (value: number) => string }[] = [
  { key: 'gross_sales', title: 'Penjualan kotor', format: formatCurrency },
  { key: 'tickets_sold', title: 'Tiket terjual', format: number.format },
  { key: 'paid_orders', title: 'Pesanan lunas', format: number.format },
];
// Tayang = aksen; status lain bertingkat abu.
const eventColors: Record<string, string> = {
  draft: 'var(--color-mute)', pending_review: 'var(--color-ink)', published: 'var(--color-blaze)',
  rejected: 'var(--color-text-tertiary)', ongoing: 'var(--color-tangerine)', completed: 'var(--color-border-hover)',
  cancelled: 'color-mix(in srgb, var(--color-ink) 15%, white)',
};
const eventLegend: Legend = Object.fromEntries(Object.entries(eventStatuses).map(([key, { label }]) => [key, { label, color: eventColors[key] }]));
const countOf = (chart: DashboardChart, key: string) => chart.series[0]?.data[chart.labels.indexOf(key)] ?? 0;

function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-ink/10 bg-white p-1">
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`min-h-9 cursor-pointer rounded-sm px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze sm:text-sm ${value === option ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink'}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function KpiCards({ data, metric, onMetric }: { data: DashboardChartData; metric: MetricKey; onMetric: (metric: MetricKey) => void }) {
  return (
    <div role="group" aria-label="Metrik penjualan" className="grid gap-3 sm:grid-cols-3">
      {metrics.map(({ key, title, format }) => {
        const { value, previous, change_pct: change } = data.summary[key];
        const note = change === null ? `Sebelumnya ${format(previous)}` : `${percent.format(change)}% vs periode lalu`;
        const active = metric === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onMetric(key)}
            className={`relative min-w-0 cursor-pointer rounded-lg border bg-white p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze ${active ? 'border-ink/25' : 'border-ink/10 hover:border-ink/20'}`}
          >
            {active && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 bg-blaze" />}
            <span className="sr-only">Tampilkan tren </span>
            <span className="block text-sm text-ink/60">{title}</span>
            <span className="mt-3 block wrap-anywhere font-display text-2xl font-semibold leading-none tabular-nums">{format(value)}</span>
            <span className="mt-3 block font-mono text-xs tabular-nums text-ink/45">{note}</span>
          </button>
        );
      })}
    </div>
  );
}

function DarkStat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-onyx p-5">
      <p className="text-sm text-mute">{label}</p>
      <p className="mt-3 font-display text-3xl font-semibold leading-none tabular-nums text-white">{number.format(value)}</p>
      <p className="mt-2 font-mono text-xs tabular-nums text-mute">{note}</p>
    </div>
  );
}

function Analytics({ days, interval, eventId, metric, onMetric }: {
  days: number;
  interval: DashboardChartInterval;
  eventId: string;
  metric: MetricKey;
  onMetric: (metric: MetricKey) => void;
}) {
  const { data, status, refresh } = useDashboardData<OrganizerChartData>(() => fetchOrganizerCharts({ ...dateQuery(days, interval), event_id: eventId || undefined }));

  if (!data) {
    return status === 'error' ? (
      <div className="flex flex-wrap items-center gap-3">
        <DashboardNotice error>Analitik penjualan gagal dimuat.</DashboardNotice>
        <RefreshButton loading={false} refresh={refresh} />
      </div>
    ) : <DashboardNotice>Memuat analitik penjualan…</DashboardNotice>;
  }

  const { charts, summary } = data;
  const series = charts.sales_trend.series.find(({ key }) => key === metric);
  const format = metrics.find(({ key }) => key === metric).format;
  const checkInTotal = charts.check_in.series[0]?.data.reduce((a, b) => a + b, 0) ?? 0;
  const orderTotal = charts.order_status.series[0]?.data.reduce((a, b) => a + b, 0) ?? 0;

  return (
    <section aria-label="Analitik penjualan" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60"><span className="font-mono text-xs tabular-nums">{day.format(new Date(data.meta.start_date))} – {day.format(new Date(data.meta.end_date))}</span> · dibanding periode sebelumnya</p>
        <RefreshButton loading={status === 'loading'} refresh={refresh} />
      </div>
      {status === 'error' && <DashboardNotice error>Pembaruan analitik gagal. Data terakhir masih ditampilkan.</DashboardNotice>}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="min-w-0 space-y-4">
          <KpiCards data={data} metric={metric} onMetric={onMetric} />
          {series
            ? <OrganizerTrend key={metric} labels={charts.sales_trend.labels} series={series} interval={interval} total={format(summary[metric].value)} />
            : <DashboardNotice>Tren untuk metrik ini belum tersedia.</DashboardNotice>}
          <div className="grid gap-4 md:grid-cols-2">
            <SellGauge chart={charts.ticket_type_sales} />
            <StatusBar title="Status pesanan" subtitle="Pesanan di periode ini" unit="pesanan" chart={charts.order_status} legend={dashboardOrderStatus} />
          </div>
        </div>

        <div className="min-w-0 space-y-3 rounded-[28px] bg-ink p-3">
          <div className="grid grid-cols-2 gap-3">
            <DarkStat label="Sudah masuk" value={countOf(charts.check_in, 'checked_in')} note={`Dari ${number.format(checkInTotal)} e-ticket`} />
            <DarkStat label="Menunggu bayar" value={countOf(charts.order_status, 'pending')} note={`Dari ${number.format(orderTotal)} pesanan`} />
          </div>
          <TicketFunnel tickets={charts.ticket_type_sales} checkIn={charts.check_in} />
          <TopConcertsTable chart={charts.top_events} />
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TicketClassSales chart={charts.ticket_type_sales} />
        <StatusBar title="Status konser" subtitle="Posisi semua konsermu saat ini" unit="konser" chart={charts.event_status} legend={eventLegend} />
      </div>
    </section>
  );
}

function OrganizerHome() {
  const events = useDashboardData(() => fetchOrganizerDashboardEvents(1));
  const [days, setDays] = useState(30);
  const [interval, setInterval] = useState<DashboardChartInterval>('day');
  const [eventId, setEventId] = useState('');
  const [metric, setMetric] = useState<MetricKey>('gross_sales');

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-balance font-display text-3xl font-extrabold leading-none tracking-tight sm:text-4xl">
            Dashboard organizer
          </h1>
          <p className="mt-2 text-sm text-ink/60">Penjualan, check-in, dan status konsermu</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="min-w-0 flex-1 sm:w-56 sm:flex-none">
            {/* shortcut: hanya halaman pertama daftar konser; tambah pencarian server bila konser organizer banyak */}
            <Select
              aria-label="Konser"
              value={eventId}
              onChange={setEventId}
              options={[{ value: '', label: 'Semua konser' }, ...(events.data?.data.map(({ id, title }) => ({ value: id, label: title })) ?? [])]}
            />
          </div>
          <Segmented<number> label="Periode analitik" value={days} onChange={setDays} options={[[7, '7 hari'], [30, '30 hari'], [90, '90 hari']]} />
          <Segmented<DashboardChartInterval> label="Kelompokkan grafik" value={interval} onChange={setInterval} options={[['day', 'Harian'], ['week', 'Mingguan'], ['month', 'Bulanan']]} />
        </div>
      </header>

      <Analytics key={`${days}-${interval}-${eventId}`} days={days} interval={interval} eventId={eventId} metric={metric} onMetric={setMetric} />
    </>
  );
}

export default function OrganizerDashboard({ salesOnly = false }: { salesOnly?: boolean }) {
  if (salesOnly) {
    return (
      <DashboardFrame>
        <DashboardHeader title="Laporan penjualan tiket" subtitle="Pendapatan dan penjualan per konser" />
        <section aria-labelledby="detail-penjualan-konser" className="space-y-3">
          <h2 id="detail-penjualan-konser" className="font-display text-xl font-semibold">Pilih konser untuk analisis</h2>
          <OrganizerEventPicker>
            {(event) => <OrganizerEventSales key={event.id} event={event} />}
          </OrganizerEventPicker>
        </section>
      </DashboardFrame>
    );
  }

  return <DashboardFrame><OrganizerHome /></DashboardFrame>;
}
