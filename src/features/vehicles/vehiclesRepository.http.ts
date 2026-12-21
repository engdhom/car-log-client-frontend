import type { HttpClient } from '../../shared/http/HttpClient';
import type { VehiclesRepository } from './vehiclesRepository';
import type {
  AddVehicleResult, Reference, VehicleCard, VehicleDetails,
} from './vehicles.types';

const vehiclePath = (vehicleId: string) => `/api/vehicles/${encodeURIComponent(vehicleId)}`;

/** `http` for the public reference lists, `sessionHttp` for the user's vehicles. */
export const createHttpVehiclesRepository = (http: HttpClient, sessionHttp: HttpClient): VehiclesRepository => ({
  getMakes: () => http.send<Reference[]>({ method: 'GET', path: '/api/vehicle-makes' }),
  getModels: (makeId) =>
    http.send<Reference[]>({ method: 'GET', path: `/api/vehicle-makes/${encodeURIComponent(makeId)}/models` }),
  getVehicles: () => sessionHttp.send<VehicleCard[]>({ method: 'GET', path: '/api/vehicles' }),
  getVehicle: (vehicleId) => sessionHttp.send<VehicleDetails>({ method: 'GET', path: vehiclePath(vehicleId) }),
  addVehicle: (input) => sessionHttp.send<AddVehicleResult>({ method: 'POST', path: '/api/vehicles', body: input }),
  updateVehicle: (vehicleId, input) =>
    sessionHttp.send<VehicleDetails>({ method: 'PUT', path: vehiclePath(vehicleId), body: input }),
  deleteVehicle: (vehicleId) => sessionHttp.send<void>({ method: 'DELETE', path: vehiclePath(vehicleId) }),
});
