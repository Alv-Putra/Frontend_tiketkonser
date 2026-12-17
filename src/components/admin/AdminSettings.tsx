'use client';

import { useId, useState, type FormEvent } from 'react';
import { KeyRound, Save } from 'lucide-react';
import { DashboardFrame, DashboardHeader, DashboardNotice, DashboardStatus, Panel, PanelHead, RefreshButton, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import OrganizerField, { organizerInput } from '@/components/organizer/OrganizerField';
import Select from '@/components/ui/Select';
import { useDashboardData } from '@/hooks/useDashboardData';
import { fieldErrorsFrom } from '@/lib/api';
import authService from '@/services/authService';
import { fetchAuthProfile, requestAuthPasswordReset, updateAuthProfile } from '@/services/dashboardService';
import useAuthStore from '@/stores/authStore';
import type { AdminProfile } from '@/types/dashboard';

function SettingsForm({ profile, onSaved }: { profile: AdminProfile; onSaved: (updated: AdminProfile) => void }) {
  const uid = useId();
  const hydrate = useAuthStore((state) => state.hydrate);
  const [gender, setGender] = useState(profile.gender ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [savedNotice, setSavedNotice] = useState('');

  const [resetBusy, setResetBusy] = useState(false);
  const [resetNotice, setResetNotice] = useState('');
  const [resetError, setResetError] = useState('');

  const fieldErrors = fieldErrorsFrom(error);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const val = (key: string) => String(form.get(key) ?? '').trim();

    setSaving(true);
    setError(null);
    setSavedNotice('');
    try {
      const updated = await updateAuthProfile({
        full_name: val('full_name') || undefined,
        phone: val('phone') || null,
        gender: (gender || null) as AdminProfile['gender'],
        birth_date: val('birth_date') || null,
        address: val('address') || null,
      });
      if (updated.full_name) {
        authService.updateProfileLocal({ full_name: updated.full_name, name: updated.full_name });
        hydrate();
      }
      setSavedNotice('Profil admin berhasil diperbarui.');
      onSaved(updated);
    } catch (err) {
      setError(err ?? new Error('Gagal menyimpan perubahan profil.'));
    } finally {
      setSaving(false);
    }
  }

  async function sendResetLink() {
    setResetBusy(true);
    setResetNotice('');
    setResetError('');
    try {
      await requestAuthPasswordReset(profile.email);
      setResetNotice(`Tautan reset kata sandi telah dikirim ke ${profile.email}.`);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Gagal mengirim tautan reset kata sandi.');
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Panel>
        <PanelHead title="Profil administrator" subtitle="Perubahan disimpan langsung ke profil akun Anda." />
        <form onSubmit={handleSubmit} className="space-y-4">
          {savedNotice && <DashboardNotice>{savedNotice}</DashboardNotice>}
          {error !== null && <DashboardNotice error>{error instanceof Error ? error.message : 'Gagal menyimpan profil.'}</DashboardNotice>}
          <fieldset disabled={saving} className="min-w-0 space-y-4">
            <OrganizerField id={`${uid}-full_name`} label="Nama lengkap *" error={fieldErrors.full_name}>
              <input
                id={`${uid}-full_name`}
                name="full_name"
                required
                minLength={2}
                maxLength={100}
                defaultValue={profile.full_name ?? ''}
                placeholder="Nama lengkap admin"
                className={organizerInput}
              />
            </OrganizerField>

            <div className="grid gap-3 sm:grid-cols-2">
              <OrganizerField id={`${uid}-phone`} label="Nomor telepon" error={fieldErrors.phone}>
                <input
                  id={`${uid}-phone`}
                  name="phone"
                  type="tel"
                  defaultValue={profile.phone ?? ''}
                  placeholder="Contoh: 081234567890"
                  className={organizerInput}
                />
              </OrganizerField>

              <OrganizerField id={`${uid}-gender`} label="Jenis kelamin" error={fieldErrors.gender}>
                <Select
                  id={`${uid}-gender`}
                  variant="field"
                  value={gender}
                  onChange={setGender}
                  options={[
                    { value: '', label: 'Tidak disebutkan' },
                    { value: 'male', label: 'Laki-laki' },
                    { value: 'female', label: 'Perempuan' },
                    { value: 'other', label: 'Lainnya' },
                  ]}
                />
              </OrganizerField>
            </div>

            <OrganizerField id={`${uid}-birth_date`} label="Tanggal lahir" error={fieldErrors.birth_date}>
              <input
                id={`${uid}-birth_date`}
                name="birth_date"
                type="date"
                defaultValue={profile.birth_date ? profile.birth_date.slice(0, 10) : ''}
                className={organizerInput}
              />
            </OrganizerField>

            <OrganizerField id={`${uid}-address`} label="Alamat" error={fieldErrors.address}>
              <textarea
                id={`${uid}-address`}
                name="address"
                rows={3}
                maxLength={500}
                defaultValue={profile.address ?? ''}
                placeholder="Alamat kantor atau korespondensi"
                className={organizerInput}
              />
            </OrganizerField>
          </fieldset>

          <div className="flex justify-end border-t border-ink/10 pt-4">
            <button type="submit" disabled={saving} className={primaryButton}>
              <Save className="size-4" aria-hidden="true" />
              {saving ? 'Menyimpan…' : 'Simpan profil'}
            </button>
          </div>
        </form>
      </Panel>

      <div className="space-y-4">
        <Panel>
          <PanelHead title="Informasi akun" />
          <dl className="divide-y divide-ink/10 text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-ink/60">Email</dt>
              <dd className="min-w-0 font-medium wrap-anywhere">{profile.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-ink/60">Peran</dt>
              <dd><DashboardStatus label={profile.role === 'admin' ? 'Administrator' : profile.role} tone="positive" /></dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-ink/60">ID akun</dt>
              <dd className="font-mono text-xs text-ink/70 wrap-anywhere">{profile.public_id}</dd>
            </div>
          </dl>
        </Panel>

        <Panel className="space-y-3">
          <PanelHead title="Keamanan kata sandi" subtitle="Kirim tautan pengaturan ulang kata sandi ke email akun admin." />
          {resetNotice && <DashboardNotice>{resetNotice}</DashboardNotice>}
          {resetError && <DashboardNotice error>{resetError}</DashboardNotice>}
          <button type="button" disabled={resetBusy} onClick={() => void sendResetLink()} className={`${ghostButton} w-full`}>
            <KeyRound className="size-4" aria-hidden="true" />
            {resetBusy ? 'Mengirim tautan…' : 'Kirim tautan reset kata sandi'}
          </button>
        </Panel>
      </div>
    </div>
  );
}

export default function AdminSettings() {
  const { data, status, refresh } = useDashboardData(fetchAuthProfile);

  return (
    <DashboardFrame>
      <DashboardHeader title="Pengaturan" subtitle="Kelola profil administrator dan keamanan akun.">
        <RefreshButton loading={status === 'loading'} refresh={refresh} />
      </DashboardHeader>

      {status === 'loading' && !data && <DashboardNotice>Memuat profil admin…</DashboardNotice>}
      {status === 'error' && (
        <DashboardNotice error>
          {data ? 'Pembaruan gagal. Data terakhir masih ditampilkan.' : 'Profil admin gagal dimuat. Pilih Segarkan untuk mencoba lagi.'}
        </DashboardNotice>
      )}
      {data && <SettingsForm key={data.public_id} profile={data} onSaved={() => { void refresh(); }} />}
    </DashboardFrame>
  );
}
