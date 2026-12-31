# M0.1 / F-01 Clean Candidate Report

**Repository:** `gm-prog/AI-Powered-Smart-Contract-Audit-Framework`
**Worktree:** `<local worktree path omitted>`
**Branch:** `fix/m0.1.2-f01-clean-20261231`
**Base / HEAD:** `9bef97d194c51a18c0af736763ad804ceb984584` (no commit created)
**Date:** 2026-12-31
**Status:** Local candidate verified; not committed, pushed, published, or deployed.

## State and prerequisites

- Created a new worktree from the exact base commit; target branch and directory were absent beforehand.
- Existing worktrees were left untouched; no files or dependencies were copied from them.
- Fetched evidence branch `review/m0.1.2-correction-pass-evidence-20261226` at `e08e3d6e41900972f5e8c8f505549cb907d30a90`.
- Verified `review-artifacts/m0.1.2-correction-pass-20261226/final-cumulative-diff.patch` SHA-256: `85bfcc5f331cfcc51634d5dbea103f5bd2dbef579cb273d63ef35c1c69d59a05`.
- `git apply --check` passed; applied the patch. `package-lock.json` SHA-256 before and after all work: `a7a9acc144e1ddf9524bb70ce27983c1c8233f67c959e960496ab50f48e4767f` (expected match; not regenerated).

## Local environment

- WSL Ubuntu; Node `/usr/bin/node` `v22.22.1`; npm `/usr/bin/npm` `9.2.0`; Git `2.53.0`.
- Node 24.x and 26.x are not available locally; no claims are made for them.

## Changed-file inventory

- `.github/workflows/ci.yml` — added `permissions: contents: read`; moved production build before tests; retained independent production smoke job, full-SHA action pins, `APP_ENV=production` and `NODE_ENV=production` build/runtime env, health checks, and non-printing `/api/config` production assertion.
- `package-lock.json` — verified M0.1.2 99-record optional-platform repair only (hash above).
- `package.json` — test discovery changed to `tsx --test`.
- `server/config.ts` — added `resolveFrontendServingMode` policy: `development`/`test` -> Vite, `staging`/`production` -> static.
- `server.ts` — frontend serving now uses resolved `serverConfig.env` through `resolveFrontendServingMode`, not raw `process.env.NODE_ENV`.
- `tests/server.test.ts` — added environment precedence and serving-policy tests; environment snapshots restored after each test, including deleting originally unset variables.
- `tests/f01-production-serving.test.ts` — new built-server regression test with bounded startup/request timeouts and guaranteed terminate-and-wait cleanup.
- `README.md` — documented that production deployments must set both `APP_ENV=production` and `NODE_ENV=production`, preserving `APP_ENV` precedence.

Evidence files in this directory are untracked local artifacts, separate from candidate source modifications.

## Verification executed

```bash
npm ci
npm run lint
npm run typecheck
APP_ENV=production NODE_ENV=production npm run build
NODE_ENV=test LOG_LEVEL=warn npm test
sha256sum package-lock.json
```

Results:

- Fresh `npm ci` from the clean worktree: success (`270` packages added; no copied `node_modules`). npm reported 9 pre-existing dependency vulnerabilities; `npm audit fix` was not run.
- `lint` and `typecheck`: passed.
- Production build: passed; emitted `dist/index.html` and `dist/server.js`.
- Complete test suite via `tsx --test`: **11 tests, 11 pass, 0 fail, 0 skipped, 0 cancelled** (3 suites), confirming both existing `tests/server.test.ts` and new `tests/f01-production-serving.test.ts` were discovered and executed.
- F-01 built-server regression artifact: `ok 1 - production APP_ENV serves SPA HTML when NODE_ENV is unset`. It launched the actual `dist/server.js` with `APP_ENV=production` and `NODE_ENV` absent; asserted HTTP 200 `/api/config` with `env === "production"`; asserted HTTP 200 `text/html` SPA HTML for `/src/main.tsx` (doctype/html/root element, not JavaScript); terminated and waited for the child process; no server process remained.
- `git diff --check`: clean. Lockfile hash rechecked after all commands and unchanged.
- Workflow YAML parse and static assertions passed (permissions, no `needs` on smoke, build-before-test ordering, full-SHA action pins).

## Remaining gaps and limitations

- Node 24.x and 26.x matrix legs were not run locally (unavailable). GitHub Actions must verify them after publication is separately authorized.
- GitHub Actions has not run for this candidate; workflow success is not claimed.
- `actionlint` is unavailable locally; YAML parse/static checks were used instead.
- Pre-existing npm audit findings (9 vulnerabilities) remain out of scope; no dependency upgrades or `npm audit fix`.
- No commit, push, PR update, evidence publication, merge, or deployment was performed.
