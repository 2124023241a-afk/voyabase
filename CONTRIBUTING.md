# Contributing to Voyabase

Thanks for helping improve Voyabase.

## Development setup

Requirements: Node.js 20+ and npm.

```bash
npm ci
npm run dev
```

The app runs fully offline without services. To enable accounts, cloud sync,
payments, or email, copy `.env.example` to `.env.local` and fill in the values.
Never commit `.env.local`.

## Before you commit

Run the full quality gate:

```bash
npm run lint
npm run typecheck
npm test
npm run validate:data
npm run validate:rules
npm run build
```

For UI changes, also run the Playwright suite:

```bash
npm run test:e2e
```

## Guidelines

- Keep changes scoped to the module or page they affect.
- Prefer the existing local patterns: `DataStore`, i18n dictionaries, and
  Tailwind v4 utilities.
- Add or update tests when behavior changes. Unit tests cover domain logic;
  E2E covers flows and layout stability.
- Keep secrets out of source and logs.
- Use conventional commit messages, e.g. `fix:`, `feat:`, `docs:`, `chore:`.

## Review

Pull requests are checked by the CI workflow in `.github/workflows/ci.yml`,
which runs lint, typecheck, unit tests, data validation, build, and an
`npm audit` security gate.
