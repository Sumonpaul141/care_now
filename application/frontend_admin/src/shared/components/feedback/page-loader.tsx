import { useDictionary } from '@/shared/providers/locale-provider';

/** Full-page loading state used while the session is being restored. */
export function PageLoader({ label }: { label?: string }) {
  const dictionary = useDictionary();

  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-muted-foreground">
      <span
        className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        aria-hidden
      />
      {label ?? dictionary.common.loading}
    </div>
  );
}
