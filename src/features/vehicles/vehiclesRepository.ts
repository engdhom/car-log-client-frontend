import type {
  AddVehicleInput, AddVehicleResult, Reference, VehicleCard, VehicleDetails, VehicleInput,
} from './vehicles.types';

export interface VehiclesRepository {
  /** Arabic alphabetical order; «أخرى» is not in the list (D-46). */
  getMakes(): Promise<Reference[]>;
  getModels(makeId: string): Promise<Reference[]>;
  /** Active first, then sold, then sold copies (FR-9). */
  getVehicles(): Promise<VehicleCard[]>;
  getVehicle(vehicleId: string): Promise<VehicleDetails>;
  addVehicle(input: AddVehicleInput): Promise<AddVehicleResult>;
  updateVehicle(vehicleId: string, input: VehicleInput): Promise<VehicleDetails>;
  /** Also succeeds when the vehicle was already deleted (FR-12). */
  deleteVehicle(vehicleId: string): Promise<void>;
}
