import Link from 'next/link';
import { getDictionary, isLocale } from '@/common/i18n/config';
import { routes, localeHref } from '@/common/constants/routes.constants';
import { Button } from '@/shared/components/ui/button';
import { LocaleSwitcher } from '@/shared/components/layout/locale-switcher';
import { HealthCheck } from './health-check';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const active = isLocale(locale) ? locale : 'en';
  const dictionary = await getDictionary(active);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
          <Link href={localeHref(active, routes.home)} className="text-lg font-semibold">
            {dictionary.app.name}
          </Link>
          <LocaleSwitcher current={active} />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6 px-6 py-20">
        <p className="text-sm font-medium text-muted-foreground">{dictionary.app.tagline}</p>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          {dictionary.home.heading}
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">{dictionary.home.description}</p>
        <div>
          <Button asChild size="lg">
            <Link href={localeHref(active, routes.search)}>{dictionary.home.cta}</Link>
          </Button>
        </div>
        <HealthCheck />
      </main>

      <footer className="border-t px-6 py-6 text-center text-sm text-muted-foreground">
        {dictionary.footer.emergency}
      </footer>
    </div>
  );
}
