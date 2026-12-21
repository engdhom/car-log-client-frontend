import { describe, expect, it } from 'vitest';
import {
  cleanCode, cleanEmail, cleanFullName, codeRule, confirmPasswordRule, emailRule, fullNameRule, newPasswordRule, signInPasswordRule,
} from './accountValidation';

const EMAIL = 'ali@carlog.test';
const LONE_HIGH_SURROGATE = String.fromCharCode(0xd800);
const LONE_LOW_SURROGATE = String.fromCharCode(0xdc00);

describe('full name (FR-1, D-28)', () => {
  it('removes tatweel, trims and joins spaces', () => {
    expect(cleanFullName('  عـــلي   أحمد ')).toBe('علي أحمد');
  });

  it.each(['علي', 'Ali Ahmed', "O'Brien", 'Jean-Luc', 'عَلِيّ', 'مختبر المتصفح'])('accepts %s', (name) => {
    expect(fullNameRule(name)).toBeNull();
  });

  it.each([
    ['', 'FullNameRequired'],
    ['   ', 'FullNameRequired'],
    ['ـــ', 'FullNameRequired'],
    ['ع', 'FullNameLength'],
    ['ع'.repeat(101), 'FullNameLength'],
    ['Ali2', 'FullNameLetters'],
    ['علي٣', 'FullNameLetters'],
    ['علي 🚗', 'FullNameLetters'],
    ['Ali_Ahmed', 'FullNameLetters'],
  ])('refuses %j with %s', (name, code) => {
    expect(fullNameRule(name)).toBe(code);
  });

  it('measures length after cleaning: 100 letters with tatweel still pass', () => {
    expect(fullNameRule(`${'ع'.repeat(100)}ـــ`)).toBeNull();
  });
});

describe('email (FR-1)', () => {
  it('converts digits, trims and lower-cases', () => {
    expect(cleanEmail('  QA.Browser.١٨٢@CarLog.Test ')).toBe('qa.browser.182@carlog.test');
  });

  it.each([
    ['', 'EmailRequired'],
    ['   ', 'EmailRequired'],
    ['ali', 'EmailFormat'],
    ['ali@carlog', 'EmailFormat'],
    ['ali @carlog.test', 'EmailFormat'],
    [`${'a'.repeat(250)}@b.test`, 'EmailFormat'],
  ])('refuses %j with %s', (email, code) => {
    expect(emailRule(email)).toBe(code);
  });

  it('accepts a normal email', () => {
    expect(emailRule('Ali@CarLog.test')).toBeNull();
  });
});

describe('new password (D-37 to D-44, one message in the order of D-43)', () => {
  it.each(['Qa-Pass-2026', 'كلمةسر2026', 'abcdefg1', `${'a'.repeat(127)}1`, 'pass word 1', 'Ωmega-2026'])('accepts %s', (password) => {
    expect(newPasswordRule(password, EMAIL)).toBeNull();
  });

  it.each([
    ['', 'PasswordRequired'],
    ['abc1', 'PasswordLength'],
    ['abcdef1', 'PasswordLength'],
    [`${'a'.repeat(128)}1`, 'PasswordLength'],
    ['abcdefgh', 'PasswordLetterAndDigit'],
    ['12345678', 'PasswordLetterAndDigit'],
    ['--------', 'PasswordLetterAndDigit'],
    ['abc\u0000defg1', 'PasswordForbiddenCharacter'],
    ['abc\u200Bdefg1', 'PasswordForbiddenCharacter'],
    ['abc\uE000defg1', 'PasswordForbiddenCharacter'],
    ['abc\u2028defg1', 'PasswordForbiddenCharacter'],
    ['abc\tdefg1', 'PasswordForbiddenCharacter'],
  ])('refuses %j with %s', (password, code) => {
    expect(newPasswordRule(password, EMAIL)).toBe(code);
  });

  it('refuses lone surrogate halves as forbidden characters', () => {
    expect(newPasswordRule(`abcdefg1${LONE_HIGH_SURROGATE}`, EMAIL)).toBe('PasswordForbiddenCharacter');
    expect(newPasswordRule(`abcdefg1${LONE_LOW_SURROGATE}`, EMAIL)).toBe('PasswordForbiddenCharacter');
  });

  it('counts an emoji as one character, like the server', () => {
    expect(newPasswordRule('abcdef1😀', EMAIL)).toBeNull();
    expect(newPasswordRule('abcde1😀', EMAIL)).toBe('PasswordLength');
  });

  it('reports length before a forbidden character, and a forbidden character before letter and digit', () => {
    expect(newPasswordRule('a\u0000', EMAIL)).toBe('PasswordLength');
    expect(newPasswordRule('\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000', EMAIL)).toBe('PasswordForbiddenCharacter');
  });

  it('refuses a password equal to the email in any case (D-29)', () => {
    expect(newPasswordRule('Ali2026@CarLog.test', 'ali2026@carlog.test')).toBe('PasswordEqualsEmail');
  });

  it('checks the NFC form: a decomposed «é» counts once', () => {
    expect(newPasswordRule('abcdefe\u03011', EMAIL)).toBeNull();
    expect(newPasswordRule('abcde\u03011', EMAIL)).toBe('PasswordLength');
  });
});

describe('other rules', () => {
  it('compares the confirmation exactly', () => {
    expect(confirmPasswordRule('Qa-Pass-2026', 'Qa-Pass-2026')).toBeNull();
    expect(confirmPasswordRule('Qa-Pass-2026', 'qa-pass-2026')).toBe('PasswordsDoNotMatch');
  });

  it('only needs a typed password at sign-in (FR-3)', () => {
    expect(signInPasswordRule('x')).toBeNull();
    expect(signInPasswordRule('')).toBe('SignInPasswordRequired');
  });

  it('cleans and checks the 8-digit code', () => {
    expect(cleanCode('٦٧٣ ٩٩ ٧٤٦')).toBe('67399746');
    expect(codeRule('٦٧٣٩٩٧٤٦')).toBeNull();
    expect(codeRule('1234567')).toBe('CodeFormat');
    expect(codeRule('123456789')).toBe('CodeFormat');
    expect(codeRule('1234567a')).toBe('CodeFormat');
  });
});
