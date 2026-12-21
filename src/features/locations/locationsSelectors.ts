import type { RootState } from '../../app/store';

export const selectCountries = (state: RootState) => state.locations.countries;
export const selectRegions = (countryId: string | null) => (state: RootState) =>
  countryId ? state.locations.regionsByCountry[countryId] : undefined;
export const selectCities = (regionId: string | null) => (state: RootState) =>
  regionId ? state.locations.citiesByRegion[regionId] : undefined;
