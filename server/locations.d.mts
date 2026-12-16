export type LocationSearchResult = {
  city: string;
  nation: string;
  latitude: number;
  longitude: number;
  timezone: string;
  region: string;
  country: string;
};

export class LocationLookupError extends Error {
  status: number;
  constructor(message?: string, status?: number);
}

export function searchLocations(rawQuery: string): Promise<LocationSearchResult[]>;
