import {
  GeographyValidationError,
  StaleGeographyVersionConflictError,
  UnauthorizedGeographyAccessError,
  UnresolvedCoverageContractError,
  geographyRepository,
} from "@/lib/mock/geography";
import type { CommandCenterUser } from "@/types";
import { beforeEach, describe, expect, it } from "vitest";

const superAdminUser: CommandCenterUser = {
  id: "usr_admin_1",
  email: "admin@xtreme.local",
  name: "Master Admin",
  role: "SUPER_ADMIN",
};

const adminUser: CommandCenterUser = {
  id: "usr_admin_2",
  email: "ops@xtreme.local",
  name: "Operations Admin",
  role: "ADMIN",
};

const adminWithGeoOverride: CommandCenterUser = {
  ...adminUser,
  permissionOverrides: [{ permission: "geography.manage", effect: "ALLOW" }],
};

const conciergeUser: CommandCenterUser = {
  id: "usr_concierge_1",
  email: "concierge@xtreme.local",
  name: "Lead Concierge",
  role: "CONCIERGE",
};

const vendorUser: CommandCenterUser = {
  id: "usr_vendor_1",
  email: "vendor@monacochauffeur.com",
  name: "Monaco Chauffeur Fleet",
  role: "VENDOR",
  vendorId: "vnd_005",
};

