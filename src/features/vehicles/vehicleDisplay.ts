// How vehicle values read in Arabic (VEHICLE_SCREENS §2, §3.1).
import { formatNumber } from '@carlog/ui-package';
import type { EngineType, FuelGrade, VehicleCard, VehicleColor, VehicleIdentity } from './vehicles.types';

/** What naming needs: a vehicle, a card or a sold copy. */
type Named = Omit<VehicleIdentity, 'status' | 'id' | 'plate' | 'markedSoldAt' | 'modelYear'>;

export const COLOR_LABELS: Record<VehicleColor, string> = {
  White: 'أبيض', Black: 'أسود', Silver: 'فضي', Grey: 'رمادي', Red: 'أحمر', Blue: 'أزرق',
  Green: 'أخضر', Brown: 'بني', Beige: 'بيج', Gold: 'ذهبي', Yellow: 'أصفر', Orange: 'برتقالي', Other: 'أخرى',
};

/** Light-mode swatches, display only (not data). «أخرى» has a multicolour swatch. */
export const COLOR_SWATCHES: Record<VehicleColor, string> = {
  White: '#FFFFFF', Black: '#1F2733', Silver: '#C3C9D1', Grey: '#7C8593', Red: '#C8312B', Blue: '#2156A5',
  Green: '#2E7D4F', Brown: '#6E4B3A', Beige: '#D9C8A5', Gold: '#C9A13B', Yellow: '#F2C230', Orange: '#E8772E',
  Other: 'conic-gradient(#C8312B, #F2C230, #2E7D4F, #2156A5, #C8312B)',
};

export const COLORS = Object.keys(COLOR_LABELS) as VehicleColor[];

export const ENGINE_LABELS: Record<EngineType, string> = { Petrol: 'بنزين', Diesel: 'ديزل', Hybrid: 'هايبرد', Electric: 'كهربائي' };
export const FUEL_LABELS: Record<FuelGrade, string> = { Octane91: '91', Octane95: '95' };

/** Fuel grade applies to petrol and hybrid only (D-55). */
export const hasFuelGrade = (engineType: EngineType | null) => engineType === 'Petrol' || engineType === 'Hybrid';

export const makeName = (vehicle: Named) => vehicle.make?.nameAr ?? vehicle.makeOtherName ?? '';
export const modelName = (vehicle: Named) => vehicle.model?.nameAr ?? vehicle.modelOtherName ?? '';
export const makeAndModel = (vehicle: Named) => `${makeName(vehicle)} ${modelName(vehicle)}`.trim();

/** The nickname if set, otherwise «الصانع الطراز» (FR-9, FR-10). */
export const vehicleName = (vehicle: Named) => vehicle.nickname ?? makeAndModel(vehicle);

export const colorName = (vehicle: Named) =>
  vehicle.color === 'Other' ? vehicle.colorOtherName : vehicle.color ? COLOR_LABELS[vehicle.color] : null;

/** «125,400» (FR-10). */
export const formatOdometer = (kilometres: number) => formatNumber(kilometres);

/** From next calendar year down to 1950 (D-47). */
export function modelYears(today = new Date()): number[] {
  const years: number[] = [];
  for (let year = today.getFullYear() + 1; year >= 1950; year -= 1) years.push(year);
  return years;
}

/** A card opens its vehicle, or the seller's read-only copy after a buyer took it (FR-14). */
export const detailsPath = (card: Pick<VehicleCard, 'id' | 'kind'>) =>
  (card.kind === 'SoldCopy' ? `/vehicles/sold-copies/${card.id}` : `/vehicles/${card.id}`);
