import { describe, expect, it } from "vitest";
import { athleteIntensityZoneCode } from "./athlete-intensity-zone-code";

describe("athleteIntensityZoneCode", () => {
	it("formats zones and optional subzones using the planning snapshot code", () => {
		expect(athleteIntensityZoneCode({ zoneNumber: 2, subzoneCode: null })).toBe(
			"Z2",
		);
		expect(athleteIntensityZoneCode({ zoneNumber: 3, subzoneCode: "b" })).toBe(
			"Z3B",
		);
	});
});