describe("Batch 11 Geography Repositories & UI-API-07 Boundary", () => {
  beforeEach(() => {
    geographyRepository.reset();
  });

  describe("Countries Management (CC-GEO-02)", () => {
    it("lists seeded countries with ISO2 codes and localized names", () => {
      const countries = geographyRepository.listCountries(superAdminUser);
      expect(countries.length).toBeGreaterThanOrEqual(6);

      const fr = countries.find((c) => c.isoCode === "FR");
      expect(fr).toBeDefined();
      expect(fr?.name).toBe("France");
      expect(fr?.localizedNames.fr).toBe("France");
      expect(fr?.timezone).toBe("Europe/Paris");
    });

    it("creates a new country with validation and authorization checks", () => {
      const created = geographyRepository.createCountry(
        {
          isoCode: "IT",
          name: "Italy",
          localizedNames: { en: "Italy", fr: "Italie" },
          timezone: "Europe/Rome",
          currency: "EUR",
          phoneCode: "+39",
          sortOrder: 10,
        },
        superAdminUser,
      );

      expect(created.id).toBe("geo_cty_it");
      expect(created.isoCode).toBe("IT");
      expect(created.version).toBe(1);

      const found = geographyRepository.getCountryById("geo_cty_it", superAdminUser);
      expect(found).toBeDefined();
      expect(found?.name).toBe("Italy");
    });

    it("rejects duplicate ISO2 code on create", () => {
      expect(() => {
        geographyRepository.createCountry(
          {
            isoCode: "FR",
            name: "Duplicate France",
          },
          superAdminUser,
        );
      }).toThrow(GeographyValidationError);
    });

    it("rejects unauthorized creation by unprivileged roles", () => {
      expect(() => {
        geographyRepository.createCountry(
          {
            isoCode: "ES",
            name: "Spain",
          },
          vendorUser,
        );
      }).toThrow(UnauthorizedGeographyAccessError);
    });

    it("updates country and increments version with optimistic locking", () => {
      const fr = geographyRepository.getCountryByIsoCode("FR", superAdminUser);
      expect(fr).toBeDefined();
      if (!fr) throw new Error("Expected France to be defined");

      const updated = geographyRepository.updateCountry(
        fr.id,
        {
          name: "French Republic",
          version: fr.version,
        },
        superAdminUser,
      );

      expect(updated.name).toBe("French Republic");
      expect(updated.version).toBe(fr.version + 1);

      // Stale update attempt
      expect(() => {
        geographyRepository.updateCountry(
          fr.id,
          {
            name: "Stale France",
            version: fr.version, // stale
          },
          superAdminUser,
        );
      }).toThrow(StaleGeographyVersionConflictError);
    });
  });

  describe("Cities Management (CC-GEO-03)", () => {
    it("lists cities filtered by country", () => {
      const usCities = geographyRepository.listCities(superAdminUser, {
        countryId: "geo_cty_us",
      });
      expect(usCities.length).toBe(2);
      expect(usCities.map((c) => c.name)).toContain("Los Angeles");
      expect(usCities.map((c) => c.name)).toContain("New York");
    });

    it("creates a new city linked to valid parent country with IANA timezone", () => {
      expect(() => {
        geographyRepository.createCity(
          {
            countryId: "geo_cty_fr",
            name: "Cannes",
            timezone: "Europe/Paris",
          },
          adminUser,
        );
      }).toThrow(UnauthorizedGeographyAccessError);

      const created = geographyRepository.createCity(
        {
          countryId: "geo_cty_fr",
          name: "Cannes",
          localizedNames: { en: "Cannes", fr: "Cannes" },
          timezone: "Europe/Paris",
        },
        adminWithGeoOverride,
      );

      expect(created.name).toBe("Cannes");
      expect(created.countryName).toBe("France");
      expect(created.countryIsoCode).toBe("FR");
      expect(created.timezone).toBe("Europe/Paris");
    });

    it("rejects city creation with nonexistent country", () => {
      expect(() => {
        geographyRepository.createCity(
          {
            countryId: "geo_cty_nonexistent",
            name: "Nowhere",
            timezone: "UTC",
          },
          adminWithGeoOverride,
        );
      }).toThrow(GeographyValidationError);
    });

    it("updates city and propagates to child destinations", () => {
      const nice = geographyRepository.getCityById("geo_city_nice", superAdminUser);
      expect(nice).toBeDefined();
      if (!nice) throw new Error("Expected Nice to be defined");

      const updated = geographyRepository.updateCity(
        nice.id,
        {
          name: "Nice Metropole",
          version: nice.version,
        },
        superAdminUser,
      );

      expect(updated.name).toBe("Nice Metropole");

      const dest = geographyRepository.getDestinationById("geo_dst_nce", superAdminUser);
      expect(dest?.cityName).toBe("Nice Metropole");
    });
  });

  describe("Destinations Management (CC-GEO-04)", () => {
    it("lists destinations by city and search query", () => {
      const searchRes = geographyRepository.listDestinations(superAdminUser, {
        search: "Beverly Hills",
      });
      expect(searchRes.length).toBe(1);
      expect(searchRes[0].name).toBe("Beverly Hills");
      expect(searchRes[0].type).toBe("DISTRICT");
      expect(searchRes[0].timezone).toBe("America/Los_Angeles");
    });

    it("creates a new destination inheriting city timezone", () => {
      const created = geographyRepository.createDestination(
        {
          cityId: "geo_city_nice",
          name: "Promenade des Anglais",
          type: "DISTRICT",
        },
        adminWithGeoOverride,
      );

      expect(created.name).toBe("Promenade des Anglais");
      expect(created.cityName).toBe("Nice");
      expect(created.timezone).toBe("Europe/Paris");
      expect(created.slug).toBe("promenade-des-anglais");
    });

    it("updates destination metadata with concurrency protection", () => {
      const dst = geographyRepository.getDestinationById("geo_dst_bev", superAdminUser);
      expect(dst).toBeDefined();
      if (!dst) throw new Error("Expected Beverly Hills to be defined");

      const updated = geographyRepository.updateDestination(
        dst.id,
        {
          name: "Beverly Hills Golden Triangle",
          version: dst.version,
        },
        superAdminUser,
      );

      expect(updated.name).toBe("Beverly Hills Golden Triangle");
      expect(updated.version).toBe(dst.version + 1);

      expect(() => {
        geographyRepository.updateDestination(
          dst.id,
          {
            name: "Stale Dest",
            version: dst.version,
          },
          superAdminUser,
        );
      }).toThrow(StaleGeographyVersionConflictError);
    });
  });

  describe("Directory & Flat Table Aggregate (CC-GEO-01)", () => {
    it("returns paginated directory items matching Figma CC-GEO-01", () => {
      const result = geographyRepository.getDirectoryItems(superAdminUser, {
        page: 1,
        pageSize: 5,
      });

      expect(result.total).toBeGreaterThanOrEqual(8);
      expect(result.items.length).toBe(5);

      const first = result.items[0];
      expect(first.countryName).toBe("United States");
      expect(first.cityName).toBe("Los Angeles");
      expect(first.destinationName).toBe("Beverly Hills");
      expect(first.timezone).toBe("America/Los_Angeles");
      expect(first.active).toBe(true);
    });

    it("filters directory items by country, city, destination, and active status", () => {
      const ukItems = geographyRepository.getDirectoryItems(superAdminUser, {
        countryId: "geo_cty_gb",
      });
      expect(ukItems.items.length).toBe(1);
      expect(ukItems.items[0].destinationName).toBe("Mayfair");
      expect(ukItems.items[0].timezone).toBe("Europe/London");
    });
  });

  describe("Geographic Coverage & UI-API-07 Architectural Boundary (CC-GEO-05)", () => {
    it("retrieves read-only coverage matrix for service context without fabricated persistence", () => {
      const cov = geographyRepository.getCoverageAssignment(
        "SERVICE",
        "srv_aviation_01",
        superAdminUser,
      );

      expect(cov.contextType).toBe("SERVICE");
      expect(cov.entityId).toBe("srv_aviation_01");
      expect(cov.entityName).toBe("Private Jet Charter · Europe");
      expect(cov.coverages.length).toBeGreaterThanOrEqual(8);
      expect(cov.coverages[0].countryName).toBe("United States");
      expect(cov.coverages[0].intendedCoverage).toBe("Unresolved (UI-API-07)");
    });

    it("retrieves read-only coverage matrix for real vendor context and rejects nonexistent entity", () => {
      const cov = geographyRepository.getCoverageAssignment("VENDOR", "vnd_005", superAdminUser);

      expect(cov.contextType).toBe("VENDOR");
      expect(cov.entityId).toBe("vnd_005");
      expect(cov.entityName).toBe("Monaco Chauffeur Prestige");
      expect(cov.coverages.length).toBeGreaterThanOrEqual(8);

      // Nonexistent vendor must be rejected
      expect(() => {
        geographyRepository.getCoverageAssignment("VENDOR", "ven_01", superAdminUser);
      }).toThrow(GeographyValidationError);

      // Cross-vendor inspection must be denied
      expect(() => {
        geographyRepository.getCoverageAssignment("VENDOR", "vnd_aerojet_99", vendorUser);
      }).toThrow(UnauthorizedGeographyAccessError);
    });

    it("enforces UI-API-07 boundary: saveCoverageAssignment throws UnresolvedCoverageContractError", () => {
      const cov = geographyRepository.getCoverageAssignment(
        "SERVICE",
        "srv_aviation_01",
        superAdminUser,
      );

      expect(() => {
        geographyRepository.saveCoverageAssignment(cov, superAdminUser);
      }).toThrow(UnresolvedCoverageContractError);
    });
  });
});
