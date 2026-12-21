// Shapes of backend/docs/vehicles-api-plan.md (FR-8 to FR-14).
import type { PlateValue } from '@carlog/ui-package';

export type { PlateValue };

export interface Reference {
  id: string;
  nameAr: string;
  nameEn: string;
}

export type VehicleColor =
  | 'White' | 'Black' | 'Silver' | 'Grey' | 'Red' | 'Blue' | 'Green'
  | 'Brown' | 'Beige' | 'Gold' | 'Yellow' | 'Orange' | 'Other';
export type EngineType = 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric';
export type FuelGrade = 'Octane91' | 'Octane95';
export type VehicleStatus = 'Active' | 'Sold';

/** Fields every vehicle view shares. `make`/`model` are null when the user typed «أخرى». */
export interface VehicleIdentity {
  id: string;
  nickname: string | null;
  make: Reference | null;
  makeOtherName: string | null;
  model: Reference | null;
  modelOtherName: string | null;
  modelYear: number;
  plate: PlateValue;
  color: VehicleColor | null;
  colorOtherName: string | null;
  status: VehicleStatus;
  markedSoldAt: string | null;
}

/** A list card. `SoldCopy` is the seller's read-only copy after a buyer took the vehicle. */
export interface VehicleCard extends VehicleIdentity {
  kind: 'Vehicle' | 'SoldCopy';
}

export interface VehicleDetails extends VehicleIdentity {
  vin: string | null;
  odometerKm: number | null;
  engineType: EngineType | null;
  fuelGrade: FuelGrade | null;
  /** Start of this user's ownership. */
  addedAt: string;
  /** While sold and waiting for the buyer. The code itself is never returned again (D-76). */
  transferCodeExpiresAt: string | null;
  /** True only on the first read after a sale expired with nobody taking the vehicle. */
  transferCodeExpiredNotice: boolean;
}

/** The seller's read-only copy, as the vehicle was on the day a new owner took it (FR-14). */
export interface SoldCopyDetails extends Omit<VehicleIdentity, 'status'> {
  vin: string | null;
  odometerKm: number | null;
  engineType: EngineType | null;
  fuelGrade: FuelGrade | null;
}

/** Shown once, right after mark-sold or a new code (D-76). */
export interface TransferCode {
  transferCode: string;
  transferCodeExpiresAt: string;
}

export interface VehicleInput {
  makeId: string | null;
  makeOtherName: string | null;
  modelId: string | null;
  modelOtherName: string | null;
  modelYear: number;
  plate: PlateValue;
  color: VehicleColor | null;
  colorOtherName: string | null;
  nickname: string | null;
  vin: string | null;
  odometerKm: number | null;
  engineType: EngineType | null;
  fuelGrade: FuelGrade | null;
}

export interface AddVehicleInput extends VehicleInput {
  /** Only when taking over a vehicle its previous owner marked sold (FR-14). */
  transferCode?: string;
}

export interface AddVehicleResult {
  vehicleId: string;
  outcome: 'Created' | 'SaleCancelled' | 'Transferred';
}
