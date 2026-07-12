# migrata

Monorepo for `migrata` and related packages.

## Packages

| Package | Description |
| --- | --- |
| [`migrata`](./packages/migrata) | Tiny, type-safe migrations for versioned data. Storage-agnostic, dependency-free, synchronous. |

## Development

pnpm workspace. Common tasks run across all packages:

```bash
pnpm test        # run tests
pnpm typecheck   # type-check
pnpm lint        # lint
pnpm format      # format
```

Work on a single package with a filter, e.g. `pnpm --filter migrata test`.

## License

MIT
