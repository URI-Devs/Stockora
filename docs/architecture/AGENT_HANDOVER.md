# Agent Handover

## Read this before changing code

This repository is a local-first, single-shop POS PWA, not a conventional server-rendered CRUD app. Screens mostly mutate Zustand state and persist it in per-browser IndexedDB. Prisma/SQLite APIs coexist with that local implementation, but they are not a complete sync backend and duplicated business logic has drifted.

Start with `src/lib/store.ts`, then read `src/lib/localDb.ts`, `src/lib/localServices.ts`, `src/lib/business.ts`, the relevant screen, and finally the corresponding route/service and Prisma model. For sales, read [SALES_WORKFLOW.md](./SALES_WORKFLOW.md) first.

## Current tree caveat

At inspection time, `src/app/page.tsx` had pre-existing uncommitted changes and `bun.lock` was already deleted. Do not assume either is part of this documentation task or overwrite/reset it. `AGENT_CONTEXT/` contains a copy of the working source snapshot (including the current page file), not a clean-branch checkout.

## How to trace a workflow

1. Identify the screen in `src/components/screens/`.
2. Find the Zustand action and state shape in `src/lib/store.ts`.
3. Check whether it calls `src/lib/localServices.ts` or relies on the store snapshot subscription.
4. Check the Dexie table and version/index definitions in `src/lib/localDb.ts`.
5. Search for the client request path. Current bill sync is in `pushBill()` in `store.ts`.
6. Follow the Next route under `src/app/api/` to its Zod schema and `src/server/services/` function.
7. Verify schema effects and foreign keys in `prisma/schema.prisma`.
8. Read tests, but distinguish tests that exercise production functions from tests that reimplement behavior with mock state.

## Safe development constraints

- Preserve local-first availability unless the product owner approves a behavior change.
- Never infer that “pending” means a complete, reliable retry queue. Verify the actual payload, idempotency, auth, and merge behavior.
- Keep quantity arithmetic in base units and keep the conversion factor snapshot with historical bill lines.
- Keep bill, stock, movement, Khata, payment-allocation, and audit writes atomic on server workflows.
- Treat stock quantity, bill totals, payment allocations, and ledger transactions as authoritative business data, not cache entries.
- Do not use current SQLite database files/backups as a source to copy into agent context.
- Do not put `.env` or private credentials in docs or context. The included context `.env.example` is sanitized.
- Read the repo's `AGENTS.md` before future Next.js code edits. It specifically warns that this installed Next version has breaking changes and directs agents to its installed docs.

## Known issues and open design questions

1. **Authentication contract:** Should the browser PIN unlock only local use, or should it also establish a server session? Define and implement one explicit contract before expecting APIs to work.
2. **Sync authority:** Decide whether browser IndexedDB is a durable offline journal, a cache of server-owned records, or the primary system of record. Current snapshot replacement and one-way bill pushes do not define safe merges.
3. **Client-generated IDs:** The UI and Dexie services use different ID creation patterns. Define stable IDs and mappings across browser and SQLite before syncing returns, payments, stock adjustments, or master data.
4. **Canonical business service:** Reconcile duplicated rules in Zustand, Dexie service, and Prisma service. The current differences include rounding, purchase landed cost, return refund calculation, and cancellation after returns.
5. **Complete audit/reversal behavior:** Define treatment of cash already paid, partial allocations, returns, and outstanding balances during cancellations; verify both local and server paths.
6. **Reports:** Decide whether local or server report semantics are canonical, then align treatment of returns, cancellations, missing cost snapshots, discounts, rounding, and expenses.
7. **AI import:** Replace the mock extraction only after a real provider/API and user-confirmed import contract are specified.
8. **Invoice output:** Decide whether receipt output should be printable HTML, PDF, or shareable data; current sale completion is a summary panel only.

## Test and validation reality

`package.json` exposes `npm run lint`, `npx tsc --noEmit`, and `npm test -- --runInBand`. The Jest suite includes pure helper tests and integration-named tests which mostly simulate operations in in-memory objects. Other tests cover Dexie services, reports, notifications, ledger, backup/restore, and seed behavior. A passing suite is useful regression evidence, but is not proof of server-cookie auth, actual Prisma/SQLite/API end-to-end behavior, browser concurrency, or PWA airplane-mode behavior.

The project README also states a real S21 airplane-mode Playwright journey is not configured.

## Suggested order for a future implementation pass

1. Reproduce current UI and server auth behavior with focused tests; establish a consistent session contract.
2. Establish one canonical calculation/persistence flow for a sale and test it through both online and offline scenarios.
3. Fix a durable outbox and conflict-safe synchronization with idempotent IDs; include all supported operations, not only bills.
4. Align local/server purchase, return, cancellation, balance, and reporting semantics.
5. Only then consider caching/report performance or additional integrations.

