import * as v from "valibot";
import { describe, expect, it } from "vitest";

import { datavolve } from "./index.ts";

const settingsV1 = v.object({
  theme: v.picklist(["light", "dark"]),
});
const settingsV2 = v.object({
  ...settingsV1.entries,
  fontScale: v.number(),
});
const settingsV3 = v.object({
  ...settingsV2.entries,
  sidebar: v.boolean(),
});
// v4 deprecates `sidebar`: omit the key, keep the rest.
const settingsV4 = v.omit(settingsV3, ["sidebar"]);
const settingsV5 = v.object({
  ...settingsV4.entries,
  theme: v.picklist(["day", "night"]),
});
// update this when a new version is added to the chain
const settingsLatest = settingsV5;

type Settings = v.InferOutput<typeof settingsLatest>;

const toV2 = v.pipe(
  settingsV1,
  v.transform((s) => ({ ...s, fontScale: 1 })),
);
const toV3 = v.pipe(
  settingsV2,
  v.transform((s) => ({ ...s, sidebar: true })),
);
const toV4 = v.pipe(
  settingsV3,
  v.transform(({ sidebar: _sidebar, ...rest }) => rest),
);
// `as const` keeps the renamed theme as "day" | "night" (a bare ternary in an
// object literal would widen it to string).
const toV5 = v.pipe(
  settingsV4,
  v.transform((s) => ({
    ...s,
    theme: s.theme === "light" ? ("day" as const) : ("night" as const),
  })),
);

const settings = datavolve()
  .add(1, (raw) => v.parse(settingsV1, raw))
  .add(2, (prev) => v.parse(toV2, prev))
  .add(3, (prev) => v.parse(toV3, prev))
  .add(4, (prev) => v.parse(toV4, prev))
  .add(5, (prev) => v.parse(toV5, prev));

describe("Validation example (schema-per-version with valibot)", () => {
  it("evolves unversioned legacy data through the whole chain to the latest shape", () => {
    const result = settings.run({ theme: "dark" }, 0);

    expect(result).toEqual({
      success: true,
      value: { theme: "night", fontScale: 1 },
      version: 5,
    });
    if (result.success) {
      // the documented `const value: Settings = result.value` assignment
      const value: Settings = result.value;
      expect(value.theme).toBe("night");
    }
  });

  it("drops the deprecated `sidebar` field at v4 and renames the theme at v5", () => {
    const result = settings.run({ theme: "light", fontScale: 2, sidebar: false }, 3);

    expect(result).toEqual({
      success: true,
      value: { theme: "day", fontScale: 2 },
      version: 5,
    });
    if (result.success) expect(result.value).not.toHaveProperty("sidebar");
  });

  it("runs only the remaining evolutions from an intermediate version", () => {
    const result = settings.run({ theme: "dark", fontScale: 3 }, 2);

    expect(result).toEqual({
      success: true,
      value: { theme: "night", fontScale: 3 },
      version: 5,
    });
  });

  it("reports `failed` with the schema error as cause when legacy data is invalid", () => {
    const result = settings.run({ theme: "neon" }, 0); // not in the v1 picklist

    expect(result.success).toBe(false);
    if (!result.success && result.error.code === "failed") {
      expect(result.error.failedVersion).toBe(1);
      expect(result.error.cause).toBeInstanceOf(v.ValiError);
    }
  });

  it("catches corrupt intermediate data at the evolution it enters", () => {
    // fontScale is a string; settingsV3 rejects it as the v3 value enters evolution 4
    const result = settings.run({ theme: "dark", fontScale: "big", sidebar: true }, 3);

    expect(result.success).toBe(false);
    if (!result.success && result.error.code === "failed") {
      expect(result.error.failedVersion).toBe(4);
    }
  });
});
