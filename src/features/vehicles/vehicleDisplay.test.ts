import { describe, expect, it } from 'vitest';
import { colorName, detailsPath, hasFuelGrade, makeAndModel, modelYears, vehicleName } from './vehicleDisplay';
import type { VehicleIdentity } from './vehicles.types';

const vehicle = (overrides: Partial<VehicleIdentity>): VehicleIdentity => ({
  id: 'v1',
  nickname: null,
  make: { id: 'm1', nameAr: 'تويوتا', nameEn: 'Toyota' },
  makeOtherName: null,
  model: { id: 'm2', nameAr: 'كامري', nameEn: 'Camry' },
  modelOtherName: null,
  modelYear: 2024,
  plate: { letters: 'بحد', digits: '4821' },
  color: null,
  colorOtherName: null,
  status: 'Active',
  markedSoldAt: null,
  ...overrides,
});

describe('vehicle names (FR-9, FR-10)', () => {
  it('uses the nickname when set', () => {
    expect(vehicleName(vehicle({ nickname: 'سيارة العائلة' }))).toBe('سيارة العائلة');
  });

  it('uses «make model» without a nickname', () => {
    expect(vehicleName(vehicle({}))).toBe('تويوتا كامري');
  });

  it('uses the «أخرى» names when make and model are not in the list', () => {
    expect(makeAndModel(vehicle({ make: null, model: null, makeOtherName: 'شيري', modelOtherName: 'تيجو' }))).toBe('شيري تيجو');
  });
});

describe('colorName', () => {
  it('reads a listed colour in Arabic', () => {
    expect(colorName(vehicle({ color: 'Silver' }))).toBe('فضي');
  });

  it('reads «أخرى» as the typed colour name', () => {
    expect(colorName(vehicle({ color: 'Other', colorOtherName: 'عنابي' }))).toBe('عنابي');
  });

  it('is null without a colour', () => {
    expect(colorName(vehicle({}))).toBeNull();
  });
});

describe('hasFuelGrade (D-55)', () => {
  it.each([['Petrol', true], ['Hybrid', true], ['Diesel', false], ['Electric', false], [null, false]] as const)('%s → %s', (engine, expected) => {
    expect(hasFuelGrade(engine)).toBe(expected);
  });
});

describe('modelYears (D-47)', () => {
  it('runs from next year down to 1950', () => {
    const years = modelYears(new Date(2026, 11, 21));
    expect(years[0]).toBe(2027);
    expect(years.at(-1)).toBe(1950);
    expect(years).toHaveLength(2027 - 1950 + 1);
  });

  it('moves with the calendar year', () => {
    expect(modelYears(new Date(2027, 0, 1))[0]).toBe(2028);
  });
});

describe('detailsPath (FR-14)', () => {
  it('opens an owned vehicle', () => {
    expect(detailsPath({ id: 'v1', kind: 'Vehicle' })).toBe('/vehicles/v1');
  });

  it('opens the seller\'s read-only copy', () => {
    expect(detailsPath({ id: 'c1', kind: 'SoldCopy' })).toBe('/vehicles/sold-copies/c1');
  });
});
