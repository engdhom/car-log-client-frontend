import type { HttpClient } from '../../shared/http/HttpClient';
import type { LocationsRepository } from './locationsRepository';
import type { Country, Place } from './locations.types';

export const createHttpLocationsRepository = (http: HttpClient): LocationsRepository => ({
  getCountries: () => http.send<Country[]>({ method: 'GET', path: '/api/locations/countries' }),
  getRegions: (countryId) =>
    http.send<Place[]>({ method: 'GET', path: `/api/locations/countries/${encodeURIComponent(countryId)}/regions` }),
  getCities: (regionId) =>
    http.send<Place[]>({ method: 'GET', path: `/api/locations/regions/${encodeURIComponent(regionId)}/cities` }),
});
