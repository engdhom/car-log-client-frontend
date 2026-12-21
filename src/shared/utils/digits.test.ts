import { describe, expect, it } from 'vitest';
import { toWesternDigits } from './digits';

describe('toWesternDigits', () => {
  it('converts Arabic-Indic digits', () => {
    expect(toWesternDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
  });

  it('converts Persian digits', () => {
    expect(toWesternDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
  });

  it('leaves letters, Western digits and other text unchanged', () => {
    expect(toWesternDigits('Ab-12 ب')).toBe('Ab-12 ب');
  });
});
