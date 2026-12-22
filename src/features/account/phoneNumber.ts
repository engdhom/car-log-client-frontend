// Mobile number rules of FR-6 and D-13. The server normalises and checks again.
import { toWesternDigits } from '../../shared/utils/digits';

export const SAUDI_DIAL_CODE = '+966';

/** A country as the mobile field needs it: the code list is built from the countries list (FR-6, D-61). */
interface PhoneCountry {
  id: string;
  callingCode: string | null;
}

/**
 * The country shown for a saved number (Team Leader, 21 Dec 2026). Codes such as +1 and +7 belong to several
 * countries, so: the profile country when its code matches, otherwise the first country with that code in the
 * server order. Display only: the saved number does not change.
 */
export function phoneCountryFor<T extends PhoneCountry>(phoneNumber: string, profileCountryId: string | null, countries: T[]): T | undefined {
  const callingCode = countries
    .map((country) => country.callingCode)
    .filter((code): code is string => code !== null && phoneNumber.startsWith(code))
    .sort((first, second) => second.length - first.length)[0];
  if (!callingCode) return undefined;
  return countries.find((country) => country.id === profileCountryId && country.callingCode === callingCode)
    ?? countries.find((country) => country.callingCode === callingCode);
}

/** Digits only: Arabic-Indic digits converted, spaces and hyphens removed. */
const digitsOf = (input: string) => toWesternDigits(input).replace(/[\s-]/g, '');

/**
 * A number typed with its own code, e.g. «+966 055 123 4567» while «+20» is chosen (BUG-WEB-01): the code comes
 * from the number, longest first (+966 before +9). Returns undefined when the input does not start with «+»,
 * null when no known code matches, otherwise the code and the digits after it.
 */
export function splitTypedCode(input: string, callingCodes: Array<string | null>): { callingCode: string; rest: string } | null | undefined {
  const digits = digitsOf(input);
  if (!digits.startsWith('+')) return undefined;
  const callingCode = callingCodes
    .filter((code): code is string => code !== null && digits.startsWith(code))
    .sort((first, second) => second.length - first.length)[0];
  return callingCode ? { callingCode, rest: digits.slice(callingCode.length) } : null;
}

/** Returns the E.164 number, or null when the input is not a valid number for the chosen code. A «+» goes through splitTypedCode first. */
const ITALY_DIAL_CODE = '+39';

export function toE164(dialCode: string, input: string): string | null {
  let digits = digitsOf(input);
  if (!/^\d+$/.test(digits)) return null;
  const codeDigits = dialCode.slice(1);
  if (dialCode === SAUDI_DIAL_CODE) {
    // 05XXXXXXXX, 9665XXXXXXXX and 5XXXXXXXX are all accepted.
    if (digits.startsWith(codeDigits)) digits = digits.slice(codeDigits.length);
    else if (digits.startsWith('0')) digits = digits.slice(1);
    return /^5\d{8}$/.test(digits) ? `${dialCode}${digits}` : null;
  }
  if (digits.startsWith(codeDigits) && digits.length - codeDigits.length >= 7) digits = digits.slice(codeDigits.length);
  // One national leading zero is not part of the international number (D-79), except in Italy where it stays.
  if (dialCode !== ITALY_DIAL_CODE && digits.startsWith('0')) digits = digits.slice(1);
  return /^\d{7,15}$/.test(digits) ? `${dialCode}${digits}` : null;
}

/** Readable form: +966 55 123 4567 for Saudi numbers (FR-5); other numbers stay in E.164. */
export function formatPhoneNumber(phoneNumber: string): string {
  const number = phoneNumber.slice(SAUDI_DIAL_CODE.length);
  if (phoneNumber.startsWith(SAUDI_DIAL_CODE) && number.length === 9) {
    return `${SAUDI_DIAL_CODE} ${number.slice(0, 2)} ${number.slice(2, 5)} ${number.slice(5)}`;
  }
  return phoneNumber;
}
