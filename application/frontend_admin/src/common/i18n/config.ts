export const locales = ['en', 'bn'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

export type Dictionary = typeof import('./messages/en.json');

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  const messages = await import(`./messages/${locale}.json`);
  return messages.default as Dictionary;
}
