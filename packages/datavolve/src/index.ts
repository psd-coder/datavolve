export type EvolveError =
  | { code: "ahead"; fromVersion: number; latestVersion: number }
  | { code: "malformed"; fromVersion: number }
  | { code: "failed"; failedVersion: number; cause: unknown };

export type EvolveResult<T> =
  | { success: true; value: T; version: number }
  | { success: false; error: EvolveError };

export type Datavolve<Out> = {
  readonly latestVersion: number;
  add<NewOut>(version: number, evolve: (prev: Out) => NewOut): Datavolve<NewOut>;
  run(data: unknown, fromVersion: number): EvolveResult<Out>;
};

type Evolve = (prev: unknown) => unknown;

function create<Out>(evolutions: readonly Evolve[]): Datavolve<Out> {
  const latestVersion = evolutions.length;

  return {
    latestVersion,

    add(version, evolve) {
      const expected = latestVersion + 1;

      if (!Number.isInteger(version) || version !== expected) {
        throw new Error(`datavolve: expected ${expected}, got ${version}`);
      }

      return create([...evolutions, evolve as Evolve]);
    },

    run(data, fromVersion) {
      if (!Number.isInteger(fromVersion) || fromVersion < 0) {
        return { success: false, error: { code: "malformed", fromVersion } };
      }

      if (fromVersion > latestVersion) {
        return {
          success: false,
          error: { code: "ahead", fromVersion, latestVersion },
        };
      }

      let value = data;

      for (let index = fromVersion; index < latestVersion; index++) {
        try {
          value = evolutions[index]!(value);
        } catch (cause) {
          return {
            success: false,
            error: { code: "failed", failedVersion: index + 1, cause },
          };
        }
      }

      return { success: true, value: value as Out, version: latestVersion };
    },
  };
}

export function datavolve(): Datavolve<unknown> {
  return create<unknown>([]);
}
