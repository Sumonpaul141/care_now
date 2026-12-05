import { cn } from '@/common/utils/cn';

/** Small inline feedback box for form-level errors and hints. */
export function FormAlert({
  tone = 'error',
  children,
  className,
}: {
  tone?: 'error' | 'info' | 'success';
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-md border px-3 py-2 text-sm',
        tone === 'error' && 'border-destructive/40 bg-destructive/10 text-destructive',
        tone === 'info' && 'border-border bg-muted text-muted-foreground',
        tone === 'success' &&
          'border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400',
        className,
      )}
    >
      {children}
    </div>
  );
}
