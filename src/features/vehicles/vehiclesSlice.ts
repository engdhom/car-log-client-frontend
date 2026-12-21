import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { Services } from '../../app/services';
import { toApiProblem, type ApiProblem } from '../../shared/http/apiProblem';
import type {
  AddVehicleInput, AddVehicleResult, Reference, SoldCopyDetails, TransferCode, VehicleCard, VehicleDetails, VehicleInput,
} from './vehicles.types';

interface VehiclesState {
  /** The reference lists rarely change: loaded once per visit. */
  makes: Reference[] | null;
  modelsByMake: Record<string, Reference[]>;
  cards: VehicleCard[] | null;
  cardsStatus: 'idle' | 'loading' | 'failed';
}

const initialState: VehiclesState = { makes: null, modelsByMake: {}, cards: null, cardsStatus: 'idle' };

interface ThunkConfig {
  extra: Services;
  rejectValue: ApiProblem;
}

/** Every vehicles thunk rejects with a serialisable ApiProblem. */
function vehiclesThunk<Result, Input>(type: string, run: (input: Input, services: Services) => Promise<Result>) {
  return createAsyncThunk<Result, Input, ThunkConfig>(type, async (input, { extra, rejectWithValue }) => {
    try {
      return await run(input, extra);
    } catch (error) {
      return rejectWithValue(toApiProblem(error));
    }
  });
}

export const loadMakes = vehiclesThunk<Reference[], void>('vehicles/loadMakes', (_input, services) => services.vehicles.getMakes());
export const loadModels = vehiclesThunk<Reference[], string>('vehicles/loadModels', (makeId, services) => services.vehicles.getModels(makeId));
export const loadVehicles = vehiclesThunk<VehicleCard[], void>('vehicles/loadVehicles', (_input, services) => services.vehicles.getVehicles());
export const loadVehicle = vehiclesThunk<VehicleDetails, string>('vehicles/loadVehicle', (vehicleId, services) => services.vehicles.getVehicle(vehicleId));
export const addVehicle = vehiclesThunk<AddVehicleResult, AddVehicleInput>('vehicles/addVehicle', (input, services) => services.vehicles.addVehicle(input));
export const updateVehicle = vehiclesThunk<VehicleDetails, { vehicleId: string; input: VehicleInput }>(
  'vehicles/updateVehicle',
  ({ vehicleId, input }, services) => services.vehicles.updateVehicle(vehicleId, input),
);
export const deleteVehicle = vehiclesThunk<void, string>('vehicles/deleteVehicle', (vehicleId, services) => services.vehicles.deleteVehicle(vehicleId));
export const markSold = vehiclesThunk<TransferCode, string>('vehicles/markSold', (vehicleId, services) => services.vehicles.markSold(vehicleId));
export const newTransferCode = vehiclesThunk<TransferCode, string>('vehicles/newTransferCode', (vehicleId, services) => services.vehicles.newTransferCode(vehicleId));
export const cancelSale = vehiclesThunk<void, string>('vehicles/cancelSale', (vehicleId, services) => services.vehicles.cancelSale(vehicleId));
export const loadSoldCopy = vehiclesThunk<SoldCopyDetails, string>('vehicles/loadSoldCopy', (copyId, services) => services.vehicles.getSoldCopy(copyId));
export const deleteSoldCopy = vehiclesThunk<void, string>('vehicles/deleteSoldCopy', (copyId, services) => services.vehicles.deleteSoldCopy(copyId));

const vehiclesSlice = createSlice({
  name: 'vehicles',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadMakes.fulfilled, (state, action) => {
        state.makes = action.payload;
      })
      .addCase(loadModels.fulfilled, (state, action) => {
        state.modelsByMake[action.meta.arg] = action.payload;
      })
      .addCase(loadVehicles.pending, (state) => {
        state.cardsStatus = 'loading';
      })
      .addCase(loadVehicles.fulfilled, (state, action) => {
        state.cardsStatus = 'idle';
        state.cards = action.payload;
      })
      .addCase(loadVehicles.rejected, (state) => {
        state.cardsStatus = 'failed';
      })
      // Changes make the list stale; the list page loads it again when opened.
      .addCase(addVehicle.fulfilled, (state) => {
        state.cards = null;
      })
      .addCase(updateVehicle.fulfilled, (state) => {
        state.cards = null;
      })
      .addCase(deleteVehicle.fulfilled, (state) => {
        state.cards = null;
      })
      .addCase(markSold.fulfilled, (state) => {
        state.cards = null;
      })
      .addCase(cancelSale.fulfilled, (state) => {
        state.cards = null;
      })
      .addCase(deleteSoldCopy.fulfilled, (state) => {
        state.cards = null;
      });
  },
});

export const vehiclesReducer = vehiclesSlice.reducer;
