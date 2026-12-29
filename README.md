# ApartmentConnect

ApartmentConnect connects residents, management and security staff through a shared sign-in. The server uses the account role to control access to records and operations.

## Dashboards

- Residents report repairs, track parcels, book facilities and home services, view bills, vote, and join community activities.
- Management approves registrations, assigns issues, verifies payment references, manages payroll, and publishes monthly financial reports.
- Security staff record attendance, check parcel pickup codes, and report incidents.

The demo uses an isolated sample community. Choose **Login → Explore a demo** to switch roles. Real registration requires management approval.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root on first setup.

```sh
npm ci
npm run setup:local
npm run build
npm run db:local
npm test
npm run dev
```

Open the local URL printed by the development server. The first setup command generates a private encryption key and activation code in the ignored file `.dev.vars`. Keep that file between runs. Losing the key makes encrypted local records unreadable. The database command applies the initial schema once to a fresh local database. For subsequent runs, use `npm run dev`.

To activate a local manager, select **Login → First manager setup** and enter the value of `FIRST_MANAGER` from the local file. Save the recovery code privately. Enable two-factor authentication in your profile before configuring payment details.

## Source map

| Path | Purpose |
| --- | --- |
| worker/shell.html, public/app.js, public/style.css | Public homepage, login, dashboards and workflows |
| worker/index.ts, worker/api.mjs | Worker routing, authentication, permissions and module operations |
| db/schema.ts, drizzle/ | Database schema and migrations for D1 |
| public/ | Apartment images, icons, fonts and asset licenses |
| test.mjs | Isolated API checks using in-memory SQLite and simulated object storage |

The project builds with Vinext and Vite. Cloudflare bindings are named DB for D1 and BUCKET for R2. The repository contains no production data, active hosting identifier or deployment workflow.

## Operational scope

UPI links open a payment app. Management checks references against bank records before issuing receipts. Reminders and overdue complaint checks run when the app refreshes. Sensor ingestion requires a separately configured device. Review privacy, retention, backups and access controls before use with real residents.
