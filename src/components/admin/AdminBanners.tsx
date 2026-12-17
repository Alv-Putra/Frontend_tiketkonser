'use client';

import { useId, useState, type FormEvent } from 'react';
import { ExternalLink, ImageOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { DashboardFrame, DashboardHeader, DashboardNotice, DashboardStatus, Panel, RefreshButton, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import OrganizerConfirmDialog from '@/components/organizer/OrganizerConfirmDialog';
import OrganizerDialog from '@/components/organizer/OrganizerDialog';
import OrganizerField, { organizerInput } from '@/components/organizer/OrganizerField';
import { useDashboardData } from '@/hooks/useDashboardData';
import { fieldErrorsFrom } from '@/lib/api';
import { createAdminBanner, deleteAdminBanner, fetchAdminBanners, updateAdminBanner } from '@/services/dashboardService';
import type { AdminBanner } from '@/types/dashboard';

function BannerPreview({ src, alt }: { src: string; alt: string }) {
  const [broken, setBroken] = useState(false);

  if (broken || !src) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-md border border-ink/10 bg-paper text-xs text-ink/50">
        <ImageOff className="size-5" aria-hidden="true" />
        <span>Pratinjau tidak tersedia</span>
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-md border border-ink/10 bg-paper">
      {/* Banner memakai URL eksternal bebas domain dari backend; img langsung menghindari error remotePatterns. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onError={() => setBroken(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function BannerForm({ initial, onClose, onSaved }: {
  initial: AdminBanner | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const uid = useId();
  const [imageUrl, setImageUrl] = useState(initial?.image ?? '');
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const fieldErrors = fieldErrorsFrom(error);
  const editing = Boolean(initial);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const val = (key: string) => String(form.get(key) ?? '').trim();
    const title = val('title');
    const url = val('url');
    const sortRaw = val('sort_order');

    const payload = {
      title: title || null,
      image: val('image'),
      url: url || null,
      is_active: isActive,
      sort_order: sortRaw ? Number(sortRaw) : 0,
    };

    setSubmitting(true);
    setError(null);
    try {
      if (initial) {
        await updateAdminBanner(initial.id, payload);
        onSaved('Banner berhasil diperbarui');
      } else {
        await createAdminBanner(payload);
        onSaved('Banner baru berhasil ditambahkan');
      }
      onClose();
    } catch (err) {
      setError(err ?? new Error('Gagal menyimpan banner.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <OrganizerDialog title={editing ? 'Ubah banner' : 'Tambah banner'} onClose={onClose} busy={submitting} error={error} className="max-w-lg">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-4">
          <h2 className="font-display text-lg font-bold">{editing ? 'Ubah banner' : 'Tambah banner'}</h2>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Tutup" className={ghostButton}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error !== null && <DashboardNotice error>{error instanceof Error ? error.message : 'Gagal menyimpan banner.'}</DashboardNotice>}
          <fieldset disabled={submitting} className="min-w-0 space-y-4">
            <OrganizerField id={`${uid}-title`} label="Judul banner" error={fieldErrors.title}>
              <input id={`${uid}-title`} name="title" defaultValue={initial?.title ?? ''} maxLength={150} placeholder="Opsional, mis. Promo Akhir Pekan" className={organizerInput} />
            </OrganizerField>

            <OrganizerField id={`${uid}-image`} label="URL gambar *" error={fieldErrors.image}>
              <input
                id={`${uid}-image`}
                name="image"
                type="url"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className={organizerInput}
              />
            </OrganizerField>

            {/^https?:\/\/.+/.test(imageUrl.trim()) && (
              <BannerPreview key={imageUrl} src={imageUrl.trim()} alt="Pratinjau banner" />
            )}

            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
              <OrganizerField id={`${uid}-url`} label="Tautan tujuan (opsional)" error={fieldErrors.url}>
                <input id={`${uid}-url`} name="url" type="url" defaultValue={initial?.url ?? ''} placeholder="https://..." className={organizerInput} />
              </OrganizerField>
              <OrganizerField id={`${uid}-sort_order`} label="Urutan tampil" error={fieldErrors.sort_order}>
                <input id={`${uid}-sort_order`} name="sort_order" type="number" min={0} defaultValue={initial?.sort_order ?? 0} inputMode="numeric" className={organizerInput} />
              </OrganizerField>
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="size-4 accent-blaze"
              />
              Aktifkan banner di beranda aplikasi
            </label>
          </fieldset>

          <div className="flex flex-wrap justify-end gap-3 border-t border-ink/10 pt-4">
            <button type="button" onClick={onClose} disabled={submitting} className={ghostButton}>Batal</button>
            <button type="submit" disabled={submitting} className={primaryButton}>
              {submitting ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Simpan banner'}
            </button>
          </div>
        </form>
      </div>
    </OrganizerDialog>
  );
}

function BannerList({ search, page, onPage, onEdit, onNotice }: {
  search: string;
  page: number;
  onPage: (page: number) => void;
  onEdit: (banner: AdminBanner) => void;
  onNotice: (message: string) => void;
}) {
  const { data, status, refresh } = useDashboardData(() =>
    fetchAdminBanners({ search: search.trim() || undefined, page, limit: 12 }),
  );
  const [deleting, setDeleting] = useState<AdminBanner | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function toggleActive(banner: AdminBanner) {
    setBusyId(banner.id);
    setActionError(null);
    try {
      await updateAdminBanner(banner.id, { is_active: !banner.is_active });
      onNotice(banner.is_active ? 'Banner dinonaktifkan' : 'Banner diaktifkan');
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengubah status banner.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusyId(deleting.id);
    setActionError(null);
    try {
      await deleteAdminBanner(deleting.id);
      setDeleting(null);
      onNotice('Banner berhasil dihapus');
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menghapus banner.');
      setDeleting(null);
    } finally {
      setBusyId(null);
    }
  }

  if (!data) {
    return status === 'error' ? (
      <div className="flex flex-wrap items-center gap-3">
        <DashboardNotice error>Daftar banner gagal dimuat. Pilih Segarkan untuk mencoba lagi.</DashboardNotice>
        <RefreshButton loading={false} refresh={refresh} />
      </div>
    ) : <DashboardNotice>Memuat banner…</DashboardNotice>;
  }

  const banners = data.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60">
          <span className="font-mono tabular-nums text-ink">{data.total}</span> banner tersimpan
        </p>
        <RefreshButton loading={status === 'loading'} refresh={refresh} />
      </div>

      {actionError && <DashboardNotice error>{actionError}</DashboardNotice>}
      {status === 'error' && <DashboardNotice error>Pembaruan gagal. Data terakhir masih ditampilkan.</DashboardNotice>}

      {banners.length ? (
        <>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {banners.map((banner) => (
              <li key={banner.id}>
                <Panel className={`flex h-full flex-col gap-4 ${banner.is_active ? '' : 'opacity-75'}`}>
                  <BannerPreview key={banner.image} src={banner.image} alt={banner.title || 'Banner Tixo'} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-base font-semibold text-ink">{banner.title || 'Tanpa judul'}</h2>
                      <p className="mt-0.5 font-mono text-xs tabular-nums text-ink/50">Urutan #{banner.sort_order}</p>
                    </div>
                    <DashboardStatus label={banner.is_active ? 'Aktif' : 'Nonaktif'} tone={banner.is_active ? 'positive' : 'neutral'} />
                  </div>
                  {banner.url && (
                    <a
                      href={banner.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-w-0 items-center gap-1.5 text-xs text-blaze hover:underline focus-visible:outline-2 focus-visible:outline-blaze"
                    >
                      <span className="truncate">{banner.url}</span>
                      <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                  <div className="mt-auto flex flex-wrap gap-2 pt-1">
                    <button type="button" disabled={busyId === banner.id} onClick={() => onEdit(banner)} className={`${ghostButton} min-h-11 px-3 text-xs`}>
                      <Pencil className="size-3.5" aria-hidden="true" />Ubah
                    </button>
                    <button type="button" disabled={busyId === banner.id} onClick={() => void toggleActive(banner)} className={`${ghostButton} min-h-11 px-3 text-xs`}>
                      {banner.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button type="button" disabled={busyId === banner.id} onClick={() => setDeleting(banner)} aria-label={`Hapus ${banner.title || 'banner'}`} className={`${ghostButton} min-h-11 px-3 text-xs`}>
                      <Trash2 className="size-3.5" aria-hidden="true" />Hapus
                    </button>
                  </div>
                </Panel>
              </li>
            ))}
          </ul>

          {data.totalPages > 1 && (
            <nav aria-label="Halaman daftar banner" className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" className={ghostButton} disabled={page === 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
              <span className="font-mono text-xs tabular-nums text-ink/60">{page} / {data.totalPages}</span>
              <button type="button" className={ghostButton} disabled={page >= data.totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
            </nav>
          )}
        </>
      ) : (
        <section className="rounded-lg border border-ink/10 bg-white px-5 py-12 text-center">
          <p className="font-medium">{search.trim() ? 'Banner tidak ditemukan' : 'Belum ada banner'}</p>
          <p className="mt-1 text-sm text-ink/60">
            {search.trim() ? 'Coba kata kunci judul yang lain.' : 'Tambahkan banner pertama untuk ditampilkan di halaman utama aplikasi.'}
          </p>
        </section>
      )}

      {deleting && (
        <OrganizerConfirmDialog
          title="Hapus banner?"
          description={`Banner "${deleting.title || 'Tanpa judul'}" akan dihapus permanen.`}
          action="Hapus"
          busy={busyId === deleting.id}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

export default function AdminBanners() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<AdminBanner | null | 'new'>(null);
  const [notice, setNotice] = useState('');

  return (
    <DashboardFrame>
      <DashboardHeader title="Banner" subtitle="Kelola banner promosi yang tampil di beranda aplikasi mobile">
        <label className="sr-only" htmlFor="cari-banner">Cari banner</label>
        <input
          id="cari-banner"
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Cari judul banner"
          className={`${organizerInput} sm:w-56`}
        />
        <button type="button" onClick={() => setEditing('new')} className={primaryButton}>
          <Plus className="size-4" aria-hidden="true" />Tambah banner
        </button>
      </DashboardHeader>

      {notice && <DashboardNotice>{notice}</DashboardNotice>}

      <BannerList
        key={`${search}-${page}-${version}`}
        search={search}
        page={page}
        onPage={setPage}
        onEdit={(banner) => setEditing(banner)}
        onNotice={setNotice}
      />

      {editing !== null && (
        <BannerForm
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => { setNotice(message); setVersion((v) => v + 1); }}
        />
      )}
    </DashboardFrame>
  );
}
