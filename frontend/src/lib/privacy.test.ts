import { describe, expect, it } from "vitest";
import {
  approximateCoordinates,
  formatApproxCoordinateLabel,
  PUBLIC_PRIVACY_RADIUS_METERS,
} from "@/lib/privacy";

describe("location privacy utilities", () => {
  it("rounds high-precision coordinates to 2 decimal places (~1.1km grid)", () => {
    const result = approximateCoordinates(40.758896, -73.98513);
    expect(result).toEqual({ lat: 40.76, lng: -73.99 });
  });

  it("clamps out-of-range coordinates safely", () => {
    expect(approximateCoordinates(120.555, -240.123)).toEqual({ lat: 90, lng: -180 });
  });

  it("rejects NaN or infinite coordinates", () => {
    expect(approximateCoordinates(Number.NaN, -73.98)).toBeNull();
    expect(approximateCoordinates(40.75, Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("formats approximate area labels transparently", () => {
    expect(PUBLIC_PRIVACY_RADIUS_METERS).toBeGreaterThanOrEqual(500);
    expect(formatApproxCoordinateLabel(40.75889, -73.98512)).toContain("approx. 700m zone");
  });
});
