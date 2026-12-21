import type { Country, Place } from './locations.types';

export interface LocationsRepository {
  /** Saudi Arabia first, then Arabic alphabetical order (D-12). */
  getCountries(): Promise<Country[]>;
  getRegions(countryId: string): Promise<Place[]>;
  getCities(regionId: string): Promise<Place[]>;
}
