# Mochi fork branding

This working copy of `markplayer/mochi` renames the application from Yuvomi to **Mochi**. Original MIT attribution is retained in LICENSE. Historical CHANGELOG.md/BACKLOG.md content is preserved.

The browser title, loading/authentication screens, PWA manifest, offline page, all 27 app and installer locales, notifications, email, authenticator issuer, calendar product labels, API/MCP identity, demo generators, and maintained documentation use Mochi. Help/source/update links use the fork where appropriate. Existing upstream community documentation, yuvomi.cloud, legal operator notices and screenshots remain upstream references, not new Mochi hosting or branding assets. The existing neutral icon is retained.

## Build this fork

Clone the entire repository, copy `.env.example` to `.env`, and replace both secret placeholders. Keep an existing database's encryption key exactly unchanged. Then run:

```sh
docker compose up -d --build
```

Compose builds `mochi:local` and names the service/container `mochi`; this avoids launching an unchanged upstream image. Use `docker compose exec mochi …` for administrative commands. The code is prepared locally; there is no new published image, catalog listing, public website or production deployment from this change. Catalog/release templates are preparation for future publication. The upstream installation website includes upstream distribution instructions; the local-build instructions here take precedence for this fork.

## Existing installations

Database filenames (`yuvomi.db` and the existing `oikos.db` upgrade), session cookie names, browser preference keys, module metadata, backup names/retention paths, calendar UIDs, feed tokens and Google Drive `Yuvomi/Documents` remain compatible. `window.mochi` aliases the existing frontend API; `window.yuvomi` and `window.oikos` continue working for extensions.

Migration269 is appended; every existing migration remains unchanged. It changes the stored app name only when exactly `Yuvomi`, and changes only the default local calendar named exactly `Yuvomi`. Custom names and nondefault calendars are preserved. Fresh installations receive the new default name. No existing database has been deployed or migrated by this coding task.

## Validation on DEV1

A verified Node24 archive was unpacked under `/home/mochi/.cache/mochi-node/` because the host has no system Node. Dependencies were installed with `npm ci --ignore-scripts` after the default install attempted a native rebuild without a host compiler; the bundled SQLite/bcrypt binaries and all15 runtime dependencies load successfully. Dependency versions and original integrity hashes are unchanged.

Focused checks cover migration safety/idempotence, existing database filename upgrade, PWA, custom names, calendars, auth UI, notifications, email, TOTP, preferences, changelog, MCP, all locales/installers, docs, Docker publication config, Drive, ICS, and backup compatibility. One server-start test initially exceeded its15second budget under parallel load; its isolated retry passed. A disposable loopback-only process with an in-memory database passed health, dynamic manifest, version API, page-title and offline-title checks. It was stopped after the checks. No OTSim services were changed.

Legacy names remain intentionally in compatibility identifiers, immutable migrations, upstream attribution, external URLs and historical/screenshot artifacts. Do not blanket-replace them.
