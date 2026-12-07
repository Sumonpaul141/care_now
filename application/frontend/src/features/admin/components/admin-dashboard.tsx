'use client';

import { useSession } from '@/shared/providers/session-provider';
import { useDictionary } from '@/shared/providers/locale-provider';

export function AdminDashboard() {
  const { user } = useSession();
  const dictionary = useDictionary();

  const welcome = dictionary.admin.dashboard.welcome.replace(
    '{name}',
    user?.fullName ?? '',
  );

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-teal-600/10 text-teal-700">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-7" aria-hidden>
          <path d="M12 3v18M3 12h18" strokeLinecap="round" />
        </svg>
      </span>
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{welcome}</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        {dictionary.admin.dashboard.subtitle}
      </p>
    </div>
  );
}
