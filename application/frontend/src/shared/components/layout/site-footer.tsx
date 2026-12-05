'use client';

import Link from 'next/link';
import { localeHref, routes } from '@/common/constants/routes.constants';
import { useLocale } from '@/shared/providers/locale-provider';

export function SiteFooter() {
  const { locale, dictionary } = useLocale();

  return (
    <footer className="border-t px-6 py-6 text-center text-sm text-muted-foreground">
      <Link
        href={localeHref(locale, routes.hospital.root)}
        className="underline underline-offset-4 hover:text-foreground"
      >
        {dictionary.footer.listHospital}
      </Link>
      <p className="mt-2">{dictionary.footer.emergency}</p>
    </footer>
  );
}
