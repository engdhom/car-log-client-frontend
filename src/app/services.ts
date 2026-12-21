import type { AccountRepository } from '../features/account';
import type { LegalRepository } from '../features/legal';
import type { LocationsRepository } from '../features/locations';
import type { VehiclesRepository } from '../features/vehicles';

// All injected services. main.tsx wires the concrete implementations.
export interface Services {
  account: AccountRepository;
  locations: LocationsRepository;
  legal: LegalRepository;
  vehicles: VehiclesRepository;
}
