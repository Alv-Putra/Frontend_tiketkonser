'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { m, useReducedMotion } from 'framer-motion';
import { ArrowRight, RefreshCw, type LucideIcon } from 'lucide-react';
import MotionProvider from '@/components/landing/MotionProvider';

export const primaryButton = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-blaze px-4 py-2 text-sm font-semibold text-ink transition-[background-color,transform] duration-150 hover:bg-tangerine active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze disabled:cursor-default disabled:opacity-55';
export const ghostButton = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze disabled:cursor-default disabled:opacity-55';
export const ease = [0.22, 1, 0.36, 1] as const;

// Satu-satunya animasi masuk di dashboard: konten memudar dan naik sedikit.
export function DashboardFrame({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <FrameContent>{children}</FrameContent>
    </MotionProvider>
  );
}

function FrameContent({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <m.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.4, ease }}
      className="min-w-0 space-y-6"
    >
      {children}
    </m.div>
  );
}

export function DashboardHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-balance font-display text-3xl font-extrabold leading-none tracking-tight text-ink sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-ink/60">{subtitle}</p>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function RefreshButton({ loading, refresh }: { loading: boolean; refresh: () => void }) {
  return (
    <button type="button" disabled={loading} onClick={refresh} className={ghostButton}>
      <RefreshCw aria-hidden="true" strokeWidth={1.5} className={`size-4 ${loading ? 'motion-safe:animate-spin' : ''}`} />
      {loading ? 'Memuat…' : 'Segarkan'}
    </button>
  );
}

export function DashboardNotice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <p role={error ? 'alert' : 'status'} className={`flex items-center gap-2 rounded-lg border bg-white p-4 text-sm text-ink ${error ? 'border-blaze/40' : 'border-ink/10'}`}>
      {error && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-blaze" />}
      {children}
    </p>
  );
}

export function Panel({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`min-w-0 rounded-lg border border-ink/10 bg-white p-5 sm:p-6 ${className}`}>{children}</section>;
}

export function PanelHead({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-ink/60">{subtitle}</p>}
    </div>
  );
}

export interface Metric {
  label: string;
  value: ReactNode;
  note?: string;
}

export function MetricGrid({ items }: { items: Metric[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ label, value, note }) => (
        <div key={label} className="min-w-0 rounded-lg border border-ink/10 bg-white p-5">
          <dt className="text-sm text-ink/60">{label}</dt>
          <dd className="mt-3 break-words font-display text-2xl font-semibold leading-tight tabular-nums text-ink">{value}</dd>
          {note && <dd className="mt-1 font-mono text-xs tabular-nums text-ink/45">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export interface DashboardLink {
  label: string;
  href: string;
  icon: LucideIcon;
}

export function DashboardLinks({ items }: { items: DashboardLink[] }) {
  return (
    <Panel>
      <PanelHead title="Akses cepat" />
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="group flex min-h-12 items-center gap-2.5 rounded-md border border-ink/10 px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze">
              <Icon aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0 text-ink/60" />
              <span className="min-w-0 flex-1">{label}</span>
              <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0 text-ink/45 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function DashboardStatus({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'positive' | 'warning' | 'danger' }) {
  const dot = {
    neutral: 'bg-ink/25', positive: 'bg-blaze', warning: 'ring-1 ring-inset ring-ink', danger: 'bg-ink',
  }[tone];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 px-2 py-0.5 text-xs font-medium text-ink">
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

// Lunas = satu-satunya aksen; status lain bertingkat abu.
export const dashboardOrderStatus = {
  paid: { label: 'Lunas', tone: 'positive', color: 'var(--color-blaze)' },
  pending: { label: 'Menunggu pembayaran', tone: 'warning', color: 'var(--color-ink)' },
  expired: { label: 'Kedaluwarsa', tone: 'neutral', color: 'var(--color-mute)' },
  cancelled: { label: 'Dibatalkan', tone: 'danger', color: 'var(--color-text-tertiary)' },
  refunded: { label: 'Dikembalikan', tone: 'neutral', color: 'var(--color-border-hover)' },
} as const;
