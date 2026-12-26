# Sales Workflow and Calculations

## UI flow

1. `SaleNewScreen` searches active items, optionally filters category, and opens an item sheet.
2. The operator chooses a unit, quantity or amount-estimated weight, and optional negotiated price.
3. The Zustand draft action (`draftSaleAddLine`) validates available stock and calculates line totals.
4. The bill sheet chooses `cash`, `udhaar`, or `partial`; credit/partial sales require a customer.
5. `commitSale()` builds a sale UUID and bill, updates in-memory stock, adds ledger/audit/Khata/notification records, and clears the draft.
6. The code calls `createLocalSale()` and, if `isOnline`, calls `pushBill()` to POST that bill to `/api/sales`.
7. A saved-bill summary is displayed, followed by bill history. It is a receipt-like UI summary; no dedicated PDF invoice renderer was found.

Related source: `src/components/screens/SaleNewScreen.tsx`, `src/lib/store.ts`, `src/lib/localServices.ts`, `src/server/services/salesService.ts`, `src/app/api/sales/route.ts`.

## Quantity and line arithmetic

For regular quantities, the application converts sold quantity to base quantity using:

```text
quantityInBase = quantityInSelectedUnit * conversionToBase
lineTotal = round2(quantityInSelectedUnit * unitPrice)
```

The sale UI labels negotiated price as a per-base-unit override. The line's `unitPriceAtSale` is stored as the selected price/rate; unit conversion and quantity fields are stored separately. Do not silently reinterpret these snapshots in future reports.

For `WEIGHT`, the sale line uses `measuredWeight` as the amount multiplied by the supplied price. `toBase()` also converts that measured value through the selected unit conversion.

### Amount-estimated weight

The shared helper `calculateEstimatedWeightSale` implements:

```text
unroundedGrams = (saleAmount / ratePerKg) * 1000
roundedGrams = round-half-up-to-nearest-10g(unroundedGrams)
lineTotal = round2(saleAmount)
```

The quantity deducted is rounded grams for items whose base unit is not kg; if the base unit is kg, rounded grams are divided by 1000. Revenue remains the exact charged amount. The helper rejects non-positive amount/rate. The sale line stores estimated flag, rate, unrounded/rounded grams, and policy-version snapshot.

## Cart stock checks

The UI draft checks cumulative quantity already in the cart against the current item stock. Local service `createLocalSale()` independently checks each line against stock remaining after earlier prepared lines. Server `createSale()` deducts stock inside the Prisma transaction with an `updateMany` guard (`qtyInBaseUnit >= requested`) and aborts on insufficient stock.

The API transaction writes bill header/lines, stock decrements, `SALE_OUT` movements, low-stock notifications, below-cost audit entries, and any outstanding Khata transaction. UUID uniqueness makes repeated API POSTs idempotent by returning the existing sale.

## Bill total, rounding, payment, and Udhaar

- Zustand `commitSale()` calculates `total` as rounded-to-2-decimals sum of line totals and creates payment details.
- `createLocalSale()` honors `ShopConfig.billRoundingEnabled`: if true it applies `Math.round(subtotal)`; if false it keeps the subtotal. It stores `roundingAdjustment`.
- Server `createSale()` always applies `Math.round(subtotal)` and does not consult the configuration.
- Payment defaults to full payment when type is `cash`, otherwise zero if no amount is provided. `amountPaid` must be between zero and total; `outstandingAmount = total - amountPaid`; status becomes unpaid/partial/paid.
- An outstanding sale requires a customer in the server service and UI. Customer Khata records `credit_given` for outstanding amount. The customer balance is recomputed from Khata transactions.
- The UI allows partial payment; the server schema and service also accept `partial`. `paymentMethod` is accepted by the route/service, but the current `pushBill()` body omits it.

## Local-first and server path difference

The app's screen uses Zustand and local IndexedDB; it does not call a server API as the first persistence step. It separately invokes `createLocalSale()` and `pushBill()` after the in-memory commit. Client `pushBill()` posts a reduced payload, and the server recalculates the total using server rules.

There is an important auth boundary: the UI's PIN login validates only local IndexedDB and does not call `/api/login`; `/api/sales` requires the server cookie. Unless a cookie is established outside the observed UI flow, bill pushes fail auth and are marked failed. `GET /api/sync` is not present; `POST /api/sync` exists but the client uses direct `/api/sales` and `/api/purchases` calls rather than the batch route.

## Sale cancellation and returns

- Local sale cancellation code checks previously returned quantities and intends to restore only the net quantity; integration tests cover that behavior.
- Server `cancelSale()` restores every original line quantity and does not subtract prior customer-return quantities. If server-side returns and cancellation are both used, this risks duplicate stock restoration.
- Customer return refund is pro-rated by returned base quantity over original line base quantity. Sellable returns add stock; damaged disposition does not. Server also writes a customer return Khata credit for any linked customer.
- Local return and server return logic are not exactly the same. In the legacy Zustand return action, the refund formula is `qtyReturnedInBaseUnit * unitPriceAtSale`, while the Dexie service and server service pro-rate original `lineTotal`. This can diverge where price is per sold unit or totals were rounded.
- Local return/cancellation UI operations are not included in `pushBill()`; no corresponding client request was found.

## Invoice/receipt status

The successful sale sheet shows bill ID, total, paid, due, and rounding adjustment; history shows line details. No dedicated invoice/PDF creation, invoice download, or sales bill print action was found. Browser printing/sharing is implemented for reports, not the sale bill itself.

