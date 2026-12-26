# Project Overview

## Purpose

The project is a mobile-first, single-shop hardware retail point-of-sale and inventory application. The intended operating model is one local server/shop PC and phones on the same LAN, with a browser-installable PWA and an offline-capable browser database.

The product language and currency conventions target Pakistan: PKR (`Rs.`), English/Urdu names, and an Urdu right-to-left presentation mode.

## Technology

| Area | Technology evidenced in repository |
|---|---|
| Web application | Next.js 16 App Router, React 19, TypeScript |
| UI state | Zustand (`src/lib/store.ts`) |
| Browser persistence | Dexie 4 over IndexedDB (`src/lib/localDb.ts`) |
| Server persistence | Prisma 6 and SQLite (`prisma/schema.prisma`, `src/lib/db.ts`) |
| Validation | Zod on API request bodies |
| Styling | Tailwind CSS 4 utilities, local CSS variables, small Radix/shadcn-style primitives |
| PWA | `public/manifest.webmanifest`, `public/sw.js` |
| Tests | Jest / ts-jest; a mixture of pure helper tests and in-memory behavioral simulations |

`package.json` lists dependencies and scripts. The README documents local setup and test commands, but the current server and local-auth integration should be understood before relying on its setup instructions.

## Main features and status

| Feature | Status | Evidence summary |
|---|---|---|
| PIN-gated shop UI | **Partially implemented** | A salted local PIN verifier unlocks the UI. Separate cookie-based API auth exists, but the UI login does not call `/api/login`. |
| Product catalogue and categories | **Implemented locally; server path partial** | Item/category screens and Zustand/Dexie state exist; CRUD APIs exist separately. General catalogue edits are not part of the observed bill-sync queue. |
| Inventory and unit conversions | **Implemented** | Stock is stored in base units; opening stock, purchase, sale, return, adjustment, and movement ledger logic exist. |
| Sales, payment types, receipt summary | **Implemented locally; server persistence partial** | Sale UI commits locally, deducts stock, tracks receivable, and shows a saved-bill summary. Server sale API/service exists, but normal UI auth/sync integration is incomplete. |
| Purchases and weighted-average cost | **Implemented locally; server persistence partial** | Purchase UI/service increases stock and updates cost; API service supports transactional persistence. Store/UI/server details differ. |
| Customers/suppliers and Khata | **Partially implemented** | Local customer payment allocation and Khata ledger exist; supplier payment UI only updates the store-level balance and does not create the same local payment/allocation record. Server `/api/khata` supports payments, but the client has no request to that endpoint. |
| Customer returns | **Implemented locally; server API also exists** | Return UI handles a sold line, quantity, reason, and stock disposition. Local and server implementations differ in accounting details. |
| Supplier returns | **Partially implemented** | Local and server service logic exists; the visible Return screen only drives customer returns. |
| Sales cancellation | **Partially implemented** | Local store logic and server `POST /api/sales/[id]/cancel` exist. No client call to that API was found; purchase cancellation has no matching API route. |
| Stock adjustments and movement reconciliation | **Implemented locally; server API exists** | Adjustment UI, movement records, and server reconciliation endpoint/service exist. |
| Reports | **Implemented locally; server endpoint partial** | UI reads Dexie reports (sales, stock, udhaar, gross profit), date-filters, prints, and shares JSON text. A separate server reports API exists. |
| Low-stock / Khata reminders | **Implemented locally; server support partial** | Local notification generation exists; server notification list/read API exists. |
| AI/photo/PDF item import | **Not implemented as AI extraction** | UI explicitly simulates extraction using a hard-coded sample list. No AI API route or provider integration was found. |
| Expense tracking | **Not implemented** | No expense model, route, or working screen was found. |
| Customer-facing printed/PDF invoice generation | **Partially implemented** | A saved-bill summary and bill history are present; no dedicated invoice/PDF generation flow was found. Reports can invoke browser printing. |
| Cross-device authoritative offline sync | **Partially implemented / unreliable** | Sales and purchases have UUID-based direct POST attempts and a server batch endpoint, but auth, merges, and non-bill changes are not wired end-to-end. |

## Important folders and files

- `src/app/` — app shell and Next.js route handlers under `src/app/api/`.
- `src/components/screens/` — page-like screens selected by Zustand screen state.
- `src/components/shell/` — top bar and bottom navigation.
- `src/components/ui/`, `src/components/parts/` — shared UI primitives and sheets/images.
- `src/lib/store.ts` — central Zustand state, navigation, local actions, and bill sync.
- `src/lib/localDb.ts` — Dexie schema, snapshots, browser export/import.
- `src/lib/localServices.ts` — IndexedDB transaction-oriented business operations.
- `src/lib/business.ts` — shared pure calculation helpers.
- `src/lib/localReports.ts` — reports actually used by the report screen.
- `src/server/services/` — Prisma-backed server business services.
- `src/server/auth.ts` — in-memory server session and API auth checks.
- `prisma/schema.prisma` — SQLite relational model.
- `src/__tests__/` — Jest tests; see limitations in [AGENT_HANDOVER.md](./AGENT_HANDOVER.md).
