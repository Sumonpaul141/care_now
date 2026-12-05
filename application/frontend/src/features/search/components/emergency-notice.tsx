'use client';

import { Button } from '@/shared/components/ui/button';
import { useDictionary } from '@/shared/providers/locale-provider';

/** FR-SR-09: every search/detail page surfaces the hospital emergency number. */
export function EmergencyNotice({ phone }: { phone: string }) {
  const dictionary = useDictionary();
  if (!phone) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-destructive">
          {dictionary.search.emergency.title}
        </p>
        <p className="text-sm text-muted-foreground">{dictionary.search.emergency.body}</p>
      </div>
      <Button asChild size="sm" variant="destructive">
        <a href={`tel:${phone.replace(/\s+/g, '')}`}>{dictionary.search.emergency.call}</a>
      </Button>
    </div>
  );
}
