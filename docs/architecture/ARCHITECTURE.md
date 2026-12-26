# Architecture

## Runtime shape

The root route is a client-rendered single-page shell in `src/app/page.tsx`. It chooses screens using the `screen` field from `useApp` in `src/lib/store.ts`; it is not a set of independently routed pages. `src/app/layout.tsx` supplies metadata, fonts, global CSS, and the toast host.

The intended primary workflow is browser-first:

```text
Screen component
  -> Zustand action / draft state (src/lib/store.ts)
  -> Dexie local services and/or subscribed snapshot write
  -> IndexedDB database "hardware_shop_local_v1"
  -> optional POST for sale/purchase to Next.js API
  -> Prisma service transaction
  -> SQLite file selected by DATABASE_URL
```

Server API routes are in `src/app/api/**/route.ts`; service implementations are in `src/server/services/`. The API layer is not the only business-logic implementation: several workflows are duplicated between Zustand, Dexie services, and Prisma services. They are not fully behavior-equivalent.

## Client state and persistence

- Zustand is the in-memory UI and domain state. It contains catalogue, parties, bills, returns, payments, Khata transactions, notifications, and inventory movements.
- At browser startup, `store.ts` calls `GET /api/session`. It only attempts server hydration if that endpoint says the server cookie session is authenticated. Otherwise the UI remains locally authenticated only after local PIN entry.
- `hydrateFromServer()` loads a local snapshot first, then attempts `GET /api/bootstrap`. On a successful response, server payload is applied and saved back into local Dexie.
- A Zustand subscription serializes state into a Dexie snapshot. Dexie schema versions 1 and 2 are declared in `localDb.ts`; v2 adds return UUID/line indexes and payment storage.
- `localServices.ts` performs transaction-scoped reads/writes for sales, purchases, returns, payments, and adjustments. `store.ts` also has state-level logic for many of those same operations.
- The browser PWA's offline data belongs to that browser origin and device. `localhost`, `127.0.0.1`, and a LAN IP do not share IndexedDB.

## Server persistence

- `src/lib/db.ts` creates a shared Prisma client and caches it on `globalThis` outside production.
- Prisma's datasource is SQLite and reads `DATABASE_URL`; `.env.example` points to `file:./db/custom.db`.
- `src/server/services/*` uses Prisma queries and `$transaction` for operations that need atomic multi-row writes.
- SQLite persistence and Dexie persistence are separate databases. The current sync code is narrow and is not a general bidirectional conflict-resolution protocol.

## Authentication boundaries

There are two distinct PIN mechanisms:

1. Browser PIN: `src/lib/localAuth.ts` stores a salt and SHA-256 verifier in local Dexie settings. `LoginScreen` invokes this verifier.
2. Server API session: `src/server/auth.ts` compares `APP_PIN`, creates a random token in an in-memory `Set`, and API routes validate the cookie. `POST /api/login` sets the cookie.

The observed UI login does not call `POST /api/login`; the only client auth/session request is `GET /api/session`. Thus a successful local unlock does not establish server API authentication. In the normal UI flow, bootstrap and direct bill POSTs are therefore expected to be rejected unless a server cookie was established separately. Server sessions are also process-memory-only and are lost on server restart.

## PWA/offline behavior

`src/app/page.tsx` registers `/sw.js`. The service worker caches the app shell and discovered Next static assets, then caches successful same-origin GET responses. Its network-failure fallback returns the cached root page for any GET request, not only navigation requests. Local POS operations use IndexedDB rather than requiring the API.

The PWA implementation is present, but install, real device offline behavior, multi-device recovery, and synchronization under conflict are not proven by a Jest test run.

## Important consistency boundary

Treat SQLite as the intended server database, but do not assume it is authoritative for every operation: local-only changes are committed in IndexedDB and many are never sent to an API. Conversely, successful bootstrap replaces the local snapshot with server data. Before extending sync, define ownership, event identity, retry semantics, merge rules, and conflict handling for all entity types.

