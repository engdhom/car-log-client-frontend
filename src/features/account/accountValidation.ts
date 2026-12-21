// Client-side checks that mirror FR-1, FR-2, FR-3, FR-6 and FR-7. The server checks everything again.
// Each function returns a server rule code (or null) so client and server errors share one message table.
import { toWesternDigits } from '../../shared/utils/digits';

const TATWEEL = /\u0640/g;
// Arabic letters and diacritics (tashkeel), Latin letters, space, hyphen and apostrophe (D-28).
const NAME_CHARACTERS = /^[\u0621-\u063A\u0641-\u0652\u0670-\u06D3a-zA-Z '-]+$/;
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const cleanFullName = (name: string) => name.replace(TATWEEL, '').trim().replace(/\s+/g, ' ');

export const cleanEmail = (email: string) => toWesternDigits(email).trim().toLowerCase();

export const cleanCode = (code: string) => toWesternDigits(code).replace(/\s/g, '');

export function fullNameRule(name: string): string | null {
  const cleaned = cleanFullName(name);
  if (!cleaned) return 'FullNameRequired';
  if (cleaned.length < 2 || cleaned.length > 100) return 'FullNameLength';
  if (!NAME_CHARACTERS.test(cleaned)) return 'FullNameLetters';
  return null;
}

export function emailRule(email: string): string | null {
  const cleaned = cleanEmail(email);
  if (!cleaned) return 'EmailRequired';
  if (cleaned.length > 256 || !EMAIL_FORMAT.test(cleaned)) return 'EmailFormat';
  return null;
}

/**
 * Registration and reset rules, one message in the order of D-43:
 * empty → length (D-39) → forbidden character (D-40, D-44) → letter and digit (D-37, D-38) → equals the email (D-29).
 * Checked on the NFC form like the server (D-41); the password sent is never changed (D-32).
 */
export function newPasswordRule(password: string, email: string): string | null {
  if (!password) return 'PasswordRequired';
  const normalized = password.normalize('NFC');
  const length = [...normalized].length; // Unicode code points, same as the server (D-37)
  if (length < 8 || length > 128) return 'PasswordLength';
  // Control, invisible, surrogate, private-use and line/paragraph separator characters (D-40, D-44).
  if (/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Zl}\p{Zp}]/u.test(normalized)) return 'PasswordForbiddenCharacter';
  if (!/[\p{Lu}\p{Ll}\p{Lt}\p{Lo}]/u.test(normalized) || !/\p{Nd}/u.test(normalized)) return 'PasswordLetterAndDigit';
  if (normalized.toLowerCase() === cleanEmail(email)) return 'PasswordEqualsEmail';
  return null;
}

export const confirmPasswordRule = (password: string, confirmation: string) =>
  password === confirmation ? null : 'PasswordsDoNotMatch';

/** Sign-in only checks that a password was typed (FR-3). */
export const signInPasswordRule = (password: string) => (password ? null : 'SignInPasswordRequired');

export const codeRule = (code: string) => (/^\d{8}$/.test(cleanCode(code)) ? null : 'CodeFormat');
