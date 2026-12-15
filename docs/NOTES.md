# Notes for the README and screenshots

## Assumptions (fields left empty in the prompt)

- Project type: angular-native (web + Android/iOS from one codebase, no desktop build).
- Pitch: "Inventory and cash-flow app for small shops".
- README language: English (default). The app UI stays in Portuguese.

## How the screenshots were taken

- Against the already-running local environment (backend :8080, frontend :4200), which held the
  `DEMO_DATA` load. A demo admin user, Alex Morgan (`alex.morgan@demo.dev`), was created through the
  Users screen; nothing else was changed in that database.
- Activity rows created before that user existed are stored under the first user's name. The capture
  script relabels that name to "Alex Morgan" in the API responses, only in the headless browser.
- Script: `docs/screenshots/capture.mjs` (Playwright with the local Google Chrome, 1440x900 @2x and Pixel 7).

## Personal data and secrets found (paths only)

- `docs/screenshots/*.jpg` (old, removed): first user's name in the greeting and sidebar.
- `design/mockups/web-inicio.html`, `design/mockups/web-estoque.html`, `design/mockups/mobile.html`
  and possibly `design/mockups/screenshots/*.png`: owner's full name in the mockups.
- `backend/src/test/java/com/empresa/sistema/service/AuthServiceTest.java`: owner's first name as test data.
- `frontend/capacitor.config.ts`, `design/prompt-claude-code.md`: owner's name in the appId.
- `backend/src/main/resources/application.yml`: default DB password and a default JWT secret used
  when the env vars are missing. Fine for dev, must be overridden anywhere else.
- `backend/.env.example`: placeholders only.

## Demo seed

- `docs/demo-seed/load-demo.sh`: separate Postgres container (`prumo-demo-db`, port 55432), registers
  the demo user, then restarts with `DEMO_DATA=true`. Tested on 2026-12-15 (19 products, 75 entries).
- `docs/demo-seed/prumo-demo.sql`: `pg_dump` of that demo DB, without the `usuario` table data.
- `docs/demo-seed/demo-user.env`: demo login and password (test only, local).
