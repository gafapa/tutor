# Development and repository hygiene

Use Node.js 24, the committed npm lockfile and setup commands in the [project README](../README.md). Identifiers, comments and documentation use English; Spanish interface labels and educational fixtures are intentional.

## Directory responsibilities

| Directory | Purpose | Repository policy |
|---|---|---|
| `src`, `electron`, `shared` | Interface, desktop services and contracts | Track source. |
| `assets`, `scripts`, `tests` | Assets, tooling and tests | Track reviewed source and synthetic fixtures only. |
| `docs`, `.github` | Documentation and CI | Track; distinguish current behavior from historical receipts. |
| `build`, `dist` | Generated backend/renderer | Ignore; regenerate with `npm run build`. |
| `release` | Unpacked app and verified distributions | Ignore; preserve qualified archives/checksums and local download paths. Binary releases use a separate tag workflow. |
| `.tools` | Caches, local Moodle, test profiles and package staging | Ignore; profiles/configuration can contain credentials. |
| `test-results`, `tmp` | Receipts, logs, screenshots and PDF previews | Ignore; preserve evidence used by qualification documents. |
| `node_modules` | Installed dependencies | Ignore; reproduce with `npm ci`. |
| Portable `Data` | Learner workspace beside the executable | Never track, merge or remove as build cleanup. |

## Safe cleanup

Remove only identified generated scratch. Resolve the absolute target, verify it stays inside the intended workspace directory, reject links/reparse points and check for learner data and active processes before recursively deleting. Use PowerShell filesystem commands end to end on Windows.

New intermediate package copies use the OS temporary directory under `tutor-portable-package/<uuid>`; older ones used `.tools/portable-package/<uuid>`. Extracted ZIP qualification copies similarly use `tutor-portable-test/<uuid>`. After a completed package has a verified checksum and no process uses the staging directory, its profile-free copy can be removed. Failed staging can be useful for diagnosis; inspect first. Do not blanket-delete learner data, backups, keys, credentials, local Moodle, model/runtime caches, verified distributions or qualification receipts.

The 2026-10-29 cleanup removed five profile-free package staging copies (4,205,215,611 logical bytes, approximately 3.92 GiB). Qualified distributions, previous download links, caches and test evidence were retained. The portable running outside the repository was left untouched.

The 2026-10-30 work encountered a full project drive. Only inactive `resources` directories from extracted synthetic portable-test copies were removed (3,133,559,056 logical bytes). Their `Data`, receipts, original verified ZIPs and existing download paths were preserved. New package/test staging moved to OS temporary storage.

## Before committing

Review Git status, the staged diff and file sizes. Keep passwords, tokens, cookies, private keys, learner exports, models and generated binaries out of Git. Test credentials must be visibly synthetic. Authorized live credentials must not be written to tracked configuration or command arguments.

Run `npm test`, `npm run build`, `npm audit --audit-level=moderate` and `git diff --check` as appropriate. Package changes require relevant packaged checks; full qualification uses the README commands. Do not run local real-Moodle fixture tests concurrently. Local qualification does not establish hosted CI success.

## Source and binary publication

Pushes to `main` trigger checks without publishing a binary release. Stable version tags trigger fresh qualification and the separate publishing job. Source publication does not change a previously built ZIP's provenance: retain its original hash, source base/dirty state and qualification limits. See [CI](ci.md).


## 0.24 packaging dependency advisory

The 0.24 audit found no production dependency vulnerabilities with `npm audit --omit=dev --audit-level=moderate`. In December 2026 the development tree also reported critical advisories for vite and cross-spawn and new moderate/high advisories for semver and tar; `npm audit fix` without `--force` applied the compatible patch updates (vite 7.3.8, cross-spawn 7.1.2, semver 7.8.6, tar 7.5.24), and the packaged portable workflow passed again. electron-builder stays pinned to the qualified 26.15.3.

The remaining advisories are inside electron-builder's own tree: [minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249), [glob](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g), a nested semver and tar (high, fixed only in tar 8, which electron-builder does not accept). electron-builder 26.18.1 does not clear them, and the automatic forced remedy proposes an incompatible downgrade, so it was not applied. None of these packages reach the application ASAR; they run only while packaging pinned, checksum-verified inputs.

Later in December 2026 six high advisories were published for domutils (deeply nested documents causing quadratic time or stack overflow), reached through the shipped htmlparser2 10. htmlparser2 was upgraded to 12, which depends on the fixed domutils 4.0.3+. It is ESM-only; the CommonJS main process loads it through Electron's `require()` of ES modules, and the packaged materials, Moodle multi-course, interface and portable workflows passed with it.

CI therefore audits in two gates: `npm audit --omit=dev --audit-level=moderate` for shipped dependencies and `npm audit --audit-level=critical` for the whole tree. Recheck upstream packaging updates before publication and restore the full moderate gate once electron-builder clears them. Hosted CI success is not inferred from local checks.
