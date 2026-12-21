import type { PlateValue } from '@carlog/ui-package';
import type { EngineType, FuelGrade, VehicleColor, VehicleDetails } from './vehicles.types';

/** What the add and edit form holds while the user types (FR-8, FR-11). */
export interface VehicleFormValues {
  makeId: string | null;
  isMakeOther: boolean;
  makeOtherName: string;
  modelId: string | null;
  isModelOther: boolean;
  modelOtherName: string;
  modelYear: number | null;
  plate: PlateValue;
  color: VehicleColor | null;
  colorOtherName: string;
  nickname: string;
  vin: string;
  odometerKm: number | null;
  engineType: EngineType | null;
  fuelGrade: FuelGrade | null;
}

export const EMPTY_VEHICLE_VALUES: VehicleFormValues = {
  makeId: null, isMakeOther: false, makeOtherName: '', modelId: null, isModelOther: false, modelOtherName: '',
  modelYear: null, plate: { letters: '', digits: '' }, color: null, colorOtherName: '', nickname: '', vin: '',
  odometerKm: null, engineType: null, fuelGrade: null,
};

/** The form filled with a saved vehicle (FR-11). */
export function valuesFromVehicle(vehicle: VehicleDetails): VehicleFormValues {
  return {
    makeId: vehicle.make?.id ?? null,
    isMakeOther: !vehicle.make,
    makeOtherName: vehicle.makeOtherName ?? '',
    modelId: vehicle.model?.id ?? null,
    isModelOther: Boolean(vehicle.make) && !vehicle.model,
    modelOtherName: vehicle.modelOtherName ?? '',
    modelYear: vehicle.modelYear,
    plate: vehicle.plate,
    color: vehicle.color,
    colorOtherName: vehicle.colorOtherName ?? '',
    nickname: vehicle.nickname ?? '',
    vin: vehicle.vin ?? '',
    odometerKm: vehicle.odometerKm,
    engineType: vehicle.engineType,
    fuelGrade: vehicle.fuelGrade,
  };
}
