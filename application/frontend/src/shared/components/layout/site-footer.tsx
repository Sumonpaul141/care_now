'use client';

import { useDictionary } from '@/shared/providers/locale-provider';

export function SiteFooter() {
  const dictionary = useDictionary();

  return (
    <footer className="border-t px-6 py-6 text-center text-sm text-muted-foreground">
      {dictionary.footer.emergency}
    </footer>
  );
}
