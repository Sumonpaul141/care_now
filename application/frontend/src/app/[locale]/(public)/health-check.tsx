'use client';

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/common/api/api-client';
import { endpoints } from '@/common/api/endpoints';
import { cn } from '@/common/utils/cn';
import { useDictionary } from '@/shared/providers/locale-provider';

interface Health {
  status: string;
  uptime: number;
}

/** Smoke test for the API contract: envelope parsing, CORS and error toasts. */
export function HealthCheck() {
  const dictionary = useDictionary();
  const { data, isPending, isError } = useQuery({
    queryKey: ['health'],
    queryFn: () => apiRequest<Health>(endpoints.health),
    refetchInterval: 60_000,
    retry: false,
  });

  const label = isPending
    ? dictionary.status.checking
    : isError || !data
      ? dictionary.status.offline
      : dictionary.status.online;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-sm',
        isPending && 'text-muted-foreground',
        !isPending && isError && 'text-destructive',
        !isPending && !isError && 'text-emerald-600',
      )}
    >
      <span className="size-2 rounded-full bg-current" aria-hidden />
      {label}
    </span>
  );
}
