import { parseNumber } from '@nb/i18n';
import { parseLength, type LengthUnit, type Quantity } from '@nb/measure';

/**
 * Edit Measurement (double-click a measurement): how much to grow or shrink it so it reads the
 * value typed instead of `now`, what it reads now in the units shown. A length grows with the
 * value; an area or a volume, which follow the plan, with its square root (a volume's depth stays).
 * A length may be typed in any unit (`2500mm`, `8' 6"`); a number alone is in `unit`, the page's.
 * An area or volume is a number in the units shown, which may follow it (`25 m²`).
 * Null when the text is not a value above zero, or the measurement is not one that can be resized.
 */
export function measureResizeFactor(quantity: Quantity, now: number, typed: string, unit: LengthUnit): number | null {
  if (!(now > 0) || !Number.isFinite(now)) return null;
  if (quantity !== 'length' && quantity !== 'area' && quantity !== 'volume') return null;
  const value = quantity === 'length' ? parseLength(typed, unit) : parseNumber(typed.trim().replace(/\s*[^\d.,\s+-].*$/, ''));
  if (value === null || !Number.isFinite(value) || !(value > 0)) return null;
  const ratio = value / now;
  return quantity === 'length' ? ratio : Math.sqrt(ratio);
}
