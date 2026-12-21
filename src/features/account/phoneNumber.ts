// Mobile number rules of FR-6 and D-13. The server normalises and checks again.
import { toWesternDigits } from '../../shared/utils/digits';

export const SAUDI_DIAL_CODE = '+966';

/**
 * Country codes for the mobile field. The reference list has no dial codes yet (Backend Developer, 21 Dec 2026),
 * so this fixed list is used: Saudi Arabia first, then the Gulf, then other common codes.
 */
export const DIAL_CODES = [
  '+966', '+971', '+965', '+973', '+974', '+968', '+967', '+962', '+963', '+961', '+964', '+970',
  '+20', '+249', '+218', '+216', '+213', '+212', '+222', '+252', '+253', '+90', '+98', '+92',
  '+91', '+880', '+977', '+94', '+63', '+62', '+60', '+44', '+1',
];

/** Digits only: Arabic-Indic digits converted, spaces and hyphens removed. */
const digitsOf = (input: string) => toWesternDigits(input).replace(/[\s-]/g, '');

/** Returns the E.164 number, or null when the input is not a valid number for the chosen code. */
export function toE164(dialCode: string, input: string): string | null {
  let digits = digitsOf(input);
  if (!/^\+?\d+$/.test(digits)) return null;
  digits = digits.replace(/^\+/, '');
  const codeDigits = dialCode.slice(1);
  if (dialCode === SAUDI_DIAL_CODE) {
    // 05XXXXXXXX, 9665XXXXXXXX and 5XXXXXXXX are all accepted.
    if (digits.startsWith(codeDigits)) digits = digits.slice(codeDigits.length);
    else if (digits.startsWith('0')) digits = digits.slice(1);
    return /^5\d{8}$/.test(digits) ? `${dialCode}${digits}` : null;
  }
  if (digits.startsWith(codeDigits) && digits.length - codeDigits.length >= 7) digits = digits.slice(codeDigits.length);
  return /^\d{7,15}$/.test(digits) ? `${dialCode}${digits}` : null;
}

/** Splits an E.164 number into its code (the longest known match) and the rest. */
export function splitE164(phoneNumber: string): { dialCode: string; number: string } {
  const dialCode = [...DIAL_CODES].sort((first, second) => second.length - first.length)
    .find((code) => phoneNumber.startsWith(code)) ?? SAUDI_DIAL_CODE;
  return { dialCode, number: phoneNumber.slice(dialCode.length) };
}

/** Readable form: +966 55 123 4567 for Saudi numbers, the code and the number otherwise (FR-5). */
export function formatPhoneNumber(phoneNumber: string): string {
  const { dialCode, number } = splitE164(phoneNumber);
  if (dialCode === SAUDI_DIAL_CODE && number.length === 9) {
    return `${dialCode} ${number.slice(0, 2)} ${number.slice(2, 5)} ${number.slice(5)}`;
  }
  return `${dialCode} ${number}`;
}
