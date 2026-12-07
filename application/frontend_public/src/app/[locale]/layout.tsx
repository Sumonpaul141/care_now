import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDictionary, isLocale, locales } from '@/common/i18n/config';
import { AppProviders } from '@/shared/providers/app-providers';
import { LocaleProvider } from '@/shared/providers/locale-provider';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Care Now',
  description: 'Critical care bed availability and reservation.',
};

export function generateStaticParams(): { locale: string }[] {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dictionary = await getDictionary(locale);

  return (
    <html lang={locale}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AppProviders>
          <LocaleProvider locale={locale} dictionary={dictionary}>
            {children}
          </LocaleProvider>
        </AppProviders>
      </body>
    </html>
  );
}
