/**
 * Backend prices are stored in minor units (poisha). The UI works in BDT and
 * converts at the boundary.
 */
export function formatMoneyMinor(minor: number, locale: string): string {
  const value = minor / 100;
  try {
    return new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-BD', {
      style: 'currency',
      currency: 'BDT',
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `৳${value.toFixed(2)}`;
  }
}

/** Parses a BDT amount from a form field into minor units, or NaN when invalid. */
export function toMinorUnits(value: string): number {
  const amount = Number.parseFloat(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : Number.NaN;
}

/** Formats minor units as a plain BDT input value (two decimals). */
export function toMajorUnits(minor: number): string {
  return (minor / 100).toFixed(2);
}
