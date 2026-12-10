'use client';

import { useEffect, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, MotionConfig, m } from 'framer-motion';
import {
  Bell, Building2, CalendarDays, ChartNoAxesColumn, ChevronsLeft, ClipboardCheck, Globe, Images, LayoutDashboard, LogOut, Map,
  MapPinned, Megaphone, ReceiptText, ScanLine, ScrollText, Settings, Tag, Tags, Ticket, TicketPercent, Users, UsersRound, Wallet,
  type LucideIcon,
} from 'lucide-react';
import MotionProvider from '@/components/landing/MotionProvider';
import useAuthStore from '@/stores/authStore';
import { MOTION_OK, loadGsap } from '@/lib/gsap';
import { useThemeStore } from '@/stores/themeStore';

type NavItem = { label: string; icon: LucideIcon; href: string; badge?: number; soon?: boolean };
type NavGroup = { title: string; items: NavItem[] };

const ease = [0.22, 1, 0.36, 1] as const;

// Tiap halaman me-mount ulang sidebar; state disimpan di sini agar tidak reset saat pindah halaman.
const memory = { collapsed: false, ready: false };
const WIDTH = { open: 256, collapsed: 76 };

export default function WorkspaceSidebar() {
  const root = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(memory.collapsed);
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null);

  const logout = useAuthStore((state) => state.logout);
  const workspaceTheme = useThemeStore((state) => state.workspaceTheme);
  const isDark = workspaceTheme === 'dark';
  const isOrganizer = pathname.startsWith('/organizer');

  const isActive = (href: string) =>
    pathname === href ||
    (href === '/organizer/concerts' && (pathname.startsWith('/organizer/concerts') || pathname.startsWith('/organizer/festivals')));

  // Menu bertanda soon belum punya endpoint di backend.
  const groups: NavGroup[] = isOrganizer ? [
    { title: 'Ikhtisar', items: [
      { label: 'Dashboard', href: '/organizer', icon: LayoutDashboard },
      { label: 'Notifikasi', href: '/organizer/notifications', icon: Bell },
    ] },
    { title: 'Kelola event', items: [
      { label: 'Event saya', href: '/organizer/concerts', icon: CalendarDays },
      { label: 'Venue & denah kursi', href: '/organizer/seat-map', icon: Map },
      { label: 'Kelas tiket', href: '/organizer/categories', icon: Ticket },
      { label: 'Check-in', href: '/organizer/checkin', icon: ScanLine },
    ] },
    { title: 'Bisnis', items: [
      { label: 'Analitik', href: '/organizer/sales', icon: ChartNoAxesColumn },
      { label: 'Keuangan', href: '/organizer/finance', icon: Wallet },
      { label: 'Promosi', href: '/organizer/promotions', icon: TicketPercent },
    ] },
    { title: 'Organisasi', items: [
      { label: 'Tim', href: '/organizer/team', icon: UsersRound },
      { label: 'Pengaturan', href: '/organizer/settings', icon: Settings },
    ] },
  ] : [
    { title: 'Ikhtisar', items: [{ label: 'Dashboard', href: '/admin', icon: LayoutDashboard }] },
    { title: 'Persetujuan', items: [
      { label: 'Verifikasi organizer', href: '/admin/organizers', icon: Building2, soon: true },
      { label: 'Review event', href: '/admin/approvals', icon: ClipboardCheck },
    ] },
    { title: 'Kelola', items: [
      { label: 'Pengguna', href: '/admin/users', icon: Users },
      { label: 'Log transaksi', href: '/admin/orders', icon: ReceiptText },
    ] },
    { title: 'Master data', items: [
      { label: 'Kategori event', href: '/admin/categories', icon: Tags, soon: true },
      { label: 'Venue & denah', href: '/admin/venues', icon: MapPinned, soon: true },
      { label: 'Tag', href: '/admin/tags', icon: Tag, soon: true },
      { label: 'Wilayah', href: '/admin/regions', icon: Globe, soon: true },
    ] },
    { title: 'Platform', items: [
      { label: 'Banner', href: '/admin/banners', icon: Images, soon: true },
      { label: 'Voucher', href: '/admin/vouchers', icon: TicketPercent, soon: true },
      { label: 'Audit log', href: '/admin/audit-logs', icon: ScrollText, soon: true },
      { label: 'Notifikasi', href: '/admin/notifications', icon: Megaphone, soon: true },
    ] },
  ];
  const settings: NavItem = { label: 'Pengaturan', href: '/admin/settings', icon: Settings, soon: true };

  // Mobile mulai ringkas.
  useEffect(() => {
    if (memory.ready) return;
    memory.ready = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- baca lebar layar setelah hydrate
    if (window.innerWidth < 768) setCollapsed(true);
  }, []);

  useEffect(() => { memory.collapsed = collapsed; }, [collapsed]);

  const showTip = (label: string) => (event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
    if (!collapsed || !root.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTip({ label, top: rect.top + rect.height / 2, left: root.current.getBoundingClientRect().right + 10 });
  };
  const tipProps = (label: string) => ({ onMouseEnter: showTip(label), onFocus: showTip(label), onMouseLeave: () => setTip(null), onBlur: () => setTip(null) });
  // Lebar sidebar dianimasikan GSAP; label memudar agar tidak terpotong kasar.
  const toggle = async (next: boolean) => {
    setTip(null);
    const aside = root.current;
    if (!aside || !window.matchMedia?.(MOTION_OK).matches) { setCollapsed(next); return; }
    const { gsap } = await loadGsap();
    const labels = aside.querySelectorAll('[data-sidebar-label]');
    gsap.killTweensOf([aside, labels]);
    if (next) {
      gsap.to(labels, { opacity: 0, duration: 0.15, ease: 'power1.out' });
      gsap.fromTo(aside, { width: aside.offsetWidth }, {
        width: WIDTH.collapsed, duration: 0.4, ease: 'power3.inOut',
        onComplete: () => { setCollapsed(true); gsap.set(aside, { clearProps: 'width' }); },
      });
    } else {
      flushSync(() => setCollapsed(false));
      gsap.fromTo(aside, { width: WIDTH.collapsed }, {
        width: WIDTH.open, duration: 0.4, ease: 'power3.inOut',
        onComplete: () => { gsap.set(aside, { clearProps: 'width' }); },
      });
      gsap.fromTo(aside.querySelectorAll('[data-sidebar-label]'), { opacity: 0 }, { opacity: 1, duration: 0.25, delay: 0.2, ease: 'power1.out', clearProps: 'opacity' });
    }
  };
  const logoutUser = async () => { await logout(); router.push(isOrganizer ? '/organizer/login' : '/admin/login'); };

  const rowClass = (active: boolean) =>
    `flex h-9 items-center gap-2.5 rounded-sm text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blaze ${collapsed ? 'justify-center' : 'px-3'} ${active ? (isDark ? 'bg-white/10 text-white' : 'bg-paper text-ink ring-1 ring-inset ring-ink/10') : (isDark ? 'text-white hover:bg-white/5' : 'text-ink hover:bg-ink/5')}`;

  const navLink = ({ label, href, icon: Icon, badge, soon }: NavItem) => {
    const active = isActive(href);
    if (soon) {
      return (
        <span aria-disabled="true" aria-label={`${label}, segera hadir`} tabIndex={collapsed ? 0 : undefined} className={`${rowClass(false)} cursor-not-allowed text-ink/35 hover:bg-transparent hover:text-ink/35`} {...tipProps(`${label} (segera)`)}>
          <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
          {!collapsed && <span data-sidebar-label className="min-w-0 flex-1 truncate">{label}</span>}
          {!collapsed && <span data-sidebar-label className="shrink-0 font-mono text-[11px] text-ink/45">Segera</span>}
        </span>
      );
    }
    return (
      <Link href={href} aria-label={collapsed ? label : undefined} aria-current={active ? 'page' : undefined} className={rowClass(active)} {...tipProps(label)}>
        <span className="relative grid size-5 shrink-0 place-items-center">
          <Icon className={`size-4 ${active ? 'text-blaze' : ''}`} strokeWidth={1.5} />
          {collapsed && badge ? <span className="absolute -right-1.5 -top-1.5 size-2 rounded-full bg-blaze" /> : null}
        </span>
        {!collapsed && <span data-sidebar-label className="min-w-0 flex-1 truncate">{label}</span>}
        {!collapsed && badge ? <span data-sidebar-label className="shrink-0 font-mono text-xs tabular-nums text-ink">{badge}</span> : null}
      </Link>
    );
  };

  return (
    <MotionProvider>
      <MotionConfig reducedMotion="user">
        <aside
          ref={root}
          aria-label="Navigasi workspace"
          className={`relative z-20 flex h-full shrink-0 flex-col overflow-hidden border-r border-ink/10 bg-white font-body ${collapsed ? 'w-19' : 'w-64'}`}
        >
          <div className={`flex h-16 shrink-0 items-center border-b ${
            isDark ? 'border-line' : 'border-ink/10'
          } ${collapsed ? 'flex-col justify-center' : 'justify-between px-5'}`}>
            <Link href="/" aria-label="Tixo, kembali ke beranda" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze">
              <span className="relative flex size-8 shrink-0 items-center justify-center">
                <Image
                  src="/LogoTixo.png"
                  alt="Tixo"
                  width={32}
                  height={32}
                  unoptimized
                  className="size-8 object-contain"
                />
              </span>
              {!collapsed && <span data-sidebar-label className="whitespace-nowrap font-display text-lg font-bold text-ink">Tixo{isOrganizer && <span className="ml-2 font-body text-xs font-medium text-ink">Organizer</span>}</span>}
            </Link>
            {!collapsed && <span data-sidebar-label><ToggleButton isDark={isDark} collapsed={collapsed} onClick={() => toggle(true)} /></span>}
          </div>
          {collapsed && <div className="flex justify-center pt-3"><ToggleButton isDark={isDark} collapsed={collapsed} onClick={() => toggle(false)} /></div>}

          <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-3 py-4">
            {groups.map((group) => (
              <div key={group.title}>
                {collapsed
                  ? <div className="mx-2 mb-2 h-px bg-ink/10" />
                  : <p data-sidebar-label className="mb-2 whitespace-nowrap px-3 text-xs font-semibold text-ink">{group.title}</p>}
                <ul className="space-y-0.5">
                  {group.items.map((item) => <li key={item.href}>{navLink(item)}</li>)}
                </ul>
              </div>
            ))}
          </nav>

          <div className={`shrink-0 space-y-1 border-t px-3 py-3 ${isDark ? 'border-line' : 'border-ink/10'}`}>
            {!isOrganizer && navLink(settings)}
            <button type="button" onClick={logoutUser} aria-label={collapsed ? 'Keluar' : undefined} className={`${rowClass(false)} w-full hover:text-ink`} {...tipProps('Keluar')}>
              <LogOut className="size-4 shrink-0" strokeWidth={1.5} />
              {!collapsed && <span data-sidebar-label className="flex-1 text-left">Keluar</span>}
            </button>
          </div>
        </aside>

        <AnimatePresence>
          {tip && (
            <m.div
              key={tip.label}
              role="tooltip"
              initial={{ opacity: 0, x: -6, y: '-50%' }}
              animate={{ opacity: 1, x: 0, y: '-50%' }}
              exit={{ opacity: 0, x: -6, y: '-50%' }}
              transition={{ duration: 0.15, ease }}
              style={{ top: tip.top, left: tip.left }}
              className="pointer-events-none fixed z-50 rounded-sm border border-ink/10 bg-white px-3 py-1.5 font-body text-xs font-medium text-ink shadow-sm"
            >
              {tip.label}
            </m.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </MotionProvider>
  );
}

function ToggleButton({ collapsed, isDark, onClick }: { collapsed: boolean; isDark: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={collapsed ? 'Buka sidebar' : 'Ringkas sidebar'}
      aria-expanded={!collapsed}
      className={`grid size-8 place-items-center rounded-sm transition-colors focus-visible:outline-2 focus-visible:outline-blaze ${isDark ? 'text-white hover:bg-white/5' : 'text-ink hover:bg-ink/5'}`}
    >
      <ChevronsLeft strokeWidth={1.5} className={`size-4 ${collapsed ? 'rotate-180' : ''}`} />
    </button>
  );
}
