import type {
  AuthorizedActor,
  CoverageContextType,
  CreateCityInput,
  CreateCountryInput,
  CreateDestinationInput,
  GeographicCoverageContext,
  GeographicCoverageItem,
  GeographyCity,
  GeographyCountry,
  GeographyDestination,
  GeographyDirectoryItem,
  GeographyFilterOptions,
  UpdateCityInput,
  UpdateCountryInput,
  UpdateDestinationInput,
} from "@/types";
import { hasCommandCenterPermission } from "@/types";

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
    this.countries = INITIAL_COUNTRIES.map((c) => ({
      ...c,
      localizedNames: { ...c.localizedNames },
    }));
    this.cities = INITIAL_CITIES.map((c) => ({
      ...c,
      localizedNames: { ...c.localizedNames },
    }));
    this.destinations = INITIAL_DESTINATIONS.map((d) => ({
      ...d,
      localizedNames: { ...d.localizedNames },
      coordinates: d.coordinates ? { ...d.coordinates } : undefined,
    }));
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

  private checkViewPermission(actor?: AuthorizedActor | null): void {
    if (!actor) return;
    if (
      !hasCommandCenterPermission(actor.role, "view:dashboard") &&
      !hasCommandCenterPermission(actor.role, "view:assets")
    ) {
      throw new UnauthorizedGeographyAccessError(
        "Actor does not possess permission to view geography resources.",
      );
    }
  }

  private checkManagePermission(actor?: AuthorizedActor | null): void {
    if (!actor) return;
    if (
      actor.role !== "SUPER_ADMIN" &&
      actor.role !== "ADMIN" &&
      !hasCommandCenterPermission(actor.role, "manage:assets")
    ) {
      throw new UnauthorizedGeographyAccessError(
        "Actor does not possess administrative permission to manage geography resources.",
      );
    }
  }

  // --- Countries ---

  public listCountries(
    actor?: AuthorizedActor | null,
    options?: { activeOnly?: boolean; search?: string },
  ): GeographyCountry[] {
    this.checkViewPermission(actor);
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
    return result.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public getCountryById(id: string, actor?: AuthorizedActor | null): GeographyCountry | null {
    this.checkViewPermission(actor);
    const country = this.countries.find((c) => c.id === id);
    return country ? { ...country, localizedNames: { ...country.localizedNames } } : null;
  }

  public getCountryByIsoCode(
    isoCode: string,
    actor?: AuthorizedActor | null,
  ): GeographyCountry | null {
    this.checkViewPermission(actor);
    const upper = isoCode.toUpperCase().trim();
    const country = this.countries.find((c) => c.isoCode === upper);
    return country ? { ...country, localizedNames: { ...country.localizedNames } } : null;
  }

  public createCountry(
    input: CreateCountryInput,
    actor?: AuthorizedActor | null,
  ): GeographyCountry {
    this.checkManagePermission(actor);

    const isoCode = input.isoCode.toUpperCase().trim();
    if (!isoCode || isoCode.length !== 2) {
      throw new GeographyValidationError("ISO2 code must be exactly 2 uppercase characters.");
    }
    if (!input.name?.trim()) {
      throw new GeographyValidationError("Country name is required.");
    }
    if (this.countries.some((c) => c.isoCode === isoCode)) {
      throw new GeographyValidationError(`Country with ISO2 code '${isoCode}' already exists.`);
    }

    const now = new Date().toISOString();
    const newCountry: GeographyCountry = {
      id: `geo_cty_${isoCode.toLowerCase()}`,
      isoCode,
      name: input.name.trim(),
      localizedNames: {
        en: input.localizedNames?.en?.trim() || input.name.trim(),
        fr: input.localizedNames?.fr?.trim() || input.name.trim(),
      },
      timezone: input.timezone?.trim() || "UTC",
      currency: input.currency?.toUpperCase().trim() || "EUR",
      phoneCode: input.phoneCode?.trim(),
      sortOrder: input.sortOrder !== undefined ? input.sortOrder : this.countries.length + 1,
      active: input.active !== undefined ? input.active : true,
      cityCount: 0,
      destinationCount: 0,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.countries.push(newCountry);
    this.recalculateCounts();
    return { ...newCountry, localizedNames: { ...newCountry.localizedNames } };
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
    if (input.version !== existing.version) {
      throw new StaleGeographyVersionConflictError(input.version, existing.version);
    }

    if (input.isoCode) {
      const isoCode = input.isoCode.toUpperCase().trim();
      if (isoCode.length !== 2) {
        throw new GeographyValidationError("ISO2 code must be exactly 2 uppercase characters.");
      }
      if (this.countries.some((c) => c.id !== id && c.isoCode === isoCode)) {
        throw new GeographyValidationError(`Country with ISO2 code '${isoCode}' already exists.`);
      }
      existing.isoCode = isoCode;
    }

    if (input.name !== undefined) {
      if (!input.name.trim()) {
        throw new GeographyValidationError("Country name cannot be empty.");
      }
      existing.name = input.name.trim();
    }

    if (input.localizedNames) {
      existing.localizedNames = {
        en: input.localizedNames.en?.trim() || existing.localizedNames.en,
        fr: input.localizedNames.fr?.trim() || existing.localizedNames.fr,
      };
    }

    if (input.timezone !== undefined) existing.timezone = input.timezone.trim() || undefined;
    if (input.currency !== undefined)
      existing.currency = input.currency.toUpperCase().trim() || undefined;
    if (input.phoneCode !== undefined) existing.phoneCode = input.phoneCode.trim() || undefined;
    if (input.sortOrder !== undefined) existing.sortOrder = input.sortOrder;
    if (input.active !== undefined) existing.active = input.active;

    existing.version += 1;
    existing.updatedAt = new Date().toISOString();

    // Propagate country name to child cities and destinations
    for (const city of this.cities) {
      if (city.countryId === id) {
        city.countryName = existing.name;
        city.countryIsoCode = existing.isoCode;
      }
    }
    for (const dest of this.destinations) {
      if (dest.countryId === id) {
        dest.countryName = existing.name;
        dest.countryIsoCode = existing.isoCode;
      }
    }

    this.recalculateCounts();
    return { ...existing, localizedNames: { ...existing.localizedNames } };
  }

  // --- Cities ---

  public listCities(
    actor?: AuthorizedActor | null,
    options?: { countryId?: string; activeOnly?: boolean; search?: string },
  ): GeographyCity[] {
    this.checkViewPermission(actor);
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
    return result.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public getCityById(id: string, actor?: AuthorizedActor | null): GeographyCity | null {
    this.checkViewPermission(actor);
    const city = this.cities.find((c) => c.id === id);
    return city ? { ...city, localizedNames: { ...city.localizedNames } } : null;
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
    if (!input.timezone?.trim()) {
      throw new GeographyValidationError("Timezone (IANA identifier) is required for city.");
    }

    const now = new Date().toISOString();
    const citySlug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const newCity: GeographyCity = {
      id: `geo_city_${citySlug}_${Date.now().toString(36).slice(-4)}`,
      countryId: country.id,
      countryName: country.name,
      countryIsoCode: country.isoCode,
      name: input.name.trim(),
      localizedNames: {
        en: input.localizedNames?.en?.trim() || input.name.trim(),
        fr: input.localizedNames?.fr?.trim() || input.name.trim(),
      },
      timezone: input.timezone.trim(),
      sortOrder: input.sortOrder !== undefined ? input.sortOrder : this.cities.length + 1,
      active: input.active !== undefined ? input.active : true,
      destinationCount: 0,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.cities.push(newCity);
    this.recalculateCounts();
    return { ...newCity, localizedNames: { ...newCity.localizedNames } };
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
    if (input.version !== existing.version) {
      throw new StaleGeographyVersionConflictError(input.version, existing.version);
    }

    if (input.countryId && input.countryId !== existing.countryId) {
      const country = this.countries.find((c) => c.id === input.countryId);
      if (!country) {
        throw new GeographyValidationError(`Target country '${input.countryId}' does not exist.`);
      }
      existing.countryId = country.id;
      existing.countryName = country.name;
      existing.countryIsoCode = country.isoCode;
    }

    if (input.name !== undefined) {
      if (!input.name.trim()) {
        throw new GeographyValidationError("City name cannot be empty.");
      }
      existing.name = input.name.trim();
    }

    if (input.localizedNames) {
      existing.localizedNames = {
        en: input.localizedNames.en?.trim() || existing.localizedNames.en,
        fr: input.localizedNames.fr?.trim() || existing.localizedNames.fr,
      };
    }

    if (input.timezone !== undefined) {
      if (!input.timezone.trim()) {
        throw new GeographyValidationError("City timezone cannot be empty.");
      }
      existing.timezone = input.timezone.trim();
    }

    if (input.sortOrder !== undefined) existing.sortOrder = input.sortOrder;
    if (input.active !== undefined) existing.active = input.active;

    existing.version += 1;
    existing.updatedAt = new Date().toISOString();

    // Propagate changes to child destinations
    for (const dest of this.destinations) {
      if (dest.cityId === id) {
        dest.cityName = existing.name;
        dest.countryId = existing.countryId;
        dest.countryName = existing.countryName;
        dest.countryIsoCode = existing.countryIsoCode;
      }
    }

    this.recalculateCounts();
    return { ...existing, localizedNames: { ...existing.localizedNames } };
  }

  // --- Destinations ---

  public listDestinations(
    actor?: AuthorizedActor | null,
    options?: { cityId?: string; countryId?: string; activeOnly?: boolean; search?: string },
  ): GeographyDestination[] {
    this.checkViewPermission(actor);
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
    return result.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public getDestinationById(
    id: string,
    actor?: AuthorizedActor | null,
  ): GeographyDestination | null {
    this.checkViewPermission(actor);
    const dest = this.destinations.find((d) => d.id === id);
    return dest ? { ...dest, localizedNames: { ...dest.localizedNames } } : null;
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

    const slug =
      input.slug?.trim() ||
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const now = new Date().toISOString();
    const newDest: GeographyDestination = {
      id: `geo_dst_${slug}_${Date.now().toString(36).slice(-4)}`,
      countryId: city.countryId,
      countryName: city.countryName,
      countryIsoCode: city.countryIsoCode,
      cityId: city.id,
      cityName: city.name,
      name: input.name.trim(),
      slug,
      type: input.type || "DISTRICT",
      timezone: input.timezone?.trim() || city.timezone,
      localizedNames: {
        en: input.localizedNames?.en?.trim() || input.name.trim(),
        fr: input.localizedNames?.fr?.trim() || input.name.trim(),
      },
      coordinates: input.coordinates,
      sortOrder: input.sortOrder !== undefined ? input.sortOrder : this.destinations.length + 1,
      active: input.active !== undefined ? input.active : true,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.destinations.push(newDest);
    this.recalculateCounts();
    return { ...newDest, localizedNames: { ...newDest.localizedNames } };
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
    if (input.version !== existing.version) {
      throw new StaleGeographyVersionConflictError(input.version, existing.version);
    }

    if (input.cityId && input.cityId !== existing.cityId) {
      const city = this.cities.find((c) => c.id === input.cityId);
      if (!city) {
        throw new GeographyValidationError(`Target city '${input.cityId}' does not exist.`);
      }
      existing.cityId = city.id;
      existing.cityName = city.name;
      existing.countryId = city.countryId;
      existing.countryName = city.countryName;
      existing.countryIsoCode = city.countryIsoCode;
    }

    if (input.name !== undefined) {
      if (!input.name.trim()) {
        throw new GeographyValidationError("Destination name cannot be empty.");
      }
      existing.name = input.name.trim();
    }

    if (input.slug?.trim()) {
      existing.slug = input.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
    }

    if (input.type !== undefined) existing.type = input.type;

    if (input.localizedNames) {
      existing.localizedNames = {
        en: input.localizedNames.en?.trim() || existing.localizedNames.en,
        fr: input.localizedNames.fr?.trim() || existing.localizedNames.fr,
      };
    }

    if (input.timezone !== undefined) {
      existing.timezone = input.timezone.trim() || existing.timezone;
    }

    if (input.coordinates !== undefined) existing.coordinates = input.coordinates;
    if (input.sortOrder !== undefined) existing.sortOrder = input.sortOrder;
    if (input.active !== undefined) existing.active = input.active;

    existing.version += 1;
    existing.updatedAt = new Date().toISOString();

    this.recalculateCounts();
    return { ...existing, localizedNames: { ...existing.localizedNames } };
  }

  // --- Directory Aggregate (For CC-GEO-01 Table) ---

  public getDirectoryItems(
    actor?: AuthorizedActor | null,
    options?: GeographyFilterOptions,
  ): { items: GeographyDirectoryItem[]; total: number } {
    this.checkViewPermission(actor);

    // Build flat row list per Destination (matching CC-GEO-01 layout)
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

    // Filter by country
    if (options?.countryId && options.countryId !== "ALL") {
      items = items.filter((i) => i.countryId === options.countryId);
    }

    // Filter by city
    if (options?.cityId && options.cityId !== "ALL") {
      items = items.filter((i) => i.cityId === options.cityId);
    }

    // Filter by destination
    if (options?.destinationId && options.destinationId !== "ALL") {
      items = items.filter((i) => i.destinationId === options.destinationId);
    }

    // Filter by active status
    if (options?.active !== undefined && options.active !== "ALL") {
      items = items.filter((i) => i.active === options.active);
    }

    // Filter by search string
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

    // Sort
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
    const paginated = items.slice((page - 1) * pageSize, page * pageSize);

    return { items: paginated, total };
  }

  // --- CC-GEO-05: Coverage Context & Assignment ---

  public getCoverageAssignment(
    contextType: CoverageContextType,
    entityId: string,
    actor?: AuthorizedActor | null,
  ): GeographicCoverageContext {
    this.checkViewPermission(actor);

    // Map all destinations to a default coverage view
    const coverages: GeographicCoverageItem[] = this.destinations.map((d, index) => {
      let intendedCoverage: "Full" | "Partial" | "Standard" | "Excluded" = "Standard";
      if (index === 0 || index === 1) intendedCoverage = "Full";
      else if (index === 2) intendedCoverage = "Partial";
      else if (index === 3) intendedCoverage = "Full";
      else if (index >= 4) intendedCoverage = "Standard";

      return {
        id: `cov_${d.id}`,
        countryId: d.countryId,
        countryName: d.countryName,
        countryIsoCode: d.countryIsoCode,
        cityId: d.cityId,
        cityName: d.cityName,
        destinationId: d.id,
        destinationName: d.name,
        activeContext: d.active ? "Active" : "Inactive",
        intendedCoverage,
      };
    });

    return {
      contextType,
      entityId,
      entityName:
        entityId === "srv_aviation_01"
          ? "Private Jet Charter · Europe"
          : entityId === "ven_01"
            ? "Monaco Luxury Aviation Ltd."
            : `Selected ${contextType === "SERVICE" ? "Service" : "Vendor"} (${entityId})`,
      coverages,
    };
  }

  /**
   * UI-API-07 Architectural Boundary:
   * Backend persistence contract for coverage assignment is unresolved.
   * Attempting to call this mutation throws an UnresolvedCoverageContractError.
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
