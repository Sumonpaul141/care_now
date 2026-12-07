import { NextResponse, type NextRequest } from 'next/server';
import { defaultLocale, locales, type Locale } from '@/common/i18n/config';

function preferredLocale(header: string | null): Locale {
  if (!header) return defaultLocale;
  const wanted = header
    .split(',')
    .map((part) => part.split(';')[0]?.trim().toLowerCase())
    .filter(Boolean);
  return (wanted.find((value) => locales.includes(value as Locale)) as Locale) ?? defaultLocale;
}

/**
 * Sends every page request to a locale-prefixed URL.
 * `/` becomes `/en` (or `/bn` when the browser asks for it).
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return NextResponse.next();

  const url = request.nextUrl.clone();
  const locale = preferredLocale(request.headers.get('accept-language'));
  // The admin app has no public home page: send the bare root to the admin panel.
  url.pathname = pathname === '/' ? `/${locale}/admin` : `/${locale}${pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
