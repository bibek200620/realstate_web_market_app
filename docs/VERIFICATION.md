# Verification record

EstateHub is a local educational application. Property records and photographs are fictional and illustrative; no production deployment or ownership verification is claimed.

## Current checkout

- `npm run build` passed on 4 December 2026 with Node.js 20.20.0. TypeScript checked the client and server, and Vite generated the production frontend.
- `npm run lint` passed for the client and server.
- The development server started on port 5180 and initializes 30 fictional listings across 29 Bengaluru neighbourhoods in SQLite.
- Manual API requests returned separate results for `transaction=buy` (18 listings) and `transaction=rent` (12 listings). Existing untouched demo rental prices are corrected once during startup; customized prices are preserved.
- Automated API tests cover purchase and rental ceilings on a fresh catalogue and check that re-seeding preserves existing prices. Authentication, authorization, CRUD, persistence and moderation workflows need regression coverage.
- Browser walkthroughs, mobile layout, production serving and dependency audits have not been rechecked after restoring the API and server.

The build reports React Router `use client` module directive warnings. The project uses browser-rendered routes and does not use React Server Components.

## Local checks

```sh
npm run check
npm run format:check
```

Run the application with `npm run dev`. The server seeds the local database on first launch. Demo accounts use `EstateHub123!` with `seeker@estatehub.local`, `provider@estatehub.local` or `admin@estatehub.local`.
