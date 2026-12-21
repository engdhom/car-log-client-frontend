import { describe, expect, it } from 'vitest';
import { cleanPlate, cleanText, cleanVin, nicknameRule, odometerRule, otherNameRule, plateRule, vinRule } from './vehicleValidation';

describe('plateRule (D-48, D-69)', () => {
  it.each([
    [{ letters: 'بحد', digits: '4821' }],
    [{ letters: 'ب', digits: '1' }],
    [{ letters: 'بح', digits: '0012' }],
  ])('accepts %o', (plate) => {
    expect(plateRule(plate)).toBeNull();
  });

  it.each([
    [{ letters: '', digits: '' }, 'PlateLettersRequired'],
    [{ letters: '', digits: '1234' }, 'PlateLettersRequired'],
    [{ letters: 'بحدر', digits: '1234' }, 'PlateLettersInvalid'],
    [{ letters: 'بحد', digits: '' }, 'PlateDigitsRequired'],
    [{ letters: 'بحد', digits: '12345' }, 'PlateDigitsInvalid'],
    [{ letters: 'بحد', digits: '12a' }, 'PlateDigitsInvalid'],
    [{ letters: 'بحد', digits: '٤٨٢١' }, 'PlateDigitsInvalid'],
    [{ letters: 'بحد', digits: '0' }, 'PlateDigitsAllZeros'],
    [{ letters: 'بحد', digits: '0000' }, 'PlateDigitsAllZeros'],
  ])('refuses %o with %s, one message letters first', (plate, code) => {
    expect(plateRule(plate)).toBe(code);
  });
});

describe('cleanPlate (D-69)', () => {
  it.each([
    ['0123', '123'],
    ['0001', '1'],
    ['1000', '1000'],
    ['4821', '4821'],
  ])('turns the digits %s into %s and keeps the letters', (digits, expected) => {
    expect(cleanPlate({ letters: 'بحد', digits })).toEqual({ letters: 'بحد', digits: expected });
  });
});

describe('VIN (D-53)', () => {
  it('cleans by trimming, upper-casing and converting digits', () => {
    expect(cleanVin('  1hgcm82633a00435٢ ')).toBe('1HGCM82633A004352');
  });

  it.each(['', '   ', '1HGCM82633A004352', 'jh4ka7561mc000000'])('accepts %j (empty is allowed)', (vin) => {
    expect(vinRule(vin)).toBeNull();
  });

  // Same order as the server (checked live on 5210): length first, then any character outside A-Z and 0-9 without I, O, Q.
  it.each([
    ['1HGCM82633A00435', 'VinLength'],
    ['1HGCM82633A0043521', 'VinLength'],
    ['1HGCM82633Q00435', 'VinLength'],
    ['1HGCM82633Q004352', 'VinForbiddenLetters'],
    ['1HGCM82633I004352', 'VinForbiddenLetters'],
    ['1HGCM82633o004352', 'VinForbiddenLetters'],
    ['1HGCM82633A0043-2', 'VinForbiddenLetters'],
  ])('refuses %s with %s', (vin, code) => {
    expect(vinRule(vin)).toBe(code);
  });
});

describe('odometerRule', () => {
  it.each([null, 0, 125_400, 2_000_000])('accepts %s', (kilometres) => {
    expect(odometerRule(kilometres)).toBeNull();
  });

  it.each([-1, 2_000_001])('refuses %s with OdometerRange', (kilometres) => {
    expect(odometerRule(kilometres)).toBe('OdometerRange');
  });
});

describe('nicknameRule', () => {
  it('accepts 30 characters after trimming, counting each emoji as one', () => {
    expect(nicknameRule(`  ${'أ'.repeat(29)}🚗  `)).toBeNull();
  });

  it('refuses 31 characters with NicknameLength', () => {
    expect(nicknameRule('أ'.repeat(31))).toBe('NicknameLength');
  });
});

describe('otherNameRule and cleanText', () => {
  it('measures the trimmed text against the limits', () => {
    expect(otherNameRule('  ab ', 2, 40, 'MakeOtherNameLength')).toBeNull();
    expect(otherNameRule(' a ', 2, 40, 'MakeOtherNameLength')).toBe('MakeOtherNameLength');
    expect(otherNameRule('a'.repeat(41), 2, 40, 'MakeOtherNameLength')).toBe('MakeOtherNameLength');
  });

  it('returns trimmed text, or null for blank text', () => {
    expect(cleanText('  تويوتا ')).toBe('تويوتا');
    expect(cleanText('   ')).toBeNull();
  });
});
