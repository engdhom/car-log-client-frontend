// Field rules of FR-8 (D-46 to D-55, D-69). The server checks again and returns the same rule codes.
import { trimLeadingZeros, type PlateValue } from '@carlog/ui-package';
import { toWesternDigits } from '../../shared/utils/digits';

const length = (text: string) => [...text].length;

/** Trimmed text, or null when empty. */
export const cleanText = (text: string) => (text.trim() ? text.trim() : null);

export function otherNameRule(text: string, minimum: number, maximum: number, code: string): string | null {
  const trimmed = text.trim();
  return length(trimmed) < minimum || length(trimmed) > maximum ? code : null;
}

/** One message under the plate: letters first, then digits. */
export function plateRule({ letters, digits }: PlateValue): string | null {
  if (!letters) return 'PlateLettersRequired';
  if (length(letters) > 3) return 'PlateLettersInvalid';
  if (!digits) return 'PlateDigitsRequired';
  if (!/^\d{1,4}$/.test(digits)) return 'PlateDigitsInvalid';
  if (/^0+$/.test(digits)) return 'PlateDigitsAllZeros';
  return null;
}

/** Leading zeros removed before saving (D-69): «0123» → «123». */
export const cleanPlate = (plate: PlateValue): PlateValue => ({ letters: plate.letters, digits: trimLeadingZeros(plate.digits) });

export const nicknameRule = (text: string) => (length(text.trim()) > 30 ? 'NicknameLength' : null);

/** Trimmed, upper-cased, digits converted (D-53). */
export const cleanVin = (text: string) => toWesternDigits(text).trim().toUpperCase();

export function vinRule(text: string): string | null {
  const vin = cleanVin(text);
  if (!vin) return null;
  if (/[IOQ]/.test(vin)) return 'VinForbiddenLetters';
  return /^[A-Z0-9]{17}$/.test(vin) ? null : 'VinLength';
}

export const odometerRule = (kilometres: number | null) =>
  kilometres !== null && (kilometres < 0 || kilometres > 2_000_000) ? 'OdometerRange' : null;
