import { describe, expect, it } from "vitest";
import {
  formatLocality,
  formatNominatimPlace,
  formatStreetLine,
} from "@/lib/nominatim";

describe("formatStreetLine", () => {
  it("puts house number after the street for clarity", () => {
    expect(
      formatStreetLine({ road: "מעשה חושב", house_number: "1" }),
    ).toBe("מעשה חושב 1");
  });

  it("returns road alone when no number", () => {
    expect(formatStreetLine({ road: "Herzl" })).toBe("Herzl");
  });
});

describe("formatLocality", () => {
  it("keeps neighbourhood + city only", () => {
    expect(
      formatLocality({
        suburb: "גבעות ארנונה",
        city: "ירושלים | القدس",
        postcode: "9362522",
        country: "ישראל",
        state: "מחוז ירושלים",
      }),
    ).toBe("גבעות ארנונה, ירושלים");
  });
});

describe("formatNominatimPlace", () => {
  it("formats a residential address concisely", () => {
    const result = formatNominatimPlace({
      place_id: 1,
      lat: "31.75",
      lon: "35.22",
      display_name:
        "מעשה חושב — 1, מעשה חושב, גבעות ארנונה, תלפיות, ירושלים | القدس, 9362522, ישראל",
      address: {
        house_number: "1",
        road: "מעשה חושב",
        suburb: "גבעות ארנונה",
        city: "ירושלים | القدس",
        postcode: "9362522",
        country: "ישראל",
      },
    });

    expect(result.name).toBe("מעשה חושב 1");
    expect(result.address).toBe("גבעות ארנונה, ירושלים");
    expect(result.location).toEqual({ lat: 31.75, lng: 35.22 });
  });

  it("uses preferred map label as the title", () => {
    const result = formatNominatimPlace(
      {
        place_id: 2,
        lat: 32.08,
        lon: 34.78,
        address: {
          road: "Dizengoff",
          house_number: "50",
          city: "Tel Aviv",
        },
      },
      { preferredName: "Cafe X" },
    );

    expect(result.name).toBe("Cafe X");
    expect(result.address).toContain("Dizengoff 50");
    expect(result.address).toContain("Tel Aviv");
  });

  it("keeps an explicit click location", () => {
    const result = formatNominatimPlace(
      {
        place_id: 3,
        lat: "0",
        lon: "0",
        address: { road: "A", city: "B" },
      },
      { location: { lat: 31.7, lng: 35.2 } },
    );
    expect(result.location).toEqual({ lat: 31.7, lng: 35.2 });
  });
});
