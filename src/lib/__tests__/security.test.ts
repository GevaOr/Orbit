import { describe, expect, it } from "vitest";
import { sanitizeSearchQuery, sanitizePreferredName } from "@/lib/validation";
import { parseBBox } from "@/lib/validation";

describe("Security validations", () => {
  describe("sanitizeSearchQuery", () => {
    it("strips control characters from search queries", () => {
      const dirty = "test\u0000\u0001\u001Fquery\u007F";
      const clean = sanitizeSearchQuery(dirty);
      expect(clean).toBe("testquery");
    });

    it("rejects empty or too short queries", () => {
      expect(sanitizeSearchQuery("")).toBeNull();
      expect(sanitizeSearchQuery("a")).toBeNull();
      expect(sanitizeSearchQuery("  ")).toBeNull();
    });

    it("truncates overly long queries", () => {
      const longQuery = "a".repeat(250);
      const result = sanitizeSearchQuery(longQuery);
      expect(result?.length).toBeLessThanOrEqual(200);
    });
  });

  describe("sanitizePreferredName", () => {
    it("strips control characters from names", () => {
      const dirty = "My\u0000Place\u001FName\u007F";
      const clean = sanitizePreferredName(dirty);
      expect(clean).toBe("MyPlaceName");
    });

    it("truncates overly long names", () => {
      const longName = "a".repeat(150);
      const result = sanitizePreferredName(longName);
      expect(result?.length).toBeLessThanOrEqual(120);
    });
  });

  describe("parseBBox", () => {
    it("rejects invalid coordinate ranges", () => {
      expect(parseBBox({
        south: 100, // invalid lat
        west: 34.8,
        north: 32.2,
        east: 35.2,
      })).toBeNull();

      expect(parseBBox({
        south: 32.1,
        west: -200, // invalid lng
        north: 32.2,
        east: 35.2,
      })).toBeNull();
    });

    it("rejects inverted bounding boxes", () => {
      expect(parseBBox({
        south: 32.2, // north > south
        west: 35.2,
        north: 32.1,
        east: 34.8,
      })).toBeNull();

      expect(parseBBox({
        south: 32.1,
        west: 35.2, // east < west
        north: 32.2,
        east: 34.8,
      })).toBeNull();
    });

    it("accepts valid bounding boxes", () => {
      const result = parseBBox({
        south: 32.1,
        west: 34.8,
        north: 32.2,
        east: 35.1, // Keep within MAX_BBOX_SPAN_DEG
      });
      expect(result).not.toBeNull();
      expect(result?.south).toBe(32.1);
    });
  });
});