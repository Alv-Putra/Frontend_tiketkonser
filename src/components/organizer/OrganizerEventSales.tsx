export const eventStatuses = {
  draft: { label: 'Draf', tone: 'neutral' },
  pending_review: { label: 'Menunggu persetujuan', tone: 'warning' },
  published: { label: 'Dipublikasikan', tone: 'positive' },
  rejected: { label: 'Ditolak', tone: 'danger' },
  ongoing: { label: 'Berlangsung', tone: 'positive' },
  completed: { label: 'Selesai', tone: 'neutral' },
  cancelled: { label: 'Dibatalkan', tone: 'danger' },
} as const;
