'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { LocaleSwitcher } from '@/shared/components/layout/locale-switcher';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4" aria-hidden>
      <rect x="3" y="3" width="7" height="8" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="11" width="7" height="10" rx="1.5" />
    </svg>
  );
}

function HospitalIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4" aria-hidden>
      <path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" strokeLinecap="round" />
      <path d="M12 7v6M9 10h6" strokeLinecap="round" />
      <path d="M9 21v-4h6v4" strokeLinecap="round" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4" aria-hidden>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" strokeLinecap="round" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6M17 14.4a5.5 5.5 0 0 1 3.5 5.1" strokeLinecap="round" />
    </svg>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { locale, dictionary } = useLocale();
  const { user, signOut } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const rootHref = localeHref(locale, routes.admin.root);
  const hospitalsHref = localeHref(locale, routes.admin.hospitals);
  const usersHref = localeHref(locale, routes.admin.users);

  const navItems = [
    { href: rootHref, label: dictionary.admin.nav.dashboard, icon: <DashboardIcon /> },
    { href: hospitalsHref, label: dictionary.admin.nav.hospitals, icon: <HospitalIcon /> },
    { href: usersHref, label: dictionary.admin.nav.users, icon: <UsersIcon /> },
  ];

  function isActive(href: string): boolean {
    if (href === rootHref) return pathname === rootHref;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const pageTitle = pathname.startsWith(hospitalsHref)
    ? dictionary.admin.hospitals.title
    : pathname.startsWith(usersHref)
      ? dictionary.admin.users.title
      : dictionary.admin.nav.dashboard;

  async function handleSignOut(): Promise<void> {
    await signOut();
    router.push(localeHref(locale, routes.login));
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 md:flex-row">
      <aside className="flex shrink-0 flex-col bg-slate-900 text-slate-300 md:min-h-screen md:w-64">
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-teal-500/15 text-teal-400">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5" aria-hidden>
              <path d="M12 3v18M3 12h18" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-semibold text-white">{dictionary.app.name}</p>
            <p className="text-xs text-slate-400">{dictionary.admin.panel}</p>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0" aria-label={dictionary.admin.panel}>
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={
                  active
                    ? 'flex items-center gap-3 whitespace-nowrap rounded-md bg-slate-800 px-3 py-2 text-sm font-medium text-white'
                    : 'flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm text-slate-400 transition-colors hover:bg-slate-800/60 hover:text-white'
                }
              >
                <span className={active ? 'text-teal-400' : ''}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden px-5 py-5 text-xs text-slate-500 md:block">
          {dictionary.admin.dashboard.subtitle}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">{pageTitle}</h1>

          <div className="flex items-center gap-3">
            <LocaleSwitcher current={locale} />
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-teal-600 text-xs font-semibold text-white">
                {user ? initials(user.fullName) : '—'}
              </span>
              <div className="leading-tight">
                <p className="text-sm font-medium text-slate-900">{user?.fullName}</p>
                <p className="text-xs text-slate-500">
                  {user ? dictionary.profile.roles[user.role] : dictionary.admin.panel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {dictionary.nav.logout}
            </button>
          </div>
        </header>

        <main className="flex-1 px-5 py-6">{children}</main>
      </div>
    </div>
  );
}
