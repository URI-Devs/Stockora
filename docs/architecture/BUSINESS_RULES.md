# Business Rules and Implementation Status

This document records rules visible in active code. Statements from design/spec files are not treated as enforced behavior unless there is matching code or a test.

## Verified active rules

| Domain | Rule in current code | Status / caveat |
|---|---|---|
| Units | Quantities convert to base units using `conversionToBase`; stock is tracked in base units. | **Implemented** in `business.ts`, local/server sale and purchase services. |
| Opening stock | Item creation can initialize current quantity; server item service writes an opening movement when quantity is positive. | **Partially implemented**; legacy Zustand add-item path and local service do not have perfectly identical ledger handling. |
| Sale stock | Sale requires positive quantity and available stock; server conditional update prevents negative stock within transaction. | **Implemented**, but path differences exist. |
| Estimated weight | Convert amount/rate to grams; stock rounds to nearest 10g half-up; revenue remains exact sale amount. | **Implemented** in shared helper and server/local sale services. |
| Below-cost pricing | Warn/allow, with audit entry on server sale; local state also records an audit event. | **Implemented**, but audit persistence is not synchronized as a general entity. |
| Sale payment | Cash defaults to total paid; udhaar defaults to zero; amount may not exceed bill total. Outstanding amount is due. | **Implemented**, but old Zustand code and server/local services differ on partial payments and rounding config. |
| Credit sale | UI and server require a customer when there is an outstanding amount. | **Implemented**. |
| Purchase cost | Server purchase service computes an average cost; local service includes a landed-cost factor derived from freight/discount. | **Partially implemented / divergent**; frontend does not expose freight/discount or amount paid fields in its current purchase UI. |
| Khata sign | Positive customer balance means customer owes shop; positive supplier balance means shop owes supplier. Credit/payable increase; payment/credit events reduce. | **Implemented** in `computeBalance()` and ledger services. |
| Payments | Server rejects payment above outstanding and allocates oldest bills by default; Dexie payment service similarly allocates unpaid bills in ID order and rejects advances. | **Partially implemented in UI**: customer payment calls the Dexie service; supplier payment uses a separate store-only action and does not update purchase bill outstanding amounts or create a `Payment` allocation. Neither local UI path calls server `/api/khata`. |
| Return quantity | Return cannot exceed remaining unreturned base quantity; refund is intended to be pro-rated; sellable customer return adds stock. | **Implemented with divergence**: legacy Zustand calculation differs; server/local service use pro-rata `lineTotal`. |
| Supplier return | Rejects quantity beyond remaining purchase quantity and insufficient stock; reduces stock and creates supplier return credit. | **Partially implemented**; no visible UI workflow was found. |
| Stock adjustment | Requires reason, records adjustment and movement, and prevents resulting stock below zero in services. | **Implemented** locally and on server. |
| Low stock | Active item is low when quantity is less than or equal to threshold. | **Implemented**. Duplicate unread local low-stock notifications are avoided by item/type check. |
| Category deletion | Blocked while active items use the category. | **Implemented** in pure helper and server category route. |
| Reports | Profit uses sale-time cost snapshot; local sales report deducts returns and excludes cancelled bills; local gross profit excludes expenses. | **Implemented locally**; server report has different calculations and does not apply return deduction. |

## Not found / not enforced

- Expense entity, expense entry workflow, or expense reporting.
- Actual OCR/AI extraction or Gemini integration; the displayed sample is hard-coded.
- A dedicated sale invoice/PDF document generator.
- A complete, general-purpose synchronization protocol for every local entity.
- Visible UI for supplier returns or purchase cancellation.
- Server-side customer/supplier payment synchronization from the local UI.
- Role-based users or per-user authorization; API auth is a single PIN/session gate.

## High-impact code-level limitations to address before extending

1. **Local/server authentication is disconnected.** UI login uses the local PIN hash; `/api/login` is not called by the observed UI. APIs require a server cookie, so normal bill POSTs/bootstrap do not become authorized after local unlock.
2. **Multiple sources of truth and duplicated rules.** Zustand actions, Dexie services, and Prisma services each implement the domain and differ in details.
3. **Bill rounding differs.** Local service respects `billRoundingEnabled`; server sale rounds every subtotal to whole currency units.
4. **Return/cancel stock can diverge.** Local cancellation accounts for returns; server cancellation restores full original quantities regardless of prior returns.
5. **Current local changes are not fully synchronized.** Sales/purchases are the only entities submitted by `pushBill`; returns, adjustments, payments, category/items, and ledger changes are not generally uploaded.
6. **Server report output differs from local report output.** Local report deducts returns and marks missing cost snapshots; server profit uses full line totals and does not deduct returns.
7. **Server purchase cost paths differ.** `purchaseService` updates average cost with pre-landed unit cost while storing purchase-line cost snapshot after discount/freight allocation. Local service applies the landed factor to the average cost.
8. **Offline auth/session durability is limited.** Server session tokens are kept in process memory, so server restart invalidates sessions. The browser PIN is local to one IndexedDB origin/device.
9. **Supplier payment UI is incomplete.** `recordSupplierPayment()` updates local Khata state but does not invoke `recordLocalPayment()`, allocate the payment to bills, reduce purchase-bill outstanding values, or create a local `Payment` record.
