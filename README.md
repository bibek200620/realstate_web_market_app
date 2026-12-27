# EstateHub

An educational real-estate marketplace based on the supplied **EstateHub — A Smart Property Search and Listing Platform** case study. Built with React 19, TypeScript, React Router, Express 5, Zod, and SQLite (`better-sqlite3`).

## Run locally

Requires **Node.js 22.12+** and npm. No separate database server, paid API, or external account is required.

```sh
npm ci
npm run dev
```

Open **http://localhost:5180**. The application creates `data/estatehub.sqlite`, demo accounts, and 30 fictional properties across 29 Bengaluru neighbourhoods on first launch. Photos and fonts work without external network requests after installation.

On a fresh database, try **Buy a property** with a ₹3,00,000 ceiling to see two plots, or **Rent a property** with a ₹20,000 monthly ceiling to see two apartments. Use **All filters** to enter an exact range. Existing databases keep their listing prices.

## Try each role

Use the **Seeker**, **Provider**, or **Admin** demo buttons in the sign-in dialog, or enter these credentials. All three demo accounts use **`EstateHub123!`**.

| Role          | Email                      | Capabilities                                                                    |
| ------------- | -------------------------- | ------------------------------------------------------------------------------- |
| Seeker        | `seeker@estatehub.local`   | Save homes, compare up to three properties, send inquiries, read replies        |
| Provider      | `provider@estatehub.local` | Create/edit/delete owned listings, update availability, reply to inquiries      |
| Administrator | `admin@estatehub.local`    | Manage all properties, assign providers, deactivate/restore, permanently delete |

Public registration supports seeker and provider accounts. Administrator privileges cannot be requested through registration.

## Features

- Responsive discovery page with neighbourhood/name search, buy/rent, category, price and bedroom filters, sorting, pagination, and grid/list views.
- Property details, three-photo galleries, shareable URLs, amenity lists, and provider contact.
- Account-based favourites persisted in SQLite; a comparison shortlist saved in the current browser.
- Inquiry inbox with provider replies and conversation status.
- Provider workspace with listing forms, cover-photo selection, availability, and ownership enforcement.
- Administrator workspace with searchable listings, provider assignment, reversible visibility moderation, and title-confirmed deletion.
- Loading, empty, validation, and failure states; native focus-trapping dialogs, visible keyboard focus, reduced-motion styling, and mobile navigation.

## Commands

| Command                | Purpose                                                                      |
| ---------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`          | Express API and Vite development interface on port 5180                      |
| `npm run build`        | Type-check client/server/tests and compile frontend to `dist/`               |
| `npm start`            | Serve compiled frontend and API together; run the build first                |
| `npm run seed`         | Initialise demo data without overwriting edits or restoring deleted listings |
| `npm test`             | Test budget filters and re-seeding against a temporary SQLite database       |
| `npm run lint`         | Check TypeScript/React source with ESLint                                    |
| `npm run format`       | Format source and documentation with Prettier                                |
| `npm run format:check` | Check formatting without changes                                             |
| `npm run check`        | Lint, run tests and build                                                    |

## Project layout

```text
client/                React pages, shared UI, account/store context, styles
server/                Express routes, security helpers, SQLite schema and seed
public/images/         Bundled illustrative property photography
docs/                  Requirements mapping, API reference, asset credits
.github/workflows/     Automated lint/test/build/format checks
data/                  Generated SQLite database (ignored)
dist/                  Generated frontend build (ignored)
```

## Configuration and persistence

Copy `.env.example` to `.env` to override the port, host, or database path. npm run/start/seed scripts load it automatically. Defaults bind to `127.0.0.1`; use a different `PORT` if 5180 is occupied. Account, listing, favourite, inquiry, and session changes survive server restarts. Back up the SQLite file with SQLite’s backup API or stop the app before copying the database and any WAL files. To reset the demo, stop the app, delete `data/`, and restart; this removes local changes.

## Scope and security

This is a single-instance educational application with shared demo credentials. Listings, prices, addresses, and availability are fictional; photos are illustrative. It does not verify property ownership or provide live maps, payments, legal contracts, notifications, uploads, or site-visit booking.

Passwords use salted scrypt hashes. Random session tokens are stored only as SHA-256 hashes with a seven-day expiry; cookies are HttpOnly and SameSite Strict. Logout revokes the server session. APIs enforce role and ownership permissions, parameterized SQL, Zod validation, same-origin JSON mutations, body limits, Helmet headers, and authentication rate limits. Production HTTPS requires `NODE_ENV=production` for Secure cookies. Public hosting also requires replacing shared demo accounts, choosing a durable single-instance database volume, and reviewing deployment-specific controls.

See [requirements](docs/PROJECT_BRIEF.md), [API reference](docs/API.md), and [photo credits](docs/ASSET_CREDITS.md).
