# UI and Backend Map

## UI composition

`src/app/page.tsx` imports all screens and selects one by the Zustand `screen` value. `TopBar` is sticky at the top and uses a screen-to-title configuration. `BottomTabBar` provides Home, Stock, Sale, Khata, and Alerts; it hides on several detail/modal screens.

The UI is mobile-first and constrained to `max-w-[560px]`; screens use Tailwind utility classes, cards, buttons, inputs, and `Sheet` bottom sheets. Styling lives in `src/app/globals.css`, with Teal as the main interaction color and slate backgrounds. Urdu mode sets document language and RTL direction and loads the local Noto Naskh Arabic font. `src/lib/i18n.ts` only translates a small set of labels; much UI copy remains hard-coded English.

### Screen groups

| Screen/file | Main role |
|---|---|
| `DashboardScreen.tsx` | Today's sales, low-stock count, receivables/payables, alerts, quick actions. |
| `InventoryScreen.tsx`, `ItemAddEditScreen.tsx`, `ItemDetailScreen.tsx` | Search/filter stock, item CRUD/details, category and unit data. |
| `StockAdjustmentScreen.tsx` | Manual quantity change with type and mandatory reason. |
| `SaleNewScreen.tsx`, `BillHistoryScreen.tsx` | Cart, payment selection, saved bill summary, bill history, cancellation/return entry points. |
| `PurchaseNewScreen.tsx` | Supplier selection, purchase lines, cost, cash/Udhaar selection. |
| `CustomersScreen.tsx`, `SuppliersScreen.tsx` | Parties, balances, payment actions, ledger detail. |
| `ReturnScreen.tsx` | Customer return quantity, reason and disposition. |
| `ReportsScreen.tsx` | Local Dexie reports with date range, browser print/share. |
| `NotificationsScreen.tsx` | Local notification list/read state. |
| `AiImportScreens.tsx` | Demo/mock extraction and row-review UI; no actual AI extraction call. |
| `CustomerCatalogScreen.tsx` | Customer-facing catalogue/price-list view. |
| `CategoryImageLibraryScreen.tsx`, `CategoryImagePickScreen.tsx` | Category images and image selection. |
| `LoginScreen.tsx` | Local owner PIN setup/unlock. |

Shared elements include `src/components/parts/Sheet.tsx`, `ItemImage.tsx`, `src/components/ui/*`, `TopBar.tsx`, and `BottomTabBar.tsx`.

## Backend structure

Route handlers validate requests with Zod, require a server session (except the login/session paths and token-gated sync route), then call server services and return JSON. `errorResponse()` maps `ServiceError` to an HTTP response and logs unexpected errors.

Key services:

- `salesService.ts`, `purchaseService.ts` — multi-table transactional bills.
- `inventoryService.ts`, `itemService.ts` — item setup, stock changes, movements, reconciliation.
- `returnService.ts`, `cancelService.ts` — returns and sale cancellation.
- `khataService.ts`, `paymentService.ts` — balance ledger and bill payment allocation.
- `customerService.ts`, `supplierService.ts` — party create/list/balance refresh.

The UI's data path is predominantly Zustand + Dexie. A source-wide `fetch()` search found client calls for `/api/session`, `/api/bootstrap`, and direct bill POSTs to `/api/sales` or `/api/purchases`. Product image uploads are converted to data URLs and held locally; the authenticated `/api/upload` endpoint exists but is not called by the observed UI. Many server CRUD endpoints exist but are not directly invoked by the observed client workflows.

## API catalog

All paths are under `src/app/api/`. Except where noted, routes require the server cookie through `requireAuth()`.

| Endpoint | Methods | Function |
|---|---|---|
| `/api/login` | POST | Compare `APP_PIN`, issue HTTP-only session cookie. |
| `/api/logout` | POST | Remove server in-memory session and clear cookie. |
| `/api/session` | GET | Report whether server cookie is recognized. |
| `/api/bootstrap` | GET | Return broad server snapshot (catalogue, bills, returns, Khata, alerts, ledger). |
| `/api/items` | GET, POST | List/create items. |
| `/api/items/[id]` | PATCH, DELETE | Update/deactivate item. |
| `/api/categories` | GET, POST, DELETE | List/create/delete category; active-item category deletion is blocked. |
| `/api/catalogue/attributes` | GET, POST | Catalogue attributes/options. |
| `/api/category-images` | GET, POST, PATCH, DELETE | Category image library management. |
| `/api/customers`, `/api/suppliers` | GET, POST | List/create parties. |
| `/api/sales` | GET, POST | List/create sale bills. |
| `/api/sales/[id]/cancel` | POST | Cancel a sale with reason. |
| `/api/purchases` | GET, POST | List/create purchase bills. |
| `/api/returns` | GET, POST | List and create customer or supplier return. |
| `/api/khata` | GET, POST | List/add Khata event or record a payment with allocations. |
| `/api/stock-adjustments` | GET, POST | Movement list, optional reconciliation query, and adjustment creation. |
| `/api/reports` | GET | Server-side sales, stock, udhaar, and profit report payloads. |
| `/api/notifications` | GET, PATCH | List and mark notifications read. |
| `/api/upload` | GET, POST | Authenticated image upload to `public/uploads`, max 5 MB, image MIME/signature checks. |
| `/api/sync` | POST | Optional `SYNC_TOKEN`-protected batch of sales and purchases; otherwise requires server auth. |
| `/api` | GET | Hello-world response. |

No expense endpoint, purchase cancellation endpoint, or AI import endpoint was found. The AI UI's `/api/v1/ai-import` string is explanatory/demo copy only.

## Reports and bill output

`ReportsScreen` calls `getLocalReport()` from `src/lib/localReports.ts`, not `/api/reports`. It uses `window.print()` and `navigator.share()` with a JSON string; this is not a generated PDF. Local reports are sales, stock, udhaar, and gross profit.
