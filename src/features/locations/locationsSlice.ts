import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { Services } from '../../app/services';
import type { Country, Place } from './locations.types';

// The reference lists rarely change, so each list is loaded once per visit and kept here.
interface LocationsState {
  countries: Country[] | null;
  regionsByCountry: Record<string, Place[]>;
  citiesByRegion: Record<string, Place[]>;
}

const initialState: LocationsState = { countries: null, regionsByCountry: {}, citiesByRegion: {} };

export const loadCountries = createAsyncThunk<Country[], void, { extra: Services }>(
  'locations/loadCountries',
  (_input, { extra }) => extra.locations.getCountries(),
);

export const loadRegions = createAsyncThunk<Place[], string, { extra: Services }>(
  'locations/loadRegions',
  (countryId, { extra }) => extra.locations.getRegions(countryId),
);

export const loadCities = createAsyncThunk<Place[], string, { extra: Services }>(
  'locations/loadCities',
  (regionId, { extra }) => extra.locations.getCities(regionId),
);

const locationsSlice = createSlice({
  name: 'locations',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadCountries.fulfilled, (state, action) => {
        state.countries = action.payload;
      })
      .addCase(loadRegions.fulfilled, (state, action) => {
        state.regionsByCountry[action.meta.arg] = action.payload;
      })
      .addCase(loadCities.fulfilled, (state, action) => {
        state.citiesByRegion[action.meta.arg] = action.payload;
      });
  },
});

export const locationsReducer = locationsSlice.reducer;
