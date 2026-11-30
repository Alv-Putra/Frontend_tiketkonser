'use client';

import { useState, type ReactNode } from 'react';
import { CalendarDays } from 'lucide-react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { formatCurrency } from '@/lib/formatters';
import type { DashboardChartQuery } from '@/services/dashboardService';
import type { DashboardChart, DashboardChartData, DashboardChartInterval } from '@/types/dashboard';
import { DashboardFrame, DashboardHeader, DashboardNotice, Panel, RefreshButton, dashboardOrderStatus } from './DashboardKit';
import DashboardTrend from './DashboardTrend';

type MetricKey = keyof DashboardChartData['summary'];
type LoadCharts = (query: DashboardChartQuery) => Promise<DashboardChartData>;

const number = new Intl.NumberFormat('id-ID');
const percent = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const date = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const jakartaDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
const filterClass = 'min-h-11 rounded-md border border-ink/15 bg-white text-sm font-medium text-ink [color-scheme:light] transition-colors hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze';
const metricLabels = {
  gross_sales: 'Penjualan kotor',
  tickets_sold: 'Tiket terjual',
  paid_orders: 'Pesanan lunas',
} as const;

export function dateQuery(days: number, interval: DashboardChartInterval) {
  const end_date = jakartaDay.format(new Date());
  const start = new Date(end_date);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { start_date: start.toISOString().slice(0, 10), end_date, interval };
}

function MetricCards({ data, metric, onMetric }: {
  data: DashboardChartData;
  metric: MetricKey;
  onMetric: (metric: MetricKey) => void;
}) {
  return (
    <div role="group" aria-label="Metrik penjualan" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {(Object.keys(metricLabels) as MetricKey[]).map((key, index) => {
        const title = metricLabels[key];
        const { value, previous, change_pct: change } = data.summary[key];
        const format = key === 'gross_sales' ? formatCurrency : number.format;
        const active = metric === key;

        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onMetric(key)}
            className={`relative flex min-w-0 flex-col rounded-lg border bg-white p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze sm:p-5 ${active ? 'border-ink/25' : 'border-ink/10 hover:border-ink/20'} ${index === 0 ? 'col-span-2 lg:col-span-1' : ''}`}
          >
            <span className="sr-only">Tampilkan tren</span>
            {active && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 bg-blaze" />}
            <span className="text-sm text-ink/60">{title}</span>
            <span className="mt-3 max-w-full wrap-anywhere font-display text-2xl font-semibold leading-none tabular-nums sm:text-3xl">{format(value)}</span>
            <span className="mt-3 font-mono text-xs tabular-nums text-ink/45">
              {change === null ? `Sebelumnya ${format(previous)}` : `${percent.format(change)}% vs periode lalu`}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function OrderDistribution({ chart }: { chart: DashboardChart }) {
  const values = chart.series[0]?.data ?? [];
  const entries = chart.labels.map((key, index) => ({
    key,
    ...(dashboardOrderStatus[key] ?? { label: key, color: 'var(--color-mute)' }),
    count: values[index] ?? 0,
  }));
  const total = entries.reduce((sum, entry) => sum + entry.count, 0);

  return (
    <Panel>
      <div className="mb-5 flex items-start justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Status pesanan</h2>
        <p className="text-right">
          <span className="block font-display text-2xl font-semibold leading-none tabular-nums">{number.format(total)}</span>
          <span className="text-xs text-ink/60">pesanan</span>
        </p>
      </div>
      <div aria-hidden="true" className="flex h-2 gap-0.5 overflow-hidden rounded-xs">
        {total ? entries.filter(({ count }) => count).map(({ key, color, count }) => (
          <span key={key} className="h-full" style={{ flexGrow: count, backgroundColor: color }} />
        )) : <span className="h-full flex-1 bg-paper" />}
      </div>
      {total > 0 ? (
        <ul className="mt-5 grid gap-2">
          {entries.map(({ key, label, count, color }) => (
            <li key={key} className={`flex min-w-0 items-center justify-between gap-3 text-sm ${count ? '' : 'text-ink/45'}`}>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </span>
              <span className="font-mono tabular-nums">{number.format(count)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-5 text-sm text-ink/60">Belum ada pesanan pada periode ini</p>}
    </Panel>
  );
}

function AnalyticsContent({ load, days, interval, metric, onMetric }: {
  load: LoadCharts;
  days: number;
  interval: DashboardChartInterval;
  metric: MetricKey;
  onMetric: (metric: MetricKey) => void;
}) {
  const { data, status, refresh } = useDashboardData(() => load(dateQuery(days, interval)));
  const series = data?.charts.sales_trend.series.find(({ key }) => key === metric);

  return (
    <section aria-label="Analitik penjualan" className="space-y-3">
      {status === 'loading' && !data && (
        <DashboardNotice>Memuat analitik penjualan…</DashboardNotice>
      )}
      {status === 'error' && (
        <div className="flex flex-wrap items-center gap-3">
          <DashboardNotice error>{data ? 'Pembaruan analitik gagal. Data terakhir masih ditampilkan.' : 'Analitik penjualan gagal dimuat.'}</DashboardNotice>
          <RefreshButton loading={false} refresh={refresh} />
        </div>
      )}
      {data && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="font-mono text-xs tabular-nums text-ink/60">{date.format(new Date(data.meta.start_date))} – {date.format(new Date(data.meta.end_date))}</p>
            <p className="text-xs text-ink/45">Dibanding periode sebelumnya</p>
          </div>
          <MetricCards data={data} metric={metric} onMetric={onMetric} />
          <div className="grid gap-3 xl:grid-cols-[minmax(0,2.15fr)_minmax(0,1fr)]">
            {series ? (
              <DashboardTrend key={metric} labels={data.charts.sales_trend.labels} series={series} interval={interval} />
            ) : <DashboardNotice>Tren untuk metrik ini belum tersedia.</DashboardNotice>}
            <OrderDistribution chart={data.charts.order_status} />
          </div>
        </>
      )}
    </section>
  );
}

export default function DashboardOverview({ title, subtitle, load, children }: {
  title: string;
  subtitle: string;
  load: LoadCharts;
  children: ReactNode;
}) {
  const [days, setDays] = useState(30);
  const [interval, setInterval] = useState<DashboardChartInterval>('day');
  const [metric, setMetric] = useState<MetricKey>('gross_sales');

  return (
    <DashboardFrame>
      <DashboardHeader title={title} subtitle={subtitle}>
        <label className="relative inline-flex items-center">
          <CalendarDays aria-hidden="true" strokeWidth={1.5} className="pointer-events-none absolute left-3 size-4 text-ink/45" />
          <span className="sr-only">Periode analitik</span>
          <select
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className={`${filterClass} py-2 pr-3 pl-9`}
          >
            <option value={7}>7 hari terakhir</option>
            <option value={30}>30 hari terakhir</option>
            <option value={90}>90 hari terakhir</option>
          </select>
        </label>
        <select
          aria-label="Kelompokkan grafik"
          value={interval}
          onChange={(event) => setInterval(event.target.value as DashboardChartInterval)}
          className={`${filterClass} px-2 sm:px-3`}
        >
          <option value="day">Harian</option>
          <option value="week">Mingguan</option>
          <option value="month">Bulanan</option>
        </select>
      </DashboardHeader>

      <AnalyticsContent key={`${days}-${interval}`} load={load} days={days} interval={interval} metric={metric} onMetric={setMetric} />
      {children}
    </DashboardFrame>
  );
}
