# M0.1 / F-01 Clean Candidate Report

**Repository:** `gm-prog/AI-Powered-Smart-Contract-Audit-Framework`
**Worktree:** `<local worktree path omitted>`
**Branch:** `fix/m0.1.2-f01-clean-20261231`
**Base / HEAD:** `9bef97d194c51a18c0af736763ad804ceb984584` (no commit created)
**Date:** 2026-12-31
**Status:** Local candidate verified; not committed, pushed, published, or deployed.
**Provenance:** Pre-publication snapshot. The historical status above is preserved; see "Publication status update" at the end for commit `7d9a960`, PR #2, and GitHub Actions run `52978608192`.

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

## Publication status update

> This report is preserved as a pre-publication snapshot: the statements above describing an uncommitted local candidate were accurate when recorded before publication. The update below records only subsequent publication and CI status.

- **Published commit:** `7d9a960f0510a33d88dc0ff53f26ce217ae9769e` (`fix(m0.1): stabilize production serving and CI`) on branch `fix/m0.1.2-f01-clean-20261231`.
- **Pull request:** PR #2 in `gm-prog/AI-Powered-Smart-Contract-Audit-Framework`.
- **GitHub Actions:** Run `52978608192` passed all four jobs (`validate` on Node.js 22.x, 24.x, and 26.x, plus `production-runtime-smoke`).

## Pre-publication correction pass — 2026-12-31 (locally verified; awaiting publication)

This section records the final pre-publication hardening correction pass against base candidate `7d9a960f0510a33d88dc0ff53f26ce217ae9769e` on branch `fix/m0.1.2-f01-clean-20261231`. All earlier historical entries above are preserved unchanged.

### Scope

- Whole-application readiness now validates the built SPA entrypoint (`dist/index.html`) and every local JavaScript/CSS asset referenced by that generated HTML in static-serving environments (`staging` and `production`).
- Liveness (`/api/health/live`) remains independent of frontend build artifacts.
- Regression coverage uses isolated temporary working directories copied from `dist/`, removing HTML, JavaScript, or CSS artifacts in turn, and restoring assets to confirm readiness recovers.
- Built-server tests use bounded startup/request timeouts and guaranteed terminate-and-wait cleanup, with temporary directories removed in `finally` blocks.

### Final verification results

- `npm run lint` and `npm run typecheck`: passed.
- Clean rebuild and tests: removed `dist/`, ran `NODE_ENV=test LOG_LEVEL=warn npm test`; `pretest` rebuilt production artifacts and the suite passed **15 tests, 15 pass, 0 fail, 0 cancelled, 0 skipped** across 3 suites.
- CI-equivalent invocation: `NODE_ENV=test LOG_LEVEL=warn npm run test --ignore-scripts` passed the same **15 tests**.
- Production build: `APP_ENV=production NODE_ENV=production npm run build` succeeded, emitting `dist/index.html`, local JS/CSS assets, and `dist/server.js`.
- Actual built-server production smoke: liveness returned HTTP 200 `alive`; `/api/health` returned HTTP 200; whole-application readiness returned HTTP 200 `ready`; `/api/config` reported `env: "production"`; SPA fallback returned HTML for `/src/main.tsx`; referenced local JavaScript and CSS assets returned HTTP 200 with expected content types.
- Missing-artifact verification in isolated directories: missing `dist/index.html`, missing referenced JavaScript, and missing referenced CSS each returned HTTP 503 `not-ready` with `checks.frontend: "missing-artifacts"`, while `/api/health/live` remained HTTP 200 `alive`.
- Reversible mutation checks: disabling readiness checks caused the frontend-readiness tests to fail (HTTP 503 expected, HTTP 200 observed); breaking asset extraction caused the missing-asset tests to fail (HTTP 503 expected, HTTP 200 observed). `server.ts` was restored after each mutation and its SHA-256 matched the original value.
- Cleanup verification: no built-server child processes or temporary `f01-*` test working directories remained after the runs.
- `git diff --check`: clean. `package-lock.json` remained unchanged with SHA-256 `a7a9acc144e1ddf9524bb70ce27983c1c8233f67c959e960496ab50f48e4767f`.

### Known limitations

- Generated HTML parsing for readiness asset extraction is regex-based rather than a full HTML parser.
- Symlink containment is not enforced for referenced frontend assets; containment is checked lexically against `dist/`.
- Pre-existing npm audit findings remain out of scope (no dependency upgrades or `npm audit fix`).

This correction pass is locally verified and awaiting publication.

## Publication verification update — 2026-12-31

> The "awaiting publication" statement above is preserved as the historical pre-publication status of the correction pass. The correction pass was subsequently published and verified.

