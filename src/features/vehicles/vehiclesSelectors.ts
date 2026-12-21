import type { RootState } from '../../app/store';

export const selectMakes = (state: RootState) => state.vehicles.makes;
export const selectModels = (makeId: string | null) => (state: RootState) =>
  makeId ? state.vehicles.modelsByMake[makeId] : undefined;
export const selectVehicleCards = (state: RootState) => state.vehicles.cards;
export const selectVehicleCardsStatus = (state: RootState) => state.vehicles.cardsStatus;
