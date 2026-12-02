import { serviceRepository } from "@/lib/mock/services";
import { vendorRepository } from "@/lib/mock/vendors";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import {
  APPROVED_DESTINATION_TYPES,
  type AuthorizedActor,
  type CoverageContextType,
  type CreateCityInput,
  type CreateCountryInput,
  type CreateDestinationInput,
  type DestinationType,
  type GeographicCoverageContext,
  type GeographicCoverageItem,
  type GeographyCity,
  type GeographyCountry,
  type GeographyDestination,
  type GeographyDirectoryItem,
  type GeographyFilterOptions,
  type UpdateCityInput,
  type UpdateCountryInput,
  type UpdateDestinationInput,
} from "@/types";

export class GeographyValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeographyValidationError";
  }
}

export class UnauthorizedGeographyAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedGeographyAccessError";
  }
}

export class StaleGeographyVersionConflictError extends Error {
  constructor(expected: number, actual: number) {
    super(
      `Stale geography version conflict (409): Expected version ${expected}, but authoritative record is at version ${actual}. Please refresh and re-evaluate.`,
    );
    this.name = "StaleGeographyVersionConflictError";
  }
}

export class UnresolvedCoverageContractError extends Error {
  constructor() {
    super(
      "UI-API-07: Geographic coverage assignment persistence pending backend contract resolution; save operations are non-functional.",
    );
    this.name = "UnresolvedCoverageContractError";
  }
}

// Official ISO 3166-1 alpha-2 codes allowlist
const APPROVED_ISO2_CODES = new Set(
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " ",
  ),
);

export function isValidIso2CountryCode(code: unknown): code is string {
  return typeof code === "string" && /^[A-Z]{2}$/.test(code) && APPROVED_ISO2_CODES.has(code);
}

