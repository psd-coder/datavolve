import { describe, expect, it } from "vitest";

import { migrata } from "./index.ts";

describe("migrata", () => {
  it("returns an empty object", () => {
    const migration = migrata();

    expect(migration).toEqual({});
  });
});
