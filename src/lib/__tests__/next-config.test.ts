import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

describe("Next.js security headers", () => {
  it("applies a CSP and browser security headers to every route", async () => {
    expect(nextConfig.headers).toBeDefined();

    const rules = await nextConfig.headers!();
    const globalRule = rules.find((rule) => rule.source === "/:path*");

    expect(globalRule).toBeDefined();
    expect(globalRule?.headers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: "Content-Security-Policy",
          value: expect.stringContaining("default-src 'self'"),
        }),
        expect.objectContaining({
          key: "X-Content-Type-Options",
          value: "nosniff",
        }),
        expect.objectContaining({
          key: "X-Frame-Options",
          value: "DENY",
        }),
      ]),
    );
  });

  it("permits the resources required by MapLibre and OpenFreeMap", async () => {
    const rules = await nextConfig.headers!();
    const globalRule = rules.find((rule) => rule.source === "/:path*");
    const csp = globalRule?.headers.find(
      (header) => header.key === "Content-Security-Policy",
    )?.value;

    expect(csp).toContain("connect-src 'self' https://tiles.openfreemap.org");
    expect(csp).toContain("font-src 'self' data: https://tiles.openfreemap.org");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).not.toContain("'unsafe-eval'");
  });
});
