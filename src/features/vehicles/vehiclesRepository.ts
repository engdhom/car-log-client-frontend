import type {
  AddVehicleInput, AddVehicleResult, Reference, SoldCopyDetails, TransferCode, VehicleCard, VehicleDetails, VehicleInput,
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
  /** FR-14: returns the transfer code, shown once. */
  markSold(vehicleId: string): Promise<TransferCode>;
  /** Stops the current code and returns a new one, valid 30 days. */
  newTransferCode(vehicleId: string): Promise<TransferCode>;
  cancelSale(vehicleId: string): Promise<void>;
  getSoldCopy(copyId: string): Promise<SoldCopyDetails>;
  deleteSoldCopy(copyId: string): Promise<void>;
}
