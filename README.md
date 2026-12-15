<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/logo/prumo-assinatura-branca.svg">
  <img src="design/logo/prumo-assinatura.svg" alt="Prumo" height="44">
</picture>

# Prumo

Inventory and cash-flow app for small shops, running in the browser and as an Android/iOS app from the same Angular codebase.

![Dashboard](docs/screenshots/01-dashboard.png)

## Features

- Track payables and receivables by month, including installments (2 to 48x) and fixed monthly bills, and mark them as paid.
- Keep stock per product with minimum levels, barcode lookup and photos; quantities only change through stock movements.
- See the month at a glance: balance, cash flow for the last 6 months, overdue bills and low-stock products.
- Export finance and stock reports to CSV or PDF.
- Scan barcodes with the camera and get local reminders before due dates (mobile app).
- Manage users with two roles, admin and operator, enforced on the backend.

## Tech stack

- **Backend:** Java 21, Spring Boot 3.3, Spring Security (JWT in an HttpOnly cookie), Spring Data JPA, Flyway, PostgreSQL, OpenPDF
- **Frontend:** Angular 18, Ionic 8, TypeScript 5.5, charts in plain SVG
- **Mobile:** Capacitor 6 (camera, ML Kit barcode scanning, local notifications, share, offline cache)

## Screenshots

| | |
|---|---|
| ![](docs/screenshots/02-finance.png) | ![](docs/screenshots/03-inventory.png) |
| Finance: monthly entries with status | Inventory: stock against minimum |
| ![](docs/screenshots/04-product-detail.png) | ![](docs/screenshots/05-reports.png) |
| Product detail with movement history | Reports and export |
| ![](docs/screenshots/06-stock-movements.png) | ![](docs/screenshots/07-dashboard-dark.png) |
| Stock movements | Dark theme |

| | | |
|---|---|---|
| ![](docs/screenshots/m01-dashboard.png) | ![](docs/screenshots/m02-finance.png) | ![](docs/screenshots/m03-inventory.png) |
| Mobile dashboard | Mobile finance | Mobile inventory |

## Running locally

Needs Java 21, Node 18+ and Docker (for the demo database).

```bash
bash docs/demo-seed/load-demo.sh   # Postgres in Docker, demo user and demo data, backend on :8080
cd frontend && npm install && npm start   # http://localhost:4200
```

To use your own Postgres instead, copy `backend/.env.example` to `backend/.env` and run `./mvnw spring-boot:run` in `backend/`.

Demo data: `docs/demo-seed/` · Demo login: `alex.morgan@demo.dev` / password in `docs/demo-seed/demo-user.env`

Android build steps, permissions and icons are in [docs/README.old.md](docs/README.old.md).

## Notes

Built to practice a single Angular + Ionic codebase that ships as both a web app and a native app. The interface is in Portuguese.
