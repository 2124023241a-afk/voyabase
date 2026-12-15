<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project workflow (standing rule)

Every development session ends by **saving the work** so it can be optimized,
fixed, and ported to another platform later:

1. Run the quality gates before finishing:
   `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`,
   `npm run validate:data`, `npm run validate:rules`.
   For UI changes also run `npm run test:e2e`.
2. Commit each completed unit with a conventional message (`feat:` / `fix:` /
   `docs:` / `chore:`), scoped to what changed. Offer to push to the remote.
3. Keep `.env.local` and secrets out of the repository.
4. Update `README.md` / `docs/` when behavior or tooling changes, and refresh
   `docs/OPTIMIZATION.md` after an optimization pass.
5. Preserve cross-platform portability: LF line endings via `.gitattributes`,
   no absolute Windows paths in scripts or docs, Node 20+ only dependencies.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
