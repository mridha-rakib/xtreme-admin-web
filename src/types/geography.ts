export const APPROVED_DESTINATION_TYPES = [
  "AIRPORT",
  "PORT_MARINA",
  "RESORT_HOTEL",
  "DISTRICT",
  "ALPINE_STATION",
  "CITY_CENTER",
  "OTHER",
] as const;

export type DestinationType = (typeof APPROVED_DESTINATION_TYPES)[number];

export interface LocalizedText {
  en: string;
  fr: string;
}

export interface GeographyCountry {
  id: string;
  isoCode: string; // 2-letter uppercase ISO 3166-1 alpha-2 code e.g. "US", "FR", "MC"
  name: string;
  localizedNames: LocalizedText;
  timezone?: string;
  currency?: string;
  phoneCode?: string;
  sortOrder: number;
  active: boolean;
  cityCount: number;
  destinationCount: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface GeographyCity {
  id: string;
  countryId: string;
  countryName: string;
  countryIsoCode: string;
  name: string;
  localizedNames: LocalizedText;
  timezone: string; // Required IANA timezone identifier
  sortOrder: number;
  active: boolean;
  destinationCount: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface GeographyDestination {
  id: string;
  countryId: string;
  countryName: string;
  countryIsoCode: string;
  cityId: string;
  cityName: string;
  name: string;
  slug: string;
  type: DestinationType;
  timezone: string;
  localizedNames: LocalizedText;
  coordinates?: {
    lat: number;
    lng: number;
  };
  sortOrder: number;
  active: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface GeographyDirectoryItem {
  id: string;
  countryId: string;
  countryName: string;
  countryIsoCode: string;
  cityId?: string;
  cityName?: string;
  destinationId?: string;
  destinationName?: string;
  destinationType?: DestinationType;
  timezone: string;
  active: boolean;
  sortOrder: number;
  itemType: "COUNTRY" | "CITY" | "DESTINATION";
}

export interface GeographyFilterOptions {
  search?: string;
  countryId?: string | "ALL";
  cityId?: string | "ALL";
  destinationId?: string | "ALL";
  active?: boolean | "ALL";
  sortBy?: "country" | "city" | "destination" | "timezone" | "sortOrder";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface CreateCountryInput {
  isoCode: string;
  name: string;
  localizedNames?: LocalizedText;
  timezone?: string;
  currency?: string;
  phoneCode?: string;
  sortOrder?: number;
  active?: boolean;
}

export interface UpdateCountryInput {
  isoCode?: string;
  name?: string;
  localizedNames?: LocalizedText;
  timezone?: string;
  currency?: string;
  phoneCode?: string;
  sortOrder?: number;
  active?: boolean;
  version: number;
}

export interface CreateCityInput {
  countryId: string;
  name: string;
  localizedNames?: LocalizedText;
  timezone: string;
  sortOrder?: number;
  active?: boolean;
}

export interface UpdateCityInput {
  countryId?: string;
  name?: string;
  localizedNames?: LocalizedText;
  timezone?: string;
  sortOrder?: number;
  active?: boolean;
  version: number;
}

export interface CreateDestinationInput {
  cityId: string;
  name: string;
  slug?: string;
  type?: DestinationType;
  localizedNames?: LocalizedText;
  timezone?: string;
  sortOrder?: number;
  active?: boolean;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface UpdateDestinationInput {
  cityId?: string;
  name?: string;
  slug?: string;
  type?: DestinationType;
  localizedNames?: LocalizedText;
  timezone?: string;
  sortOrder?: number;
  active?: boolean;
  coordinates?: {
    lat: number;
    lng: number;
  };
  version: number;
}

export type CoverageContextType = "SERVICE" | "VENDOR";

export interface GeographicCoverageItem {
  id: string;
  countryId: string;
  countryName: string;
  countryIsoCode: string;
  cityId?: string;
  cityName?: string;
  destinationId?: string;
  destinationName?: string;
  activeContext: string;
  intendedCoverage: "Unresolved (UI-API-07)";
}

export interface GeographicCoverageContext {
  contextType: CoverageContextType;
  entityId: string;
  entityName: string;
  coverages: GeographicCoverageItem[];
}
