'use client';

import { formatCurrency } from '@/lib/formatters';
import type { DashboardChart } from '@/types/dashboard';
import { Panel, PanelHead } from '@/components/workspace/DashboardKit';

const number = new Intl.NumberFormat('id-ID');
const share = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 1 });

export type Legend = Record<string, { label: string; color: string }>;

const series = (chart: DashboardChart, key: string) => chart.series.find((item) => item.key === key)?.data ?? [];
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export function StatusBar({ title, subtitle, unit, chart, legend }: {
  title: string;
  subtitle: string;
  unit: string;
  chart: DashboardChart;
  legend: Legend;
}) {
  const values = chart.series[0]?.data ?? [];
  const entries = chart.labels.map((key, index) => ({ key, ...(legend[key] ?? { label: key, color: 'var(--color-mute)' }), count: values[index] ?? 0 }));
  const total = sum(entries.map(({ count }) => count));

  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <PanelHead title={title} subtitle={subtitle} />
        <p className="shrink-0 text-right">
          <span className="block font-display text-2xl font-semibold leading-none tabular-nums">{number.format(total)}</span>
          <span className="text-xs text-ink/60">{unit}</span>
        </p>
      </div>
      <div aria-hidden="true" className="flex h-2 gap-0.5 overflow-hidden rounded-xs">
        {total ? entries.filter(({ count }) => count).map(({ key, color, count, label }) => (
          <span key={key} title={`${label}: ${number.format(count)}`} className="h-full" style={{ flexGrow: count, backgroundColor: color }} />
        )) : <span className="h-full flex-1 bg-paper" />}
      </div>
      <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-6 gap-y-2 text-sm">
        {entries.map(({ key, label, color, count }) => (
          <li key={key} className={`flex min-w-0 items-center justify-between gap-2 ${count ? '' : 'text-ink/45'}`}>
            <span className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
              <span className="truncate">{label}</span>
            </span>
            <span className="font-mono tabular-nums">{number.format(count)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function SellGauge({ chart }: { chart: DashboardChart }) {
  const sold = sum(series(chart, 'sold'));
  const quota = sold + sum(series(chart, 'available'));
  const ratio = quota ? sold / quota : 0;

  return (
    <Panel>
      <PanelHead title="Kuota terjual" subtitle="Semua kelas tiket, kondisi terkini" />
      <p className="font-display text-4xl font-semibold leading-none tabular-nums">{share.format(ratio)}</p>
      <div aria-hidden="true" className="mt-4 h-2 overflow-hidden rounded-xs bg-paper">
        <div className="h-full bg-blaze" style={{ width: `${ratio * 100}%` }} />
      </div>
      <p className="mt-2 font-mono text-xs tabular-nums text-ink/60">{number.format(sold)} dari {number.format(quota)} tiket</p>
    </Panel>
  );
}

export function TicketFunnel({ tickets, checkIn }: { tickets: DashboardChart; checkIn: DashboardChart }) {
  const status = (key: string) => checkIn.series[0]?.data[checkIn.labels.indexOf(key)] ?? 0;
  const sold = sum(series(tickets, 'sold'));
  const quota = sold + sum(series(tickets, 'available'));
  const active = status('issued') + status('checked_in');
  const stages = [
    { label: 'Kuota', value: quota },
    { label: 'Terjual', value: sold },
    { label: 'E-ticket aktif', value: active },
    { label: 'Sudah masuk', value: status('checked_in') },
  ];
  const attendance = active ? status('checked_in') / active : 0;

  return (
    <section aria-label="Perjalanan tiket" className="rounded-lg bg-onyx p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-white">Perjalanan tiket</h2>
          <p className="mt-1 text-sm text-mute">Dari kuota sampai pemindaian di gerbang</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-mute">Tingkat kehadiran</p>
          <p className="font-display text-4xl font-semibold leading-none tabular-nums text-blaze">{share.format(attendance)}</p>
        </div>
      </div>
      {quota ? (
        <div className="mt-6 grid grid-cols-4 gap-2">
          {stages.map((stage, index) => (
            <div key={stage.label} className="min-w-0">
              <div aria-hidden="true" className="flex h-32 items-end sm:h-40">
                <span
                  className={`w-full rounded-t-xs ${index === stages.length - 1 ? 'bg-blaze' : 'bg-white/15'}`}
                  style={{ height: `${Math.max(2, 100 * stage.value / quota)}%` }}
                />
              </div>
              <p className="mt-3 truncate text-xs text-mute">{stage.label}</p>
              <p className="font-mono text-sm tabular-nums text-white">{number.format(stage.value)}</p>
              <p className="font-mono text-xs tabular-nums text-mute">{share.format(stage.value / quota)}</p>
            </div>
          ))}
        </div>
      ) : <p className="mt-6 text-sm text-mute">Belum ada kuota tiket. Tambahkan kelas tiket untuk konsermu.</p>}
    </section>
  );
}

export function TopConcertsTable({ chart }: { chart: DashboardChart }) {
  const revenue = series(chart, 'gross_sales');
  const sold = series(chart, 'tickets_sold');

  return (
    <section aria-labelledby="konser-terlaris" className="rounded-lg bg-onyx p-5 sm:p-6">
      <h2 id="konser-terlaris" className="font-display text-lg font-semibold text-white">Konser terlaris</h2>
      <p className="mt-1 text-sm text-mute">Menurut penjualan kotor di periode ini</p>
      {chart.labels.length ? (
        <table className="mt-4 w-full table-fixed text-left text-sm">
          <thead>
            <tr className="text-xs text-mute">
              <th scope="col" className="w-1/2 py-2 font-normal">Konser</th>
              <th scope="col" className="w-1/5 py-2 text-right font-normal">Tiket</th>
              <th scope="col" className="py-2 text-right font-normal">Penjualan</th>
            </tr>
          </thead>
          <tbody>
            {chart.labels.map((label, index) => (
              <tr key={`${label}-${index}`} className="border-t border-white/10 text-white">
                <th scope="row" className="truncate py-3 pr-2 font-medium" title={label}>{label}</th>
                <td className="py-3 text-right font-mono tabular-nums">{number.format(sold[index] ?? 0)}</td>
                <td className="py-3 pl-2 text-right tabular-nums wrap-anywhere">{formatCurrency(revenue[index] ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="mt-4 text-sm text-mute">Belum ada penjualan di periode ini</p>}
    </section>
  );
}

export function TicketClassSales({ chart }: { chart: DashboardChart }) {
  const sold = series(chart, 'sold');
  const left = series(chart, 'available');

  return (
    <Panel>
      <PanelHead title="Kelas tiket" subtitle="Terjual dibanding kuota tiap kelas, kondisi terkini" />
      {chart.labels.length ? (
        <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {chart.labels.map((label, index) => {
            const total = (sold[index] ?? 0) + (left[index] ?? 0);
            const ratio = total ? (sold[index] ?? 0) / total : 0;
            return (
              <li key={label} className="min-w-0">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium" title={label}>{label}</span>
                  <span className="shrink-0 font-mono tabular-nums text-ink/60"><span className="text-ink">{number.format(sold[index] ?? 0)}</span> / {number.format(total)}</span>
                </div>
                <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-xs bg-paper">
                  <div className="h-full bg-ink" style={{ width: `${ratio * 100}%` }} />
                </div>
                <p className="mt-1 font-mono text-xs tabular-nums text-ink/45">{share.format(ratio)} terjual, {number.format(left[index] ?? 0)} tersisa</p>
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-ink/60">Belum ada kelas tiket. Tambahkan dari menu Kelas tiket.</p>}
    </Panel>
  );
}
