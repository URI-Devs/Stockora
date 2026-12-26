# Hardware Shop POS - Project Structure

This document describes the current repository layout. Generated folders such
as `node_modules/`, `.next/`, `.git/`, and Playwright output are omitted.

```text
hardware/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── bootstrap/route.ts
│   │   │   ├── catalogue/attributes/route.ts
│   │   │   ├── categories/route.ts
│   │   │   ├── category-images/route.ts
│   │   │   ├── customers/route.ts
│   │   │   ├── categories/sync/route.ts
│   │   │   ├── items/route.ts
│   │   │   ├── items/sync/route.ts
│   │   │   ├── items/[id]/route.ts
│   │   │   ├── khata/route.ts
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   ├── notifications/route.ts
│   │   │   ├── purchases/route.ts
│   │   │   ├── reports/route.ts
│   │   │   ├── returns/route.ts
│   │   │   ├── sales/route.ts
│   │   │   ├── sales/[id]/cancel/route.ts
│   │   │   ├── session/route.ts
│   │   │   ├── stock-adjustments/route.ts
│   │   │   ├── suppliers/route.ts
│   │   │   ├── sync/route.ts
│   │   │   ├── upload/route.ts
│   │   │   └── route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── parts/
│   │   │   ├── ItemImage.tsx
│   │   │   └── Sheet.tsx
│   │   ├── screens/
│   │   │   ├── AiImportScreens.tsx
│   │   │   ├── BillHistoryScreen.tsx
│   │   │   ├── CategoryImageLibraryScreen.tsx
│   │   │   ├── CategoryImagePickScreen.tsx
│   │   │   ├── CustomerCatalogScreen.tsx
│   │   │   ├── CustomersScreen.tsx
│   │   │   ├── DashboardScreen.tsx
│   │   │   ├── InventoryScreen.tsx
│   │   │   ├── ItemAddEditScreen.tsx
│   │   │   ├── ItemDetailScreen.tsx
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── NotificationsScreen.tsx
│   │   │   ├── PurchaseNewScreen.tsx
│   │   │   ├── ReportsScreen.tsx
│   │   │   ├── ReturnScreen.tsx
│   │   │   ├── SaleNewScreen.tsx
│   │   │   ├── StockAdjustmentScreen.tsx
│   │   │   └── SuppliersScreen.tsx
│   │   ├── shell/
│   │   │   ├── BottomTabBar.tsx
│   │   │   └── TopBar.tsx
│   │   └── ui/
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── input.tsx
│   │       ├── label.tsx
│   │       ├── toast.tsx
│   │       └── toaster.tsx
│   ├── hooks/
│   │   └── use-toast.ts
│   ├── lib/
│   │   ├── business.ts
│   │   ├── db.ts
│   │   ├── demoSeed.ts
│   │   ├── i18n.ts
│   │   ├── localAuth.ts
│   │   ├── localDb.ts
│   │   ├── localNotifications.ts
│   │   ├── localReports.ts
│   │   ├── localServices.ts
│   │   ├── seed.ts
│   │   ├── store.ts
│   │   ├── types.ts
│   │   └── utils.ts
│   ├── server/
│   │   ├── services/
│   │   │   ├── cancelService.ts
│   │   │   ├── customerService.ts
│   │   │   ├── inventoryService.ts
│   │   │   ├── itemService.ts
│   │   │   ├── khataService.ts
│   │   │   ├── paymentService.ts
│   │   │   ├── purchaseService.ts
│   │   │   ├── returnService.ts
│   │   │   ├── salesService.ts
│   │   │   ├── shared.ts
│   │   │   └── supplierService.ts
│   │   ├── api.ts
│   │   └── auth.ts
│   └── __tests__/
│       ├── unit/
│       │   ├── business.test.ts
│       │   ├── extended-business.test.ts
│       │   ├── i18n.test.ts
│       │   └── service-worker.test.ts
│       └── integration/
│           ├── api-auth.test.ts
│           ├── backup-restore.test.ts
│           ├── business-rules-acceptance.test.ts
│           ├── demo-seed.test.ts
│           ├── inventory-ledger.test.ts
│           ├── local-db.test.ts
│           ├── local-notifications.test.ts
│           ├── local-reports.test.ts
│           ├── local-services.test.ts
│           ├── purchase-flow.test.ts
│           ├── return-cancel.test.ts
│           └── sale-flow.test.ts
├── e2e/
│   └── app.spec.ts
├── tests/
│   └── postman/
│       └── hardware-pos.postman_collection.json
├── prisma/
│   ├── db/custom.db
│   └── schema.prisma
├── db/
│   └── custom.db
├── scripts/
│   ├── backup.cjs
│   ├── seed-demo.ts
│   └── seed.cjs
├── public/
│   ├── fonts/
│   ├── images/
│   │   ├── icons/
│   │   └── products/
│   ├── uploads/
│   ├── logo.svg
│   ├── manifest.webmanifest
│   ├── robots.txt
│   └── sw.js
├── docs/
│   ├── DECISIONS.md
│   ├── GAP_ANALYSIS.md
│   ├── HANDOFF_SPEC_v1.md
│   ├── SPEC_1_Database_Schema.docx
│   ├── SPEC_2_API_Specification.docx
│   ├── SPEC_3_Business_Rules.docx
│   ├── SPEC_4_Screen_Specification.docx
│   ├── UML Diagrams.html
│   └── hardware-billing-mobile.html
├── PROJECT_DOCUMENTATION/
│   ├── AGENT_CONTEXT/
│   ├── AGENT_HANDOVER.md
│   ├── ARCHITECTURE.md
│   ├── BUSINESS_RULES.md
│   ├── DATABASE.md
│   ├── PROJECT_OVERVIEW.md
│   ├── README.md
│   ├── REDIS_RECOMMENDATIONS.md
│   ├── SALES_WORKFLOW.md
│   └── UI_AND_BACKEND.md
├── backups/
├── .env.example
├── .gitignore
├── AGENTS.md
├── components.json
├── eslint.config.mjs
├── hardware_shop_pos_business_rules.md
├── jest.config.js
├── next.config.ts
├── package.json
├── package-lock.json
├── playwright.config.ts
├── postcss.config.mjs
├── README.md
├── tailwind.config.ts
├── TESTING_REPORT.md
└── tsconfig.json
```

