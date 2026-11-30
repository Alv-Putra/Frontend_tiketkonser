'use client';

import type { ReactNode } from 'react';

export interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  subtext?: ReactNode;
  trend?: 'up' | 'down' | 'flat' | string;
  trendText?: ReactNode;
}

export default function StatCard({ label, value, subtext, trendText }: StatCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-ink/10 bg-white p-5">
      <span className="text-sm text-ink/60">{label}</span>
      <div className="font-display text-2xl font-semibold leading-tight tabular-nums text-ink">{value}</div>
      {(trendText || subtext) && (
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs tabular-nums text-ink/45">
          {trendText && <span className="text-ink">{trendText}</span>}
          {subtext}
        </div>
      )}
    </div>
  );
}
