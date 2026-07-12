export type MigrationError =
  | { code: "ahead"; fromVersion: number; latestVersion: number }
  | { code: "malformed"; fromVersion: number }
  | { code: "failed"; failedVersion: number; cause: unknown };

export type MigrateResult<T> =
  | { success: true; value: T; version: number }
  | { success: false; error: MigrationError };

export type Migrata<Out> = {
  readonly latestVersion: number;
  add<NewOut>(version: number, migrate: (prev: Out) => NewOut): Migrata<NewOut>;
  run(data: unknown, fromVersion: number): MigrateResult<Out>;
};

type Migration = (prev: unknown) => unknown;

function create<Out>(migrations: readonly Migration[]): Migrata<Out> {
  const latestVersion = migrations.length;

  return {
    latestVersion,

    add(version, migrate) {
      const expected = latestVersion + 1;

      if (!Number.isInteger(version) || version !== expected) {
        throw new Error(`migrata: expected ${expected}, got ${version}`);
      }

      return create([...migrations, migrate as Migration]);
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
          value = migrations[index]!(value);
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

export function migrata(): Migrata<unknown> {
  return create<unknown>([]);
}
