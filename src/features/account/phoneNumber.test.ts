import { describe, expect, it } from 'vitest';
import { formatPhoneNumber, phoneCountryFor, splitTypedCode, toE164 } from './phoneNumber';

const CALLING_CODES = ['+1', '+20', '+220', '+420', '+9', '+966', '+971', null];

describe('toE164 with the Saudi code (D-13)', () => {
  it.each([
    ['0512345678', '+966512345678'],
    ['512345678', '+966512345678'],
    ['966512345678', '+966512345678'],
    ['055-123-4567', '+966551234567'],
    ['055 123 4567', '+966551234567'],
    ['٠٥١٢٣٤٥٦٧٨', '+966512345678'],
    ['۰۵۱۲۳۴۵۶۷۸', '+966512345678'],
  ])('accepts %s as %s', (input, expected) => {
    expect(toE164('+966', input)).toBe(expected);
  });

  it.each([
    ['0412345678', 'not a mobile (must start with 5)'],
    ['05123456', 'one digit short'],
    ['05123456789', 'one digit long'],
    ['05123a5678', 'a letter'],
    ['+966512345678', 'a plus sign (splitTypedCode handles it first)'],
    ['', 'empty'],
  ])('refuses %s (%s)', (input) => {
    expect(toE164('+966', input)).toBeNull();
  });
});

describe('toE164 with other codes', () => {
  it('joins the chosen code and the digits', () => {
    expect(toE164('+20', '100 123 4567')).toBe('+201001234567');
  });

  it('removes the code when it is typed again before at least 7 digits', () => {
    expect(toE164('+20', '201001234567')).toBe('+201001234567');
  });

  it('keeps digits that only look like the code when fewer than 7 would remain', () => {
    expect(toE164('+1', '1234567')).toBe('+11234567');
  });

  it.each([
    ['123456', 'six digits'],
    ['1234567890123456', 'sixteen digits'],
    ['12-34-5x', 'a letter'],
  ])('refuses %s (%s)', (input) => {
    expect(toE164('+20', input)).toBeNull();
  });
});

describe('toE164 drops one national zero after the code (D-79)', () => {
  it.each([
    ['+20', '0100 123 4567', '+201001234567'],
    ['+20', '20 0100 123 4567', '+201001234567'],
    ['+44', '07911 123456', '+447911123456'],
    ['+971', '050 123 4567', '+971501234567'],
    ['+20', '٠١٠٠١٢٣٤٥٦٧', '+201001234567'],
    ['+20', '00100 123 4567', '+2001001234567'],
  ])('%s %s → %s', (dialCode, input, expected) => {
    expect(toE164(dialCode, input)).toBe(expected);
  });

  it('keeps the zero for Italy (+39)', () => {
    expect(toE164('+39', '06 1234 5678')).toBe('+390612345678');
    expect(toE164('+39', '333 123 4567')).toBe('+393331234567');
  });

  it('matches what the server stores for the same input', () => {
    // The server (8644a36) stores +20 «0100 123 4567» as +201001234567 and +39 «06…» unchanged.
    expect(toE164('+20', '0100 123 4567')).toBe('+201001234567');
    expect(toE164('+39', '06 12345678')).toBe('+390612345678');
  });
});

describe('splitTypedCode (BUG-WEB-01)', () => {
  it('returns undefined when the input does not start with a plus sign', () => {
    expect(splitTypedCode('0551234567', CALLING_CODES)).toBeUndefined();
  });

  it('takes the longest matching code: +966 before +9', () => {
    expect(splitTypedCode('+966 055 123 4567', CALLING_CODES)).toEqual({ callingCode: '+966', rest: '0551234567' });
  });

  it('takes +20 for an Egyptian number, not +220 or +420', () => {
    expect(splitTypedCode('+20 100 123 4567', CALLING_CODES)).toEqual({ callingCode: '+20', rest: '1001234567' });
  });

  it('converts Arabic-Indic digits and removes spaces and hyphens first', () => {
    expect(splitTypedCode('+٩٧١-٥٠-١٢٣٤٥٦٧', CALLING_CODES)).toEqual({ callingCode: '+971', rest: '501234567' });
  });

  it('returns null when no known code matches', () => {
    expect(splitTypedCode('+281234567', CALLING_CODES)).toBeNull();
  });

  it('ignores countries without a code', () => {
    expect(splitTypedCode('+5551234567', [null])).toBeNull();
  });
});

describe('phoneCountryFor', () => {
  const countries = [
    { id: 'sa', callingCode: '+966' },
    { id: 'us', callingCode: '+1' },
    { id: 'ca', callingCode: '+1' },
    { id: 'eg', callingCode: '+20' },
    { id: 'aq', callingCode: null },
  ];

  it('matches the longest code', () => {
    expect(phoneCountryFor('+966512345678', null, countries)?.id).toBe('sa');
  });

  it('prefers the profile country when it shares the code', () => {
    expect(phoneCountryFor('+14165550123', 'ca', countries)?.id).toBe('ca');
  });

  it('falls back to the first country with the code in server order', () => {
    expect(phoneCountryFor('+14165550123', 'eg', countries)?.id).toBe('us');
  });

  it('returns undefined when no code matches', () => {
    expect(phoneCountryFor('+281234567', null, countries)).toBeUndefined();
  });
});

describe('formatPhoneNumber (FR-5)', () => {
  it('groups a Saudi number as +966 55 123 4567', () => {
    expect(formatPhoneNumber('+966551234567')).toBe('+966 55 123 4567');
  });

  it('keeps other numbers in E.164', () => {
    expect(formatPhoneNumber('+201001234567')).toBe('+201001234567');
  });

  it('keeps a Saudi number of the wrong length as it is', () => {
    expect(formatPhoneNumber('+96655123456')).toBe('+96655123456');
  });
});
