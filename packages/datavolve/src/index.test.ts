import { describe, expect, expectTypeOf, it } from "vitest";

import { datavolve } from "./index.ts";
import type { EvolveResult } from "./index.ts";

describe("datavolve", () => {
  it("applies a single evolution to version-0 data and stamps the latest version", () => {
    const m = datavolve().add(1, () => ({ theme: "dark" }));

    const fromVersion = 0;
    const current = {};
    const result = m.run(current, fromVersion);

    expect(result).toEqual({ success: true, value: { theme: "dark" }, version: 1 });
  });

  it("exposes latestVersion as the highest added version", () => {
    expect(datavolve().latestVersion).toBe(0);
    expect(datavolve().add(1, (p) => p).latestVersion).toBe(1);
    expect(
      datavolve()
        .add(1, (p) => p)
        .add(2, (p) => p)
        .add(3, (p) => p).latestVersion,
    ).toBe(3);
  });

  it("returns already-current data unchanged without running evolutions", () => {
    const m = datavolve().add(1, () => {
      throw new Error("must not run");
    });

    const fromVersion = 1;
    const current = { theme: "dark" };
    const result = m.run(current, fromVersion);

    expect(result).toEqual({ success: true, value: current, version: fromVersion });
    if (result.success) expect(result.value).toBe(current);
  });

  it("runs the whole chain in order for unversioned (0) data", () => {
    const m = datavolve()
      .add(1, () => ({ theme: "dark" }))
      .add(2, (v1) => ({ ...v1, fontScale: 1 }))
      .add(3, (v2) => ({ ...v2, theme: v2.theme === "dark" ? "night" : "day" }));

    const fromVersion = 0;
    const current = "legacy";
    const result = m.run(current, fromVersion);

    expect(result).toEqual({
      success: true,
      value: { theme: "night", fontScale: 1 },
      version: 3,
    });
  });

  it("runs only evolutions after fromVersion for partially-evolved data", () => {
    const calls: number[] = [];
    const m = datavolve()
      .add(1, (p) => {
        calls.push(1);
        return p;
      })
      .add(2, (p) => {
        calls.push(2);
        return p;
      })
      .add(3, (p) => {
        calls.push(3);
        return p;
      });

    const fromVersion = 2;
    const current = { kept: true };
    const result = m.run(current, fromVersion);

    expect(calls).toEqual([3]);
    expect(result).toEqual({ success: true, value: current, version: 3 });
  });

  it("fails with 'ahead' when stored data is newer than the latest evolution", () => {
    const m = datavolve()
      .add(1, (p) => p)
      .add(2, (p) => p);

    const fromVersion = 5;
    const current = {};
    const result = m.run(current, fromVersion);

    expect(result).toEqual({
      success: false,
      error: { code: "ahead", fromVersion, latestVersion: 2 },
    });
  });

  it("fails with 'malformed' for a negative fromVersion", () => {
    const m = datavolve().add(1, (p) => p);

    const fromVersion = -1;
    const current = {};
    const result = m.run(current, fromVersion);

    expect(result).toEqual({
      success: false,
      error: { code: "malformed", fromVersion },
    });
  });

  it("fails with 'malformed' for a non-integer fromVersion, even when in range", () => {
    const m = datavolve()
      .add(1, (p) => p)
      .add(2, (p) => p)
      .add(3, (p) => p);

    const fromVersion = 1.5;
    const current = {};
    const result = m.run(current, fromVersion);

    expect(result).toEqual({
      success: false,
      error: { code: "malformed", fromVersion },
    });
  });

  it("catches a throwing evolution and reports 'failed' with the version and cause", () => {
    const boom = new Error("bad data");
    const m = datavolve()
      .add(1, (p) => p)
      .add(2, () => {
        throw boom;
      })
      .add(3, (p) => p);

    const fromVersion = 0;
    const current = {};
    const result = m.run(current, fromVersion);

    expect(result).toEqual({
      success: false,
      error: { code: "failed", failedVersion: 2, cause: boom },
    });
  });

  it("throws when the first evolution is not version 1", () => {
    expect(() => datavolve().add(2, (p) => p)).toThrow(/expected .*1.*got .*2/i);
  });

  it("throws when a version is not sequential", () => {
    const base = datavolve().add(1, (p) => p);

    expect(() => base.add(3, (p) => p)).toThrow(/expected .*2.*got .*3/i);
  });

  it("throws when a version is repeated", () => {
    const base = datavolve().add(1, (p) => p);

    expect(() => base.add(1, (p) => p)).toThrow(/expected .*2.*got .*1/i);
  });

  it.each([0, -1, 1.5])("throws when a version is not a positive integer (%s)", (bad) => {
    expect(() => datavolve().add(bad, (p) => p)).toThrow(Error);
  });

  it("is immutable: a shared partial chain branches independently", () => {
    const base = datavolve().add(1, () => ({ n: 1 }));

    const branchA = base.add(2, (v1) => ({ ...v1, a: true }));
    const branchB = base.add(2, (v1) => ({ ...v1, b: true }));

    expect(base.latestVersion).toBe(1);
    expect(branchA.latestVersion).toBe(2);
    expect(branchB.latestVersion).toBe(2);

    const fromVersion = 0;
    const current = "x";
    expect(base.run(current, fromVersion)).toEqual({ success: true, value: { n: 1 }, version: 1 });
    expect(branchA.run(current, fromVersion)).toEqual({
      success: true,
      value: { n: 1, a: true },
      version: 2,
    });
    expect(branchB.run(current, fromVersion)).toEqual({
      success: true,
      value: { n: 1, b: true },
      version: 2,
    });
  });

  describe("type inference", () => {
    type SettingsV3 = { theme: string; fontScale: number; evolvedAt: number };

    it("types the first input as unknown, threads outputs, and types run as the latest shape", () => {
      const m = datavolve()
        .add(1, (raw) => {
          expectTypeOf(raw).toBeUnknown();
          return { theme: "dark" };
        })
        .add(2, (v1) => {
          expectTypeOf(v1).toEqualTypeOf<{ theme: string }>();
          return { ...v1, fontScale: 1 };
        })
        .add(3, (v2) => {
          expectTypeOf(v2).toEqualTypeOf<{ theme: string; fontScale: number }>();
          return { ...v2, evolvedAt: 0 };
        });

      const fromVersion = 0;
      const current = "legacy";
      const result = m.run(current, fromVersion);

      expectTypeOf(result).toEqualTypeOf<EvolveResult<SettingsV3>>();
      if (result.success) {
        const value = result.value satisfies SettingsV3;
        expect(value).toEqual({ theme: "dark", fontScale: 1, evolvedAt: 0 });
      }
    });

    it("carries exactly the relevant fields on each error variant when narrowing on code", () => {
      const m = datavolve().add(1, (p) => p);

      const fromVersion = 99;
      const current = {};
      const result = m.run(current, fromVersion);

      if (!result.success) {
        const err = result.error;
        if (err.code === "ahead") {
          expectTypeOf(err).toEqualTypeOf<{
            code: "ahead";
            fromVersion: number;
            latestVersion: number;
          }>();
        } else if (err.code === "malformed") {
          expectTypeOf(err).toEqualTypeOf<{ code: "malformed"; fromVersion: number }>();
        } else {
          expectTypeOf(err).toEqualTypeOf<{
            code: "failed";
            failedVersion: number;
            cause: unknown;
          }>();
        }
      }
    });
  });
});
