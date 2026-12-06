'use client';

import { useId, useState, type FormEvent } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { Check, Copy, Crown, KeyRound, Plus, X } from 'lucide-react';
import { DashboardFrame, DashboardHeader, DashboardNotice, Panel, PanelHead, RefreshButton, ease, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import MotionProvider from '@/components/landing/MotionProvider';
import Select from '@/components/ui/Select';
import { useDashboardData } from '@/hooks/useDashboardData';
import { fieldErrorsFrom } from '@/lib/api';
import { addOrganizerMember, fetchOrganizerTeam, removeOrganizerMember, resetOrganizerMemberPassword, setOrganizerMemberRole } from '@/services/dashboardService';
import type { OrganizerTeam as Team, TeamRole } from '@/types/dashboard';
import OrganizerConfirmDialog from './OrganizerConfirmDialog';
import OrganizerDialog from './OrganizerDialog';
import OrganizerField, { organizerInput } from './OrganizerField';

type Access = 'manage' | 'edit' | 'checkin' | 'view';
// Jabatan -> akses; harus sama dengan TEAM_ROLES di backend (utils/organizer-access.ts).
const roles: Record<TeamRole, { label: string; access: Access }> = {
  project_manager: { label: 'Event / Project Manager', access: 'manage' },
  show_director: { label: 'Event Planner / Show Director', access: 'edit' },
  finance_admin: { label: 'Finance & Admin', access: 'edit' },
  creative: { label: 'Creative Team', access: 'edit' },
  marketing: { label: 'Marketing & Sponsorship', access: 'edit' },
  front_of_house: { label: 'FOH / Usher & Guest Relation', access: 'checkin' },
  security: { label: 'Security & Crowd Control', access: 'checkin' },
  stage_manager: { label: 'Stage Manager & Floor Director', access: 'view' },
  technical_crew: { label: 'Technical Crew', access: 'view' },
  production_crew: { label: 'Production & Stage Crew', access: 'view' },
  liaison_officer: { label: 'Liaison Officer (LO)', access: 'view' },
  logistics: { label: 'Runner & Logistics Crew', access: 'view' },
  documentation: { label: 'Documentation Team', access: 'view' },
};
const roleOptions = (Object.keys(roles) as TeamRole[]).map((value) => ({ value, label: roles[value].label }));
const accessLevels: [Access, string, string][] = [
  ['manage', 'Kelola tim + semua akses', 'Tambah, ubah peran, dan hapus anggota, plus semua akses di bawahnya'],
  ['edit', 'Ubah data', 'Kelola event, kelas tiket, denah, promosi, dan scan tiket saat check-in'],
  ['checkin', 'Check-in', 'Scan tiket di pintu masuk dan lihat data'],
  ['view', 'Lihat saja', 'Buka dashboard, analitik, dan keuangan tanpa mengubah apa pun'],
];
const joined = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const initials = (name: string | null, email: string) => (name || email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join('');

function Avatar({ name, email, dark = false }: { name: string | null; email: string; dark?: boolean }) {
  return (
    <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-sm font-semibold ${dark ? 'bg-blaze text-ink' : 'bg-ink/8 text-ink'}`}>
      {initials(name, email)}
    </span>
  );
}

/** Data masuk anggota; kata sandi sementara hanya tampil sekali. */
function Credentials({ email, password, onClose }: { email: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-ink/70">Kirim data masuk ini ke anggota. Kata sandi hanya tampil sekali, minta anggota menggantinya setelah masuk di /organizer/login.</p>
      <dl className="space-y-3 rounded-xl bg-ink p-4 text-white">
        <div><dt className="text-xs text-mute">Email</dt><dd className="break-all font-mono text-sm">{email}</dd></div>
        <div><dt className="text-xs text-mute">Kata sandi sementara</dt><dd className="select-all font-mono text-lg tracking-wide text-blaze">{password}</dd></div>
      </dl>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className={ghostButton} onClick={() => void navigator.clipboard?.writeText(`Email: ${email}\nKata sandi: ${password}`).then(() => setCopied(true))}>
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {copied ? 'Tersalin' : 'Salin'}
        </button>
        <button type="button" onClick={onClose} className={primaryButton}>Selesai</button>
      </div>
    </div>
  );
}

function AddMember({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const uid = useId();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [created, setCreated] = useState<{ email: string; temporary_password: string } | null>(null);
  const fieldErrors = fieldErrorsFrom(error);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      setCreated(await addOrganizerMember({
        email: String(form.get('email')).trim(),
        full_name: String(form.get('full_name')).trim(),
        role: String(form.get('role')) as TeamRole,
      }));
      onSaved();
    } catch (err) {
      setError(err ?? new Error('Gagal menambah anggota. Coba lagi.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <OrganizerDialog title="Tambah anggota" onClose={onClose} busy={submitting} error={error} className="max-w-md">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-4">
          <h2 className="font-display text-lg font-bold">{created ? 'Akun anggota dibuat' : 'Tambah anggota'}</h2>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Tutup" className={ghostButton}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {created ? (
          <Credentials email={created.email} password={created.temporary_password} onClose={onClose} />
        ) : (
          <form autoComplete="off" onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error !== null && <DashboardNotice error>{error instanceof Error ? error.message : 'Gagal menambah anggota. Coba lagi.'}</DashboardNotice>}
            <fieldset disabled={submitting} className="min-w-0 space-y-4">
              <OrganizerField id={`${uid}-full_name`} label="Nama *" error={fieldErrors.full_name}>
                <input id={`${uid}-full_name`} name="full_name" required maxLength={255} className={organizerInput} />
              </OrganizerField>
              <OrganizerField id={`${uid}-email`} label="Email *" error={fieldErrors.email}>
                <input id={`${uid}-email`} name="email" type="email" required maxLength={255} className={organizerInput} />
              </OrganizerField>
              <OrganizerField id={`${uid}-role`} label="Peran *" error={fieldErrors.role}>
                <Select id={`${uid}-role`} name="role" variant="field" defaultValue="front_of_house" options={roleOptions} />
              </OrganizerField>
              <p className="text-xs text-ink/60">Akun baru dibuat dengan kata sandi sementara. Email yang sudah terdaftar di Tixo tidak bisa dipakai</p>
            </fieldset>
            <div className="flex flex-wrap justify-end gap-3 border-t border-ink/10 pt-4">
              <button type="button" onClick={onClose} disabled={submitting} className={ghostButton}>Batal</button>
              <button type="submit" disabled={submitting} className={primaryButton}>{submitting ? 'Menyimpan…' : 'Buat akun'}</button>
            </div>
          </form>
        )}
      </div>
    </OrganizerDialog>
  );
}

function Members({ team, manage, busyId, onRole, onReset, onRemove }: {
  team: Team;
  manage: boolean;
  busyId: string | null;
  onRole: (id: string, role: TeamRole) => void;
  onReset: (member: Team['members'][number]) => void;
  onRemove: (member: Team['members'][number]) => void;
}) {
  const reduced = useReducedMotion();
  return (
    <Panel>
      <PanelHead title="Anggota" subtitle={`${team.members.length + 1} orang di workspace ini`} />
      <ul className="divide-y divide-ink/10">
        {team.owner && (
          <li className="flex items-center gap-3 py-3">
            <Avatar name={team.owner.full_name} email={team.owner.email} dark />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{team.owner.full_name ?? team.owner.email}</p>
              <p className="truncate text-xs text-ink/60">{team.owner.email}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold"><Crown aria-hidden="true" className="size-3.5 text-blaze" /> Pemilik</span>
          </li>
        )}
        {team.members.map((member, index) => (
          <m.li
            key={member.id}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: reduced ? 0 : index * 0.04, ease }}
            className="flex flex-wrap items-center gap-3 py-3"
          >
            <Avatar name={member.full_name} email={member.email} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{member.full_name ?? member.email}</p>
              <p className="truncate text-xs text-ink/60">{member.email} · sejak {joined.format(new Date(member.created_at))}</p>
            </div>
            {manage ? (
              <div className="flex items-center gap-2">
                <Select
                  aria-label={`Peran ${member.full_name ?? member.email}`}
                  variant="field"
                  value={member.role}
                  disabled={busyId === member.id}
                  onChange={(role) => role !== member.role && onRole(member.id, role as TeamRole)}
                  options={roleOptions}
                  className="w-56"
                />
                <button type="button" disabled={busyId === member.id} onClick={() => onReset(member)} aria-label={`Reset kata sandi ${member.full_name ?? member.email}`} title="Reset kata sandi" className={`${ghostButton} px-3`}>
                  <KeyRound className="size-4" aria-hidden="true" />
                </button>
                <button type="button" disabled={busyId === member.id} onClick={() => onRemove(member)} aria-label={`Hapus ${member.full_name ?? member.email}`} className={`${ghostButton} px-3`}>
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : <span className="text-xs font-semibold">{roles[member.role].label}</span>}
          </m.li>
        ))}
      </ul>
      {!team.members.length && <p className="pt-2 text-sm text-ink/60">Belum ada anggota. Tambahkan kru supaya tidak semua orang memakai akun pemilik</p>}
    </Panel>
  );
}

function Permissions() {
  return (
    <Panel>
      <PanelHead title="Peran & akses" subtitle="Pemilik selalu punya semua akses" />
      <ul className="divide-y divide-ink/10">
        {accessLevels.map(([access, label, hint]) => (
          <li key={access} className="py-3">
            <p className="text-sm font-semibold">{label}</p>
            <p className="mt-0.5 text-xs text-ink/60">{hint}</p>
            <p className="mt-2 flex flex-wrap gap-1.5">
              {roleOptions.filter(({ value }) => roles[value].access === access).map(({ value, label: role }) => (
                <span key={value} className="rounded-full border border-ink/10 px-2.5 py-1 text-xs">{role}</span>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export default function OrganizerTeam() {
  const { data, status, refresh } = useDashboardData(fetchOrganizerTeam);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Team['members'][number] | null>(null);
  const [resetting, setResetting] = useState<Team['members'][number] | null>(null);
  const [newPassword, setNewPassword] = useState<{ email: string; password: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const manage = data?.me === 'owner' || data?.me === 'project_manager';

  async function run(id: string, action: () => Promise<unknown>) {
    setBusyId(id);
    setActionError(null);
    try {
      await action();
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Aksi gagal. Coba lagi.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <MotionProvider>
      <DashboardFrame>
        <DashboardHeader title="Tim" subtitle="Beri kru akun sendiri dengan peran sesuai tugasnya">
          {manage && (
            <button type="button" onClick={() => setAdding(true)} className={primaryButton}>
              <Plus className="size-4" aria-hidden="true" /> Tambah anggota
            </button>
          )}
        </DashboardHeader>
        {actionError && <DashboardNotice error>{actionError}</DashboardNotice>}
        {status === 'error' && <DashboardNotice error>Data tim gagal dimuat. Pilih Segarkan untuk mencoba lagi.</DashboardNotice>}
        {status === 'loading' && !data && <DashboardNotice>Memuat tim…</DashboardNotice>}
        {data && (
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <Members
              team={data}
              manage={manage}
              busyId={busyId}
              onRole={(id, role) => void run(id, () => setOrganizerMemberRole(id, role))}
              onReset={setResetting}
              onRemove={setRemoving}
            />
            <Permissions />
          </div>
        )}
        <div className="flex justify-end"><RefreshButton loading={status === 'loading'} refresh={refresh} /></div>
        {adding && <AddMember onClose={() => setAdding(false)} onSaved={refresh} />}
        {resetting && (
          <OrganizerConfirmDialog
            title="Reset kata sandi?"
            description={`Kata sandi ${resetting.full_name ?? resetting.email} diganti kata sandi sementara baru, dan semua sesi masuknya dikeluarkan.`}
            action="Ganti"
            busy={busyId === resetting.id}
            onConfirm={() => void run(resetting.id, async () => {
              const { temporary_password } = await resetOrganizerMemberPassword(resetting.id);
              setNewPassword({ email: resetting.email, password: temporary_password });
            }).then(() => setResetting(null))}
            onCancel={() => setResetting(null)}
          />
        )}
        {newPassword && (
          <OrganizerDialog title="Kata sandi baru" onClose={() => setNewPassword(null)} className="max-w-md">
            <div className="p-5 sm:p-6">
              <h2 className="border-b border-ink/10 pb-4 font-display text-lg font-bold">Kata sandi baru</h2>
              <Credentials email={newPassword.email} password={newPassword.password} onClose={() => setNewPassword(null)} />
            </div>
          </OrganizerDialog>
        )}
        {removing && (
          <OrganizerConfirmDialog
            title="Hapus anggota?"
            description={`${removing.full_name ?? removing.email} tidak bisa masuk lagi ke workspace ini. Akunnya dinonaktifkan.`}
            action="Hapus"
            busy={busyId === removing.id}
            onConfirm={() => void run(removing.id, () => removeOrganizerMember(removing.id)).then(() => setRemoving(null))}
            onCancel={() => setRemoving(null)}
          />
        )}
      </DashboardFrame>
    </MotionProvider>
  );
}