export function isValidIanaTimezone(timezone: unknown): timezone is string {
  if (typeof timezone !== "string") return false;
  const tz = timezone.trim();
  if (!tz) return false;
  // Canonical IANA timezone format requires Region/City (or explicit UTC)
  if (tz !== "UTC" && !tz.includes("/")) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const INITIAL_COUNTRIES: GeographyCountry[] = [
  {
    id: "geo_cty_us",
    isoCode: "US",
    name: "United States",
    localizedNames: {
      en: "United States",
      fr: "États-Unis",
    },
    timezone: "America/New_York",
    currency: "USD",
    phoneCode: "+1",
    sortOrder: 1,
    active: true,
    cityCount: 2,
    destinationCount: 2,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_cty_gb",
    isoCode: "GB",
    name: "United Kingdom",
    localizedNames: {
      en: "United Kingdom",
      fr: "Royaume-Uni",
    },
    timezone: "Europe/London",
    currency: "GBP",
    phoneCode: "+44",
    sortOrder: 2,
    active: true,
    cityCount: 1,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_cty_fr",
    isoCode: "FR",
    name: "France",
    localizedNames: {
      en: "France",
      fr: "France",
    },
    timezone: "Europe/Paris",
    currency: "EUR",
    phoneCode: "+33",
    sortOrder: 3,
    active: true,
    cityCount: 2,
    destinationCount: 2,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_cty_ae",
    isoCode: "AE",
    name: "United Arab Emirates",
    localizedNames: {
      en: "United Arab Emirates",
      fr: "Émirats arabes unis",
    },
    timezone: "Asia/Dubai",
    currency: "AED",
    phoneCode: "+971",
    sortOrder: 4,
    active: true,
    cityCount: 1,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_cty_mc",
    isoCode: "MC",
    name: "Monaco",
    localizedNames: {
      en: "Monaco",
      fr: "Monaco",
    },
    timezone: "Europe/Monaco",
    currency: "EUR",
    phoneCode: "+377",
    sortOrder: 5,
    active: true,
    cityCount: 1,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_cty_ch",
    isoCode: "CH",
    name: "Switzerland",
    localizedNames: {
      en: "Switzerland",
      fr: "Suisse",
    },
    timezone: "Europe/Zurich",
    currency: "CHF",
    phoneCode: "+41",
    sortOrder: 6,
    active: true,
    cityCount: 1,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
];

export const INITIAL_CITIES: GeographyCity[] = [
  {
    id: "geo_city_la",
    countryId: "geo_cty_us",
    countryName: "United States",
    countryIsoCode: "US",
    name: "Los Angeles",
    localizedNames: {
      en: "Los Angeles",
      fr: "Los Angeles",
    },
    timezone: "America/Los_Angeles",
    sortOrder: 1,
    active: true,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_city_ny",
    countryId: "geo_cty_us",
    countryName: "United States",
    countryIsoCode: "US",
    name: "New York",
    localizedNames: {
      en: "New York",
      fr: "New York",
    },
    timezone: "America/New_York",
    sortOrder: 2,
    active: true,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_city_lon",
    countryId: "geo_cty_gb",
    countryName: "United Kingdom",
    countryIsoCode: "GB",
    name: "London",
    localizedNames: {
      en: "London",
      fr: "Londres",
    },
    timezone: "Europe/London",
    sortOrder: 3,
    active: true,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_city_courch",
    countryId: "geo_cty_fr",
    countryName: "France",
    countryIsoCode: "FR",
    name: "Courchevel",
    localizedNames: {
      en: "Courchevel",
      fr: "Courchevel",
    },
    timezone: "Europe/Paris",
    sortOrder: 4,
    active: true,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_city_dxb",
    countryId: "geo_cty_ae",
    countryName: "United Arab Emirates",
    countryIsoCode: "AE",
    name: "Dubai",
    localizedNames: {
      en: "Dubai",
      fr: "Dubaï",
    },
    timezone: "Asia/Dubai",
    sortOrder: 5,
    active: true,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_city_nice",
    countryId: "geo_cty_fr",
    countryName: "France",
    countryIsoCode: "FR",
    name: "Nice",
    localizedNames: {
      en: "Nice",
      fr: "Nice",
    },
    timezone: "Europe/Paris",
    sortOrder: 6,
    active: true,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_city_mc",
    countryId: "geo_cty_mc",
    countryName: "Monaco",
    countryIsoCode: "MC",
    name: "Monte-Carlo",
    localizedNames: {
      en: "Monte-Carlo",
      fr: "Monte-Carlo",
    },
    timezone: "Europe/Monaco",
    sortOrder: 7,
    active: true,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_city_gva",
    countryId: "geo_cty_ch",
    countryName: "Switzerland",
    countryIsoCode: "CH",
    name: "Geneva",
    localizedNames: {
      en: "Geneva",
      fr: "Genève",
    },
    timezone: "Europe/Zurich",
    sortOrder: 8,
    active: true,
    destinationCount: 1,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
];

export const INITIAL_DESTINATIONS: GeographyDestination[] = [
  {
    id: "geo_dst_bev",
    countryId: "geo_cty_us",
    countryName: "United States",
    countryIsoCode: "US",
    cityId: "geo_city_la",
    cityName: "Los Angeles",
    name: "Beverly Hills",
    slug: "beverly-hills",
    type: "DISTRICT",
    timezone: "America/Los_Angeles",
    localizedNames: {
      en: "Beverly Hills",
      fr: "Beverly Hills",
    },
    sortOrder: 1,
    active: true,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_dst_man",
    countryId: "geo_cty_us",
    countryName: "United States",
    countryIsoCode: "US",
    cityId: "geo_city_ny",
    cityName: "New York",
    name: "Manhattan",
    slug: "manhattan",
    type: "DISTRICT",
    timezone: "America/New_York",
    localizedNames: {
      en: "Manhattan",
      fr: "Manhattan",
    },
    sortOrder: 2,
    active: true,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_dst_may",
    countryId: "geo_cty_gb",
    countryName: "United Kingdom",
    countryIsoCode: "GB",
    cityId: "geo_city_lon",
    cityName: "London",
    name: "Mayfair",
    slug: "mayfair",
    type: "DISTRICT",
    timezone: "Europe/London",
    localizedNames: {
      en: "Mayfair",
      fr: "Mayfair",
    },
    sortOrder: 3,
    active: true,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_dst_3val",
    countryId: "geo_cty_fr",
    countryName: "France",
    countryIsoCode: "FR",
    cityId: "geo_city_courch",
    cityName: "Courchevel",
    name: "Les Trois Vallées",
    slug: "les-trois-vallees",
    type: "ALPINE_STATION",
    timezone: "Europe/Paris",
    localizedNames: {
      en: "Les Trois Vallées",
      fr: "Les Trois Vallées",
    },
    sortOrder: 4,
    active: true,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_dst_palm",
    countryId: "geo_cty_ae",
    countryName: "United Arab Emirates",
    countryIsoCode: "AE",
    cityId: "geo_city_dxb",
    cityName: "Dubai",
    name: "Palm Jumeirah",
    slug: "palm-jumeirah",
    type: "RESORT_HOTEL",
    timezone: "Asia/Dubai",
    localizedNames: {
      en: "Palm Jumeirah",
      fr: "Palm Jumeirah",
    },
    sortOrder: 5,
    active: true,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_dst_nce",
    countryId: "geo_cty_fr",
    countryName: "France",
    countryIsoCode: "FR",
    cityId: "geo_city_nice",
    cityName: "Nice",
    name: "Nice Côte d'Azur Airport",
    slug: "nice-cote-d-azur-airport",
    type: "AIRPORT",
    timezone: "Europe/Paris",
    localizedNames: {
      en: "Nice Côte d'Azur Airport",
      fr: "Aéroport Nice Côte d'Azur",
    },
    sortOrder: 6,
    active: true,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_dst_hercule",
    countryId: "geo_cty_mc",
    countryName: "Monaco",
    countryIsoCode: "MC",
    cityId: "geo_city_mc",
    cityName: "Monte-Carlo",
    name: "Port Hercule Marina",
    slug: "port-hercule-marina",
    type: "PORT_MARINA",
    timezone: "Europe/Monaco",
    localizedNames: {
      en: "Port Hercule Marina",
      fr: "Marina Port Hercule",
    },
    sortOrder: 7,
    active: true,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
  {
    id: "geo_dst_gva",
    countryId: "geo_cty_ch",
    countryName: "Switzerland",
    countryIsoCode: "CH",
    cityId: "geo_city_gva",
    cityName: "Geneva",
    name: "Geneva International Airport",
    slug: "geneva-international-airport",
    type: "AIRPORT",
    timezone: "Europe/Zurich",
    localizedNames: {
      en: "Geneva International Airport",
      fr: "Aéroport international de Genève",
    },
    sortOrder: 8,
    active: true,
    version: 1,
    createdAt: "2025-01-10T08:00:00Z",
    updatedAt: "2026-02-15T10:00:00Z",
  },
];

export class GeographyRepository {
  private countries: GeographyCountry[] = [];
  private cities: GeographyCity[] = [];
  private destinations: GeographyDestination[] = [];

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.countries = structuredClone(INITIAL_COUNTRIES);
    this.cities = structuredClone(INITIAL_CITIES);
    this.destinations = structuredClone(INITIAL_DESTINATIONS);
    this.recalculateCounts();
  }

  private recalculateCounts(): void {
    for (const city of this.cities) {
      city.destinationCount = this.destinations.filter((d) => d.cityId === city.id).length;
    }
    for (const country of this.countries) {
      country.cityCount = this.cities.filter((c) => c.countryId === country.id).length;
      country.destinationCount = this.destinations.filter((d) => d.countryId === country.id).length;
    }
  }

  private requireAuthenticatedActor(actor?: AuthorizedActor | null): AuthorizedActor {
    if (!actor || !actor.role) {
      throw new UnauthorizedGeographyAccessError(
        "Authentication required: Actor context missing for geography access.",
      );
    }
    if (actor.status && actor.status !== "ACTIVE") {
      throw new UnauthorizedGeographyAccessError(
        `Actor identity is "${actor.status}" and cannot access geography resources.`,
      );
    }
    return actor;
  }

  private checkManagePermission(actor?: AuthorizedActor | null): AuthorizedActor {
    const validActor = this.requireAuthenticatedActor(actor);
    if (!hasEffectivePermission(validActor, "geography.manage")) {
      throw new UnauthorizedGeographyAccessError(
        `Actor "${validActor.name || validActor.role}" lacks effective permission "geography.manage" to manage geography configuration.`,
      );
    }
    return validActor;
  }

  private validateSortOrder(sortOrder: unknown): number {
    if (sortOrder === undefined) return 0;
    if (typeof sortOrder !== "number" || !Number.isInteger(sortOrder) || sortOrder < 0) {
      throw new GeographyValidationError("Sort order must be a non-negative integer.");
    }
    return sortOrder;
  }

  private validateActiveFlag(active: unknown): boolean {
    if (typeof active !== "boolean") {
      throw new GeographyValidationError("Active status must be a boolean.");
    }
    return active;
  }

  private validateCoordinates(coordinates?: { lat: number; lng: number }): void {
    if (!coordinates) return;
    if (
      typeof coordinates.lat !== "number" ||
      !Number.isFinite(coordinates.lat) ||
      coordinates.lat < -90 ||
      coordinates.lat > 90
    ) {
      throw new GeographyValidationError("Latitude must be a finite number between -90 and 90.");
    }
    if (
      typeof coordinates.lng !== "number" ||
      !Number.isFinite(coordinates.lng) ||
      coordinates.lng < -180 ||
      coordinates.lng > 180
    ) {
      throw new GeographyValidationError("Longitude must be a finite number between -180 and 180.");
    }
  }

  private validateLocalizedNames(
    nameEn: string,
    localizedNames?: { en?: string; fr?: string },
  ): { en: string; fr: string } {
    const en = (localizedNames?.en ?? nameEn).trim();
    if (!en) {
      throw new GeographyValidationError("Localized English name (en) is required.");
    }
    if (localizedNames?.fr !== undefined && !localizedNames.fr.trim()) {
      throw new GeographyValidationError(
        "Localized French name (fr) cannot be blank when provided.",
      );
    }
    const fr = localizedNames?.fr?.trim() || en;
    return { en, fr };
  }

  // --- Public / Operational Active Reference Projections ---

  public listActiveCountries(actor?: AuthorizedActor | null): GeographyCountry[] {
    this.requireAuthenticatedActor(actor);
    return this.countries
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => structuredClone(c));
  }

  public listActiveCities(
    actor?: AuthorizedActor | null,
    options?: { countryId?: string },
  ): GeographyCity[] {
    this.requireAuthenticatedActor(actor);
    const activeCountryIds = new Set(this.countries.filter((c) => c.active).map((c) => c.id));
    return this.cities
      .filter(
        (c) =>
          c.active &&
          activeCountryIds.has(c.countryId) &&
          (!options?.countryId || c.countryId === options.countryId),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => structuredClone(c));
  }

  public listActiveDestinations(
    actor?: AuthorizedActor | null,
    options?: { cityId?: string; countryId?: string },
  ): GeographyDestination[] {
    this.requireAuthenticatedActor(actor);
    const activeCountryIds = new Set(this.countries.filter((c) => c.active).map((c) => c.id));
    const activeCityIds = new Set(this.cities.filter((c) => c.active).map((c) => c.id));
    return this.destinations
      .filter(
        (d) =>
          d.active &&
          activeCountryIds.has(d.countryId) &&
          activeCityIds.has(d.cityId) &&
          (!options?.countryId || d.countryId === options.countryId) &&
          (!options?.cityId || d.cityId === options.cityId),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((d) => structuredClone(d));
  }

  public getActiveDestinationById(id: string): GeographyDestination | null {
    const dest = this.destinations.find((d) => d.id === id && d.active);
    if (!dest) return null;
    const city = this.cities.find((c) => c.id === dest.cityId && c.active);
    const country = this.countries.find((cty) => cty.id === dest.countryId && cty.active);
    if (!city || !country) return null;
    return structuredClone(dest);
  }

  // --- Protected Management Queries (require geography.manage) ---

  public listCountries(
    actor?: AuthorizedActor | null,
    options?: { activeOnly?: boolean; search?: string },
  ): GeographyCountry[] {
    this.checkManagePermission(actor);
    let result = [...this.countries];
    if (options?.activeOnly) {
      result = result.filter((c) => c.active);
    }
    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.isoCode.toLowerCase().includes(q) ||
          c.localizedNames.en.toLowerCase().includes(q) ||
          c.localizedNames.fr.toLowerCase().includes(q),
      );
    }
    return result.sort((a, b) => a.sortOrder - b.sortOrder).map((c) => structuredClone(c));
  }

  public getCountryById(id: string, actor?: AuthorizedActor | null): GeographyCountry | null {
    this.checkManagePermission(actor);
    const country = this.countries.find((c) => c.id === id);
    return country ? structuredClone(country) : null;
  }

  public getCountryByIsoCode(
    isoCode: string,
    actor?: AuthorizedActor | null,
  ): GeographyCountry | null {
    this.checkManagePermission(actor);
    const upper = isoCode.toUpperCase().trim();
    const country = this.countries.find((c) => c.isoCode === upper);
    return country ? structuredClone(country) : null;
  }

  public createCountry(
    input: CreateCountryInput,
    actor?: AuthorizedActor | null,
  ): GeographyCountry {
    this.checkManagePermission(actor);

    const isoCode = (input.isoCode || "").toUpperCase().trim();
    if (!isValidIso2CountryCode(isoCode)) {
      throw new GeographyValidationError(
        `Invalid ISO2 country code "${input.isoCode}". Must be an approved 2-letter ISO 3166-1 alpha-2 code.`,
      );
    }
    if (!input.name?.trim()) {
      throw new GeographyValidationError("Country name is required.");
    }
    if (this.countries.some((c) => c.isoCode === isoCode)) {
      throw new GeographyValidationError(`Country with ISO2 code '${isoCode}' already exists.`);
    }
    if (this.countries.some((c) => c.name.toLowerCase() === input.name.trim().toLowerCase())) {
      throw new GeographyValidationError(`Country '${input.name.trim()}' already exists.`);
    }

    const localizedNames = this.validateLocalizedNames(input.name, input.localizedNames);
    const timezone = input.timezone?.trim() || "UTC";
    if (!isValidIanaTimezone(timezone)) {
      throw new GeographyValidationError(`Invalid canonical IANA timezone "${timezone}".`);
    }
    const sortOrder = this.validateSortOrder(
      input.sortOrder !== undefined ? input.sortOrder : this.countries.length + 1,
    );
    const active = this.validateActiveFlag(input.active !== undefined ? input.active : true);

    const now = new Date().toISOString();
    const newCountry: GeographyCountry = {
      id: `geo_cty_${isoCode.toLowerCase()}`,
      isoCode,
      name: localizedNames.en,
      localizedNames,
      timezone,
      currency: input.currency?.toUpperCase().trim() || "EUR",
      phoneCode: input.phoneCode?.trim(),
      sortOrder,
      active,
      cityCount: 0,
      destinationCount: 0,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.countries.push(structuredClone(newCountry));
    this.recalculateCounts();
    return structuredClone(newCountry);
  }

  public updateCountry(
    id: string,
    input: UpdateCountryInput,
    actor?: AuthorizedActor | null,
  ): GeographyCountry {
    this.checkManagePermission(actor);

    const countryIndex = this.countries.findIndex((c) => c.id === id);
    if (countryIndex === -1) {
      throw new GeographyValidationError(`Country with id '${id}' not found.`);
    }

    const existing = this.countries[countryIndex];
    if (typeof input.version !== "number" || input.version !== existing.version) {
      throw new StaleGeographyVersionConflictError(input.version, existing.version);
    }

    const candidate = structuredClone(existing);

    if (input.isoCode !== undefined) {
      const isoCode = input.isoCode.toUpperCase().trim();
      if (!isValidIso2CountryCode(isoCode)) {
        throw new GeographyValidationError(
          `Invalid ISO2 country code "${input.isoCode}". Must be an approved 2-letter ISO 3166-1 alpha-2 code.`,
        );
      }
      if (this.countries.some((c) => c.id !== id && c.isoCode === isoCode)) {
        throw new GeographyValidationError(`Country with ISO2 code '${isoCode}' already exists.`);
      }
      candidate.isoCode = isoCode;
    }

    if (input.name !== undefined) {
      if (!input.name.trim()) {
        throw new GeographyValidationError("Country name cannot be empty.");
      }
      if (
        this.countries.some(
          (c) => c.id !== id && c.name.toLowerCase() === input.name?.trim().toLowerCase(),
        )
      ) {
        throw new GeographyValidationError(`Country '${input.name.trim()}' already exists.`);
      }
      candidate.name = input.name.trim();
    }

    if (input.localizedNames !== undefined) {
      candidate.localizedNames = this.validateLocalizedNames(candidate.name, input.localizedNames);
      candidate.name = candidate.localizedNames.en;
    }

    if (input.timezone !== undefined) {
      const tz = input.timezone.trim();
      if (!isValidIanaTimezone(tz)) {
        throw new GeographyValidationError(`Invalid canonical IANA timezone "${input.timezone}".`);
      }
      candidate.timezone = tz;
    }

    if (input.currency !== undefined) {
      candidate.currency = input.currency.toUpperCase().trim() || undefined;
    }
    if (input.phoneCode !== undefined) {
      candidate.phoneCode = input.phoneCode.trim() || undefined;
    }
    if (input.sortOrder !== undefined) {
      candidate.sortOrder = this.validateSortOrder(input.sortOrder);
    }
    if (input.active !== undefined) {
      candidate.active = this.validateActiveFlag(input.active);
    }

    candidate.version += 1;
    candidate.updatedAt = new Date().toISOString();

    // Commit atomically after all validations pass
    this.countries[countryIndex] = candidate;

    for (const city of this.cities) {
      if (city.countryId === id) {
        city.countryName = candidate.name;
        city.countryIsoCode = candidate.isoCode;
      }
    }
    for (const dest of this.destinations) {
      if (dest.countryId === id) {
        dest.countryName = candidate.name;
        dest.countryIsoCode = candidate.isoCode;
      }
    }

    this.recalculateCounts();
    return structuredClone(candidate);
  }

  // --- Cities ---

  public listCities(
    actor?: AuthorizedActor | null,
    options?: { countryId?: string; activeOnly?: boolean; search?: string },
  ): GeographyCity[] {
    this.checkManagePermission(actor);
    let result = [...this.cities];
    if (options?.countryId && options.countryId !== "ALL") {
      result = result.filter((c) => c.countryId === options.countryId);
    }
    if (options?.activeOnly) {
      result = result.filter((c) => c.active);
    }
    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.countryName.toLowerCase().includes(q) ||
          c.timezone.toLowerCase().includes(q),
      );
    }
    return result.sort((a, b) => a.sortOrder - b.sortOrder).map((c) => structuredClone(c));
  }

  public getCityById(id: string, actor?: AuthorizedActor | null): GeographyCity | null {
    this.checkManagePermission(actor);
    const city = this.cities.find((c) => c.id === id);
    return city ? structuredClone(city) : null;
  }

  public createCity(input: CreateCityInput, actor?: AuthorizedActor | null): GeographyCity {
    this.checkManagePermission(actor);

    if (!input.countryId?.trim()) {
      throw new GeographyValidationError("Parent country is required.");
    }
    const country = this.countries.find((c) => c.id === input.countryId.trim());
    if (!country) {
      throw new GeographyValidationError(`Country with id '${input.countryId}' does not exist.`);
    }
    if (!input.name?.trim()) {
      throw new GeographyValidationError("City name is required.");
    }
    const localizedNames = this.validateLocalizedNames(input.name, input.localizedNames);

    // Duplicate city per country check (SRS / ERD UNIQUE(country_id, lower(name_i18n->>'en')))
    if (
      this.cities.some(
        (c) =>
          c.countryId === country.id &&
          c.localizedNames.en.toLowerCase() === localizedNames.en.toLowerCase(),
      )
    ) {
      throw new GeographyValidationError(
        `City '${localizedNames.en}' already exists in country '${country.name}'.`,
      );
    }

    if (!isValidIanaTimezone(input.timezone)) {
      throw new GeographyValidationError(
        `Invalid canonical IANA timezone identifier '${input.timezone}' for city.`,
      );
    }

    const sortOrder = this.validateSortOrder(
      input.sortOrder !== undefined ? input.sortOrder : this.cities.length + 1,
    );
    const active = this.validateActiveFlag(input.active !== undefined ? input.active : true);

    const now = new Date().toISOString();
    const citySlug = localizedNames.en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const newCity: GeographyCity = {
      id: `geo_city_${citySlug}_${Date.now().toString(36).slice(-4)}`,
      countryId: country.id,
      countryName: country.name,
      countryIsoCode: country.isoCode,
      name: localizedNames.en,
      localizedNames,
      timezone: input.timezone.trim(),
      sortOrder,
      active,
      destinationCount: 0,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.cities.push(structuredClone(newCity));
    this.recalculateCounts();
    return structuredClone(newCity);
  }

  public updateCity(
    id: string,
    input: UpdateCityInput,
    actor?: AuthorizedActor | null,
  ): GeographyCity {
    this.checkManagePermission(actor);

    const cityIndex = this.cities.findIndex((c) => c.id === id);
    if (cityIndex === -1) {
      throw new GeographyValidationError(`City with id '${id}' not found.`);
    }

    const existing = this.cities[cityIndex];
    if (typeof input.version !== "number" || input.version !== existing.version) {
      throw new StaleGeographyVersionConflictError(input.version, existing.version);
    }

    // Do not silently move historical cities into another country
    if (input.countryId && input.countryId !== existing.countryId) {
      throw new GeographyValidationError(
        "Reassigning an existing city to a different country is prohibited to preserve historical geography integrity.",
      );
    }

    const candidate = structuredClone(existing);

    if (input.name !== undefined) {
      if (!input.name.trim()) {
        throw new GeographyValidationError("City name cannot be empty.");
      }
      candidate.name = input.name.trim();
    }

    if (input.localizedNames !== undefined) {
      candidate.localizedNames = this.validateLocalizedNames(candidate.name, input.localizedNames);
      candidate.name = candidate.localizedNames.en;
    } else if (input.name !== undefined) {
      candidate.localizedNames.en = candidate.name;
    }

    // Check duplicate city name within same country
    if (
      this.cities.some(
        (c) =>
          c.id !== id &&
          c.countryId === candidate.countryId &&
          c.localizedNames.en.toLowerCase() === candidate.localizedNames.en.toLowerCase(),
      )
    ) {
      throw new GeographyValidationError(
        `City '${candidate.localizedNames.en}' already exists in country '${candidate.countryName}'.`,
      );
    }

    if (input.timezone !== undefined) {
      if (!isValidIanaTimezone(input.timezone)) {
        throw new GeographyValidationError(
          `Invalid canonical IANA timezone '${input.timezone}' for city.`,
        );
      }
      candidate.timezone = input.timezone.trim();
    }

    if (input.sortOrder !== undefined) {
      candidate.sortOrder = this.validateSortOrder(input.sortOrder);
    }
    if (input.active !== undefined) {
      candidate.active = this.validateActiveFlag(input.active);
    }

    candidate.version += 1;
    candidate.updatedAt = new Date().toISOString();

    this.cities[cityIndex] = candidate;

    for (const dest of this.destinations) {
      if (dest.cityId === id) {
        dest.cityName = candidate.name;
      }
    }

    this.recalculateCounts();
    return structuredClone(candidate);
  }

  // --- Destinations ---

  public listDestinations(
    actor?: AuthorizedActor | null,
    options?: { cityId?: string; countryId?: string; activeOnly?: boolean; search?: string },
  ): GeographyDestination[] {
    this.checkManagePermission(actor);
    let result = [...this.destinations];
    if (options?.countryId && options.countryId !== "ALL") {
      result = result.filter((d) => d.countryId === options.countryId);
    }
    if (options?.cityId && options.cityId !== "ALL") {
      result = result.filter((d) => d.cityId === options.cityId);
    }
    if (options?.activeOnly) {
      result = result.filter((d) => d.active);
    }
    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      result = result.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.cityName.toLowerCase().includes(q) ||
          d.countryName.toLowerCase().includes(q) ||
          d.timezone.toLowerCase().includes(q) ||
          d.slug.toLowerCase().includes(q),
      );
    }
    return result.sort((a, b) => a.sortOrder - b.sortOrder).map((d) => structuredClone(d));
  }

  public getDestinationById(
    id: string,
    actor?: AuthorizedActor | null,
  ): GeographyDestination | null {
    this.checkManagePermission(actor);
    const dest = this.destinations.find((d) => d.id === id);
    return dest ? structuredClone(dest) : null;
  }

  public createDestination(
    input: CreateDestinationInput,
    actor?: AuthorizedActor | null,
  ): GeographyDestination {
    this.checkManagePermission(actor);

    if (!input.cityId?.trim()) {
      throw new GeographyValidationError("Parent city is required.");
    }
    const city = this.cities.find((c) => c.id === input.cityId.trim());
    if (!city) {
      throw new GeographyValidationError(`City with id '${input.cityId}' does not exist.`);
    }
    if (!input.name?.trim()) {
      throw new GeographyValidationError("Destination name is required.");
    }

    const localizedNames = this.validateLocalizedNames(input.name, input.localizedNames);

    const destType: DestinationType = input.type || "DISTRICT";
    if (!APPROVED_DESTINATION_TYPES.includes(destType)) {
      throw new GeographyValidationError(`Invalid destination type '${String(input.type)}'.`);
    }

    const timezone = input.timezone?.trim() || city.timezone;
    if (!isValidIanaTimezone(timezone)) {
      throw new GeographyValidationError(`Invalid canonical IANA timezone '${timezone}'.`);
    }

    this.validateCoordinates(input.coordinates);
    const sortOrder = this.validateSortOrder(
      input.sortOrder !== undefined ? input.sortOrder : this.destinations.length + 1,
    );
    const active = this.validateActiveFlag(input.active !== undefined ? input.active : true);

    const slug = (
      input.slug?.trim() ||
      localizedNames.en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
    ).toLowerCase();

    if (
      this.destinations.some(
        (d) =>
          (d.cityId === city.id &&
            d.localizedNames.en.toLowerCase() === localizedNames.en.toLowerCase()) ||
          d.slug === slug,
      )
    ) {
      throw new GeographyValidationError(
        `Duplicate destination '${localizedNames.en}' or slug '${slug}' in city '${city.name}'.`,
      );
    }

    const now = new Date().toISOString();
    const newDest: GeographyDestination = {
      id: `geo_dst_${slug}_${Date.now().toString(36).slice(-4)}`,
      countryId: city.countryId,
      countryName: city.countryName,
      countryIsoCode: city.countryIsoCode,
      cityId: city.id,
      cityName: city.name,
      name: localizedNames.en,
      slug,
      type: destType,
      timezone,
      localizedNames,
      coordinates: input.coordinates ? structuredClone(input.coordinates) : undefined,
      sortOrder,
      active,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.destinations.push(structuredClone(newDest));
    this.recalculateCounts();
    return structuredClone(newDest);
  }

  public updateDestination(
    id: string,
    input: UpdateDestinationInput,
    actor?: AuthorizedActor | null,
  ): GeographyDestination {
    this.checkManagePermission(actor);

    const destIndex = this.destinations.findIndex((d) => d.id === id);
    if (destIndex === -1) {
      throw new GeographyValidationError(`Destination with id '${id}' not found.`);
    }

    const existing = this.destinations[destIndex];
    if (typeof input.version !== "number" || input.version !== existing.version) {
      throw new StaleGeographyVersionConflictError(input.version, existing.version);
    }

    // Do not silently move historical destinations into another city
    if (input.cityId && input.cityId !== existing.cityId) {
      throw new GeographyValidationError(
        "Reassigning an existing destination to a different city is prohibited to preserve historical geography integrity.",
      );
    }

    const candidate = structuredClone(existing);

    if (input.name !== undefined) {
      if (!input.name.trim()) {
        throw new GeographyValidationError("Destination name cannot be empty.");
      }
      candidate.name = input.name.trim();
    }

    if (input.localizedNames !== undefined) {
      candidate.localizedNames = this.validateLocalizedNames(candidate.name, input.localizedNames);
      candidate.name = candidate.localizedNames.en;
    } else if (input.name !== undefined) {
      candidate.localizedNames.en = candidate.name;
    }

    if (input.slug !== undefined) {
      const normalizedSlug = input.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      if (!normalizedSlug) {
        throw new GeographyValidationError("Destination slug cannot be empty.");
      }
      candidate.slug = normalizedSlug;
    }

    if (
      this.destinations.some(
        (d) =>
          d.id !== id &&
          ((d.cityId === candidate.cityId &&
            d.localizedNames.en.toLowerCase() === candidate.localizedNames.en.toLowerCase()) ||
            d.slug === candidate.slug),
      )
    ) {
      throw new GeographyValidationError(
        `Duplicate destination '${candidate.localizedNames.en}' or slug '${candidate.slug}'.`,
      );
    }

    if (input.type !== undefined) {
      if (!APPROVED_DESTINATION_TYPES.includes(input.type)) {
        throw new GeographyValidationError(`Invalid destination type '${String(input.type)}'.`);
      }
      candidate.type = input.type;
    }

    if (input.timezone !== undefined) {
      const tz = input.timezone.trim();
      if (!isValidIanaTimezone(tz)) {
        throw new GeographyValidationError(`Invalid canonical IANA timezone '${tz}'.`);
      }
      candidate.timezone = tz;
    }

    if (input.coordinates !== undefined) {
      this.validateCoordinates(input.coordinates);
      candidate.coordinates = structuredClone(input.coordinates);
    }
    if (input.sortOrder !== undefined) {
      candidate.sortOrder = this.validateSortOrder(input.sortOrder);
    }
    if (input.active !== undefined) {
      candidate.active = this.validateActiveFlag(input.active);
    }

    candidate.version += 1;
    candidate.updatedAt = new Date().toISOString();

    this.destinations[destIndex] = candidate;
    this.recalculateCounts();
    return structuredClone(candidate);
  }

  // --- Directory Aggregate (For CC-GEO-01 Table) ---

  public getDirectoryItems(
    actor?: AuthorizedActor | null,
    options?: GeographyFilterOptions,
  ): { items: GeographyDirectoryItem[]; total: number } {
    this.checkManagePermission(actor);

    let items: GeographyDirectoryItem[] = this.destinations.map((d) => ({
      id: d.id,
      countryId: d.countryId,
      countryName: d.countryName,
      countryIsoCode: d.countryIsoCode,
      cityId: d.cityId,
      cityName: d.cityName,
      destinationId: d.id,
      destinationName: d.name,
      destinationType: d.type,
      timezone: d.timezone,
      active: d.active,
      sortOrder: d.sortOrder,
      itemType: "DESTINATION",
    }));

    if (options?.countryId && options.countryId !== "ALL") {
      items = items.filter((i) => i.countryId === options.countryId);
    }
    if (options?.cityId && options.cityId !== "ALL") {
      items = items.filter((i) => i.cityId === options.cityId);
    }
    if (options?.destinationId && options.destinationId !== "ALL") {
      items = items.filter((i) => i.destinationId === options.destinationId);
    }
    if (options?.active !== undefined && options.active !== "ALL") {
      items = items.filter((i) => i.active === options.active);
    }
    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      items = items.filter(
        (i) =>
          i.countryName.toLowerCase().includes(q) ||
          i.countryIsoCode.toLowerCase().includes(q) ||
          i.cityName?.toLowerCase().includes(q) ||
          i.destinationName?.toLowerCase().includes(q) ||
          i.timezone.toLowerCase().includes(q),
      );
    }

    const sortBy = options?.sortBy || "sortOrder";
    const sortOrder = options?.sortOrder || "asc";
    items.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "country") cmp = a.countryName.localeCompare(b.countryName);
      else if (sortBy === "city") cmp = (a.cityName || "").localeCompare(b.cityName || "");
      else if (sortBy === "destination")
        cmp = (a.destinationName || "").localeCompare(b.destinationName || "");
      else if (sortBy === "timezone") cmp = a.timezone.localeCompare(b.timezone);
      else cmp = a.sortOrder - b.sortOrder;
      return sortOrder === "asc" ? cmp : -cmp;
    });

    const total = items.length;
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const paginated = items
      .slice((page - 1) * pageSize, page * pageSize)
      .map((i) => structuredClone(i));

    return { items: paginated, total };
  }

  // --- CC-GEO-05: UI-API-07 Structural Coverage Assignment Context ---

  /**
   * Resolves coverage inspection for an explicitly verified invoking Service or Vendor context.
   * Preserves UI-API-07 boundary: never fabricates coverage statuses ("Full"/"Partial")
   * and never substitutes hardcoded fallback entities.
   */
  public getCoverageAssignment(
    contextType: CoverageContextType,
    entityId: string,
    actor?: AuthorizedActor | null,
  ): GeographicCoverageContext {
    const validActor = this.requireAuthenticatedActor(actor);

    if (contextType !== "SERVICE" && contextType !== "VENDOR") {
      throw new GeographyValidationError(`Unsupported coverage context type "${contextType}".`);
    }
    if (!entityId || !entityId.trim()) {
      throw new GeographyValidationError("An explicit invoking entityId is required.");
    }

    const cleanId = entityId.trim();
    let entityName = "";

    if (contextType === "SERVICE") {
      const canInspectService =
        hasEffectivePermission(validActor, "geography.manage") ||
        hasEffectivePermission(validActor, "catalog.view") ||
        hasEffectivePermission(validActor, "catalog.manage");
      if (!canInspectService) {
        throw new UnauthorizedGeographyAccessError(
          "Unauthorized: Actor lacks permission to inspect service geographic coverage.",
        );
      }
      const service = serviceRepository.getServiceById(cleanId);
      if (!service) {
        throw new GeographyValidationError(`Invoking service "${cleanId}" was not found.`);
      }
      entityName = service.name;
    } else {
      // VENDOR context
      if (validActor.role === "VENDOR") {
        if (!validActor.vendorId || validActor.vendorId.toLowerCase() !== cleanId.toLowerCase()) {
          throw new UnauthorizedGeographyAccessError(
            "Unauthorized: Cross-vendor geographic coverage access is prohibited.",
          );
        }
      } else if (
        !hasEffectivePermission(validActor, "geography.manage") &&
        !hasEffectivePermission(validActor, "vendor.view")
      ) {
        throw new UnauthorizedGeographyAccessError(
          "Unauthorized: Actor lacks permission to inspect vendor geographic coverage.",
        );
      }

      const vendor = vendorRepository.getVendorById(validActor, cleanId);
      if (!vendor) {
        throw new GeographyValidationError(`Invoking vendor "${cleanId}" was not found.`);
      }
      entityName = vendor.displayName;
    }

    // List active geographic reference rows with honest unresolved coverage (no fabrication!)
    const activeCountryIds = new Set(this.countries.filter((c) => c.active).map((c) => c.id));
    const activeCityIds = new Set(this.cities.filter((c) => c.active).map((c) => c.id));

    const coverages: GeographicCoverageItem[] = this.destinations
      .filter((d) => d.active && activeCountryIds.has(d.countryId) && activeCityIds.has(d.cityId))
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((d) => ({
        id: `cov_${d.id}`,
        countryId: d.countryId,
        countryName: d.countryName,
        countryIsoCode: d.countryIsoCode,
        cityId: d.cityId,
        cityName: d.cityName,
        destinationId: d.id,
        destinationName: d.name,
        activeContext: "Active Reference",
        intendedCoverage: "Unresolved (UI-API-07)",
      }));

    return structuredClone({
      contextType,
      entityId: cleanId,
      entityName,
      coverages,
    });
  }

  /**
   * UI-API-07 Architectural Boundary:
   * Backend persistence contract for coverage assignment is unresolved.
   * Requires authorized actor check and always rejects mutation attempts without side effects.
   */
  public saveCoverageAssignment(
    _context: GeographicCoverageContext,
    actor?: AuthorizedActor | null,
  ): never {
    this.checkManagePermission(actor);
    throw new UnresolvedCoverageContractError();
  }
}

export const geographyRepository = new GeographyRepository();