## Folder Responsibilities

- `src/app/` contains the Next.js App Router UI and HTTP API route handlers.
- `src/components/` contains reusable screen, shell, and UI components.
- `src/hooks/` contains reusable React hooks.
- `src/lib/` contains business rules, client state, local/offline storage, and shared types.
- `src/server/` contains server authentication, API helpers, and business services.
- `src/__tests__/unit/` contains unit tests for isolated functions and modules.
- `src/__tests__/integration/` contains workflow, service, local database, and API integration tests.
- `e2e/` contains Playwright browser-level end-to-end tests.
- `tests/postman/` contains the API collection for manual Postman testing.
- `prisma/` contains the Prisma schema and its configured database file.
- `db/` contains the application's configured SQLite database.
- `scripts/` contains database seed and backup commands.
- `public/` contains static assets and PWA resources served by the application.
- `docs/` and `PROJECT_DOCUMENTATION/` contain specifications and project documentation.
- `backups/` is the destination for database backups.

## Main Configuration Files

- `package.json` defines scripts and dependencies.
- `package-lock.json` locks npm dependency versions.
- `next.config.ts` configures Next.js.
- `playwright.config.ts` configures browser tests and the local test server.
- `jest.config.js` configures Jest tests.
- `eslint.config.mjs` configures linting.
- `tsconfig.json` configures TypeScript.
- `prisma/schema.prisma` defines the relational data model.
- `.env.example` documents the environment variables needed for local setup.

Keep actual secrets in the local `.env` file and do not commit them.
