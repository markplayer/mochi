# Mochi fork branding and upstream sync

Mochi is the `markplayer/mochi` fork of Yuvomi. Original MIT attribution is retained. This sync includes all367 upstream commits from the former2.81.0 base to2.96.0 at `115f0d21e662dbd8d0f78e2f1959c4eb77af2668`. The original local rename is preserved locally and on GitHub as `mochi/branding-baseline` (e8141967c); it is a historical checkpoint, not the deployment branch.

App-facing branding covers browser/auth/loading titles, PWA/offline, all27 app/installer locales, notifications/email, authenticator issuer, calendar product labels, API/MCP metadata, demo generators, and maintained docs. `window.mochi` aliases the established frontend API; old extension aliases still work. The neutral icon is retained. Existing screenshots, upstream community guides, yuvomi.cloud and legal operator notices remain upstream references. Related Home Assistant/iOS/YunoHost repositories retain their actual upstream URLs; this sync does not create forks or releases of those packages.

## Build

Use Node24.12+ (or26+), as declared by the updated upstream project. Clone the full repository, copy `.env.example` to `.env`, and replace the secret placeholders or follow its automatic-secret instructions. Retain an existing database's encryption key exactly. Then use `docker compose up -d --build` on a supported build host. Compose builds `mochi:local`, with service/container `mochi`. Native Docker deployment was not performed by this task; no application or OTSim service was deployed/restarted.

The current upstream frontend requires `npm run build` before a production server or individual HTTP suites. `npm run dev` starts the Vite development frontend separately. The inherited release workflows prepare fork images/catalog updates when enabled; there is no new tagged Mochi release or app-store listing from this sync.

### DEV1 build limitation

DEV1's older CPU crashes on the upstream native Rolldown1.2.18 binding with SIGILL before application code runs. Its supported WASI binding completed the production build (298modules). The task-local Node24.22.3 binary is under `/home/mochi/.cache/mochi-node/node-v24.22.3-linux-x64/bin`. No system Node was changed. The verified local procedure was:

```sh
PUPPETEER_SKIP_DOWNLOAD=true npm ci --ignore-scripts --no-audit --no-fund
npm install --prefix "$HOME/.cache/mochi-build-wasi" --ignore-scripts --no-audit --no-fund --save-exact @rolldown/binding-wasm32-wasi@1.2.18
NODE_PATH="$HOME/.cache/mochi-build-wasi/node_modules" NAPI_RS_FORCE_WASI=true UV_THREADPOOL_SIZE=2 RAYON_NUM_THREADS=2 NODE_OPTIONS=--max-old-space-size=384 npm run build
```

This adds validation tooling outside the repository; project dependency versions/integrity hashes match upstream's2.96.0 lockfile. The bundled SQLite/bcrypt binaries and all17 runtime dependencies load. A native Docker build on this CPU needs its own compatible build setup or a prebuilt image; the host-side WASI cache is not inside a Docker build context. Browser screenshots were not regenerated and no real-browser acceptance is claimed.

## Data compatibility

Keep established database filenames, the existing `oikos.db` upgrade, session cookies, browser preference keys, module metadata, backup paths/retention names, calendar UIDs/feed tokens, and the Google Drive `Yuvomi/Documents` folder compatible.

Fork-only upgrades live in `server/db/mochi-migrations.ts`. The one-time marker `mochi:migration:branding:v1` is stored independently in `sync_config`; it never consumes an upstream migration number. It changes only a saved app name exactly `Yuvomi` and a default local calendar named exactly `Yuvomi`. Custom names and nondefault calendars remain intact. Name updates and marker commit atomically; failures roll back, and completion prevents reapplication even if the user later deliberately chooses the old name.

The unshipped local fork migration269 was removed because upstream owns269. All upstream migration files and their generated baseline remain byte-identical; even the generator's historical header is retained. Do not reuse experimental test databases from the pre-sync branding checkpoint as production upstream databases. A genuine schema268 database was upgraded to284 successfully with its existing custom calendar and setting preserved.

## Validation

See `MOCHI-SYNC-VALIDATION.json` for exact scope, source refs and upstream CI links. All25 focused suites passed, including branding/PWA/locales/installers, auth UI, notifications, email, TOTP, preferences, calendars, changelog/MCP, weather/setup, Drive/ICS/backups, docs and Docker publishing configuration. Seven fork tests cover upgrade/rollback/idempotence, fresh branding and the guard. Suite registration12tests, reader-inventory27tests, runtime gate17tests and generated baseline22tests pass.

A broader local run additionally exercised database encryption/rekey/restore/swap, locks, shutdown/readiness, permissions/session security, dashboards, tasks, rewards, shopping and pantry. The complete687-step upstream registry was not finished locally: it was narrowed after confirming the upstream release's successful full Node24/26, typecheck, lint and restore CI, plus a source comparison showing161 existing runtime files differ only in branding/link metadata, apart from the intentional upgrade hook and frontend alias.

Production build, disposable loopback HTTP health/manifest/version/page/offline-title checks, strict checks of new modules, the new test's type diagnostics, and public-project type-baseline comparison passed. Lint has no new baseline findings (1336against1349). Whole-repository typechecking was stopped under DEV1 memory pressure; this is not a claim of a new full local typecheck. Upstream's release typecheck passed. Test processes were stopped after validation; existing OTSim services and production data were not modified.

## Future updates

`upstream` fetches the original project; `origin` is the Mochi fork and uses DEV1's existing SSH authentication for pushes. Start with a clean committed main, create an update branch, fetch and merge `upstream/main`, and resolve conflicts by preserving upstream logic and reapplying only the fork's branding. Do not copy entire old files over new upstream code or blindly replace legacy identifiers. Keep upstream numbered migration history unchanged.

Run `npm run check:branding` to flag newly introduced upstream labels in maintained app/installer sources. It allows the actual Drive path and explicit old-name comparisons. It is a read-only review aid, not a rewrite command. Run `npm run test:mochi-branding`, relevant regressions, build/startup checks, and upstream registry/documentation guards before publishing the tested update. The new suite is included in the main test chain and reader inventory.
