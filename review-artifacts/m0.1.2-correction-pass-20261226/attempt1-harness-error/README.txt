Initial clean-install harness attempt (preserved for transparency)
Generated UTC: 2026-12-26T08:04Z

What happened:
- The first disposable-dir harness copied only package.json and package-lock.json into a fresh
  project directory, and then ran npm ci + lint + typecheck + test + build.
- npm ci succeeded for both npm 10.9.9 and npm 11.21.3 (270 packages installed).
- npm run lint failed for both because the disposable project lacked the repository source tree
  and tsconfig.json. tsc therefore printed its help text and exited 1.
- This was a harness setup omission, not a dependency/lockfile failure. It was investigated,
  the harness was corrected to populate each disposable project from `git archive HEAD`
  (tracked source files only; no .git/node_modules/dist) and then overlay the exact current
  package.json and package-lock.json.
- The corrected runs are in ../06-npm10-verification.txt and ../07-npm11-verification.txt
  and both passed all commands (npm ci, lint, typecheck, test 7/7, build).
- package-lock.json was never modified; its SHA-256 remained
  a7a9acc144e1ddf9524bb70ce27983c1c8233f67c959e960496ab50f48e4767f throughout.

These logs are preserved per the instruction to preserve and investigate failed checks.