- **Published commit:** `1a68ab4f8cbbc86b64248f74191f14805060e95c` (`fix(m0.1): harden frontend readiness`) on branch `fix/m0.1.2-f01-clean-20261231`.
- **Pull request:** PR #2 — https://github.com/gm-prog/AI-Powered-Smart-Contract-Audit-Framework/pull/2
- **GitHub Actions:** Run `52985072078` (#5) — https://github.com/gm-prog/AI-Powered-Smart-Contract-Audit-Framework/actions/runs/52985072078 — passed all four jobs: Node.js 22.x, Node.js 24.x, Node.js 26.x, and production runtime smoke.

**Current status:** The correction pass is published and CI-verified; it is no longer awaiting publication.

## Follow-up review correction pass — 2026-12-31 (locally verified; fresh publication required)

This follow-up correction pass addresses the latest review findings against published commit `1a68ab4f8cbbc86b64248f74191f14805060e95c`. All earlier historical sections above are preserved unchanged.

### Chronology

- The prior implementation at `1a68ab4f8cbbc86b64248f74191f14805060e95c` was published and verified by GitHub Actions run #5 (`52985072078`), which passed all four jobs.
- After that publication and CI verification, the follow-up corrections below were implemented and locally verified.
- These follow-up corrections are not covered by run #5 and require a fresh publication commit and a new GitHub Actions run.

### Corrections

- **HTML comment handling:** HTML comments are stripped before document validation and frontend asset extraction, so commented-out references to nonexistent JavaScript or CSS assets do not cause readiness failures.
- **Minimum SPA document validation:** Static-serving readiness now requires a minimally valid generated SPA document (`<!doctype html>`, `<html>`, `<head>...</head>`, `<body>...</body>`, and a closing `</html>`). Empty and truncated/incomplete markup return HTTP 503 `not-ready`.
- **Required local JavaScript entrypoint:** Static-serving readiness now requires at least one valid local JavaScript entrypoint reference; external URL handling and lexical `dist/` path-containment checks are preserved.
- **Regression coverage:** Five isolated built-server tests were added for: valid generated Vite document with actual assets (HTTP 200); commented-out nonexistent asset references (HTTP 200); empty `index.html` (HTTP 503); missing local JavaScript entrypoint (HTTP 503); and truncated markup (HTTP 503). Existing missing-JS, missing-CSS, restoration, and liveness checks remain intact.

### Final verification results

- `npm run lint` and `npm run typecheck`: passed.
- Clean rebuild and tests: removed `dist/`, ran `NODE_ENV=test LOG_LEVEL=warn npm test`; `pretest` rebuilt production artifacts and the suite passed **20 tests, 20 pass, 0 fail, 0 cancelled, 0 skipped** across 3 suites.
- CI-equivalent invocation: `NODE_ENV=test LOG_LEVEL=warn npm run test --ignore-scripts` passed the same **20 tests**.
- Production build: `APP_ENV=production NODE_ENV=production npm run build` succeeded; built-server smoke checks passed for liveness, API health, whole-application readiness, production configuration, SPA fallback, and referenced local JavaScript/CSS asset serving.
- Readiness regression confirmation covered commented-out references, empty HTML, missing local JavaScript entrypoint, truncated markup, missing JS/CSS assets, and asset restoration.

### Mutation-check outcomes

- Disabling HTML comment stripping: **19 pass, 1 fail** (commented-out nonexistent asset test failed as expected).
- Bypassing false-ready document and local-entrypoint guards: **17 pass, 3 fail** (empty HTML, missing entrypoint, and truncated markup tests failed as expected).
- Disabling readiness failure reporting: **13 pass, 7 fail** (readiness-failure and liveness-preservation tests failed as expected).
- Breaking serving-mode policy: **19 pass, 1 fail** (environment configuration serving-mode test failed as expected).
- Source files were restored after each mutation and SHA-256 values matched the originals.

### Cleanup and integrity

- No leftover built-server/test child processes or isolated temporary test directories remained.
- `git diff --check`: clean.
- `package-lock.json` remained unchanged with SHA-256 `a7a9acc144e1ddf9524bb70ce27983c1c8233f67c959e960496ab50f48e4767f`.
- `SHA256SUMS` was regenerated for the same nine evidence/source entries and relative paths; `sha256sum -c SHA256SUMS` passed all nine entries.

### Known limitations

- Generated HTML parsing remains regex-based rather than a full HTML parser.
- Asset containment is lexical against `dist/` rather than symlink-aware.
- Pre-existing npm audit findings remain out of scope.

This follow-up correction pass is locally verified and requires a fresh publication and GitHub Actions run.
