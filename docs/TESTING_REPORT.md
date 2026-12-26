# Hardware POS Testing Report

## 1. Testing Summary

| Testing Layer | Suites / Files | Test Cases / Requests | Passed | Failed |
|---|---:|---:|---:|---:|
| Jest Unit | 4 | 33 | 33 | 0 |
| Jest Integration | 12 | 83 | 83 | 0 |
| Jest Total | 16 | 116 | 116 | 0 |
| Playwright End-to-End | 1 | 2 | 2 | 0 |
| Postman API Collection | 1 | 5 requests | Configured | Live execution optional |

Additional validation results:

- TypeScript check: Passed
- ESLint: Passed
- Production build: Passed
- Statement coverage: 84.69%
- Branch coverage: 69.81%
- Function coverage: 81.76%
- Line coverage: 91.31%

## 2. Unit Tests

Unit tests are located in `src/__tests__/unit/`.

There are 33 unit test cases across 4 files.

### 2.1 Business Unit Tests

File: `src/__tests__/unit/business.test.ts`

Number of tests: 24

Coverage:

1. Rounds decimal values to two places.
2. Handles whole numbers during rounding.
3. Handles negative values during rounding.
4. Customer owes the shop after `credit_given`.
5. Customer balance decreases after `payment_received`.
6. Customer balance becomes negative after overpayment.
7. Customer balance becomes zero after full payment.
8. Transactions for other parties are ignored.
9. Transactions for other party types are ignored.
10. Supplier balance increases with `payable_incurred`.
11. Supplier balance decreases with `payment_made`.
12. Empty transaction history returns a zero balance.
13. Piece unit conversion uses the base quantity.
14. Five pieces convert to five base units.
15. Box unit conversion uses the configured conversion.
16. Multiple boxes convert to the correct base quantity.
17. Unknown units fall back to the supplied quantity.
18. Fractional box quantities convert correctly.
19. Whole-number currency formatting is correct.
20. Decimal currency formatting is rounded correctly.
21. Zero currency formatting is correct.
22. Category deletion is allowed when no items use the category.
23. Category deletion is blocked when active items use the category.
24. Category deletion is allowed for inactive items.

### 2.2 Extended Business Tests

File: `src/__tests__/unit/extended-business.test.ts`

Number of tests: 7

Coverage:

1. Deterministic financial rounding:
   - `1.005` rounds to `1.01`.
   - `-1.005` rounds to `-1.01`.
2. Estimated-weight sales reject zero or negative sale amounts.
3. Estimated-weight sales reject a zero or negative per-kilogram rate.
4. The exact charged revenue remains unchanged while stock is rounded to the nearest 10 grams.
5. Weighted-average cost handles negative or empty opening stock.
6. Equal-cost sales are allowed, while below-cost sales are detected.
7. Stock display and base-unit conversion use the configured units.

Example test code:

```typescript
test("estimated-weight sale keeps exact revenue and rounds stock to 10g", () => {
  expect(calculateEstimatedWeightSale(100, 350)).toEqual({
    unroundedGrams: 285.71,
    roundedGrams: 290,
    lineTotal: 100,
  });
});

test("below-cost checks allow equal-cost sales", () => {
  expect(checkBelowCost(350, 350).isBelowCost).toBe(false);
  expect(checkBelowCost(349, 350).isBelowCost).toBe(true);
});

test("stock display uses the largest configured larger unit", () => {
  expect(stockDisplay(item)).toBe("2 Box + 5 Piece (25 Piece)");
});

test("toBase converts configured units", () => {
  expect(toBase(item, 2, 2.5)).toBe(30);
});
```

### 2.3 Internationalization Unit Test

File: `src/__tests__/unit/i18n.test.ts`

Number of tests: 1

Verifies that every registered label contains both English and Urdu text.

### 2.4 Service-Worker Unit Test

File: `src/__tests__/unit/service-worker.test.ts`

Number of tests: 1

Verifies:

- A versioned cache is used.
- Required Next.js assets are added to the precache.
- Old service-worker caches are deleted.

## 3. Integration Tests

Integration tests are located in `src/__tests__/integration/`.

There are 83 integration test cases across 12 files.

### 3.1 Business-Rules Acceptance Tests

File: `src/__tests__/integration/business-rules-acceptance.test.ts`

Number of tests: 17

Coverage:

1. Piece sale decreases stock and calculates revenue.
2. Full box sale calculates the configured base quantity.
3. Half-box sales require fractional-pack support.
4. Rs. 100 at Rs. 450/kg estimates 222.22 grams and deducts 220 grams.
5. Rs. 100 at Rs. 350/kg estimates 285.71 grams and deducts 290 grams.
6. Rs. 100 at Rs. 300/kg estimates 333.33 grams and deducts 330 grams.
7. Rs. 50 at Rs. 450/kg estimates 111.11 grams and deducts 110 grams.
8. Negotiated rates change only the current transaction.
9. Below-cost sales are warned and audited but permitted.
10. Customer partial payment reduces outstanding balance.
11. Supplier partial payment reduces payable balance.
12. Customer returns retain the sale and add a credit.
13. Sale cancellation retains the document and creates reversals.
14. Stock adjustments create auditable inventory movements.
15. Purchases update weighted-average cost without rewriting historical COGS.
16. Concurrent sales cannot create negative stock.
17. Sales, stock, payments, receivables, and payables reconcile.

### 3.2 Sale-Flow Tests

File: `src/__tests__/integration/sale-flow.test.ts`

Number of tests: 18

Coverage:

- Cart item validation.
- Zero and negative quantity rejection.
- Insufficient-stock rejection.
- Unknown item rejection.
- Existing cart quantity is included in stock validation.
- Exact-stock boundary sales are allowed.
- Box conversion and over-limit validation.
- Cash sale stock deduction.
- Cash sale bill creation.
- Cash sale does not create Khata credit.
- Cash sale clears the draft.
- Udhaar sale creates a Khata entry.
- Udhaar sale increases customer balance.
- Multiple Udhaar sales accumulate customer balance.
- Multi-item sale totals and stock deduction.

### 3.3 Purchase-Flow Tests

File: `src/__tests__/integration/purchase-flow.test.ts`

Number of tests: 12

Coverage:

- Cash purchase increases stock.
- Cash purchase does not create Khata.
- Purchase bill creation.
- Udhaar purchase increases supplier payable.
- Udhaar purchase creates a Khata entry.
- Purchase updates item cost.
- Box purchase adds the correct base quantity.
- Box purchase calculates cost per base unit.
- Multi-item purchases update all items.
- Purchase total is calculated correctly.
- Draft is cleared after commit.
- Multiple Udhaar purchases accumulate supplier payable.

### 3.4 Return and Cancellation Tests

File: `src/__tests__/integration/return-cancel.test.ts`

Number of tests: 16

Coverage:

1. Partial sellable-stock return restores stock.
2. Damaged-pile return does not restore stock.
3. Partial refund is prorated correctly.
4. Full refund equals the line total.
5. Return cannot exceed sold quantity.
6. Duplicate or cumulative returns cannot exceed sold quantity.
7. Zero quantity returns are rejected.
8. Multiple partial returns are allowed within the limit.
9. Cancellation restores all unreturned stock.
10. Cancellation reverses the full outstanding Khata balance.
11. Cancellation after a partial return restores only unreturned stock.
12. Cancellation after a partial return reverses only the net balance.
13. Full return plus cancellation creates no additional reversal.
14. Cancellation is recorded on the original bill.
15. Already-cancelled bills cannot be cancelled twice.
16. Non-existent bills cannot be cancelled.

### 3.5 Offline Local-Service Tests

File: `src/__tests__/integration/local-services.test.ts`

Number of tests: 8

Coverage:

1. Offline sale creation is atomic and idempotent.
2. Purchase updates weighted-average cost and allocates payment.
3. Physical count creates adjustment and ledger movement.
4. Supplier return creates a supplier-return credit.
5. Sale cancellation restores only unreturned quantity.
6. Sale cancellation reverses only the unpaid balance after payments.
7. Customer return is rejected after sale cancellation.
8. Supplier return is rejected after purchase cancellation.

### 3.6 API Authentication Integration Tests

File: `src/__tests__/integration/api-auth.test.ts`

Number of tests: 3

Coverage:

1. Invalid JSON login request returns HTTP 400.
2. Incorrect PIN returns HTTP 401.
3. Valid PIN creates a session cookie and the session route reports authenticated.

### 3.7 Remaining Integration Suites

| Suite | Tests | Coverage |
|---|---:|---|
| `demo-seed.test.ts` | 2 | Demo seeding, expected totals, blocked demo attempts |
| `inventory-ledger.test.ts` | 2 | Opening/purchase/sale/return/adjustment reconciliation and mismatch reporting |
| `local-reports.test.ts` | 2 | Offline sales, gross profit, stock, receivable and payable reports |
| `backup-restore.test.ts` | 1 | Export and restore of data, UUIDs and sync status |
| `local-db.test.ts` | 1 | Transaction rollback when a write fails |
| `local-notifications.test.ts` | 1 | Low-stock and Udhaar reminder generation |

## 4. Playwright End-to-End Tests

Configuration:

- `playwright.config.ts`

Test file:

- `e2e/app.spec.ts`

Number of tests: 2

### 4.1 First-Run PIN Setup and Dashboard

Workflow:

1. Open the application.
2. Enter the first owner PIN.
3. Confirm the PIN.
4. Click Unlock to save the PIN.
5. Enter the PIN again.
6. Click Unlock.
7. Verify the new-sale section is visible.
8. Verify today's sales section is visible.

Result: Passed.

### 4.2 Bottom Navigation and Stock Screen

Workflow:

1. Complete the first-run PIN setup.
2. Unlock the application.
3. Verify the dashboard.
4. Click the bottom Stock navigation tab.
5. Verify the inventory search field.
6. Verify the All stock filter.

Result: Passed.

Browser: Chromium

The Playwright suite uses:

- Desktop Chromium
- Application server on `http://127.0.0.1:3000`
- `reuseExistingServer: true`
- Playwright trace retained on failure

## 5. Postman API Collection

File:

- `tests/postman/hardware-pos.postman_collection.json`

Number of requests: 5

The collection contains:

1. Login with valid PIN.
2. Login with invalid PIN.
3. Session authentication status.
4. Sales report.
5. Sync idempotency check.

Postman collection variables:

- `baseUrl`: `http://localhost:3000`
- `appPin`: `1234`

The collection was validated as JSON and configured for manual execution. Live Postman execution is separate from the Jest and Playwright results.

## 6. Test Commands

Run all Jest unit and integration tests:

```powershell
npm test -- --runInBand
```

Run unit tests only:

```powershell
npm test -- --runInBand src/__tests__/unit
```

Run a specific unit test file:

```powershell
npm test -- --runInBand src/__tests__/unit/extended-business.test.ts
```

Run integration tests only:

```powershell
npm test -- --runInBand src/__tests__/integration
```

Run API integration tests:

```powershell
npm test -- --runInBand src/__tests__/integration/api-auth.test.ts
```

Run Playwright end-to-end tests:

```powershell
npm run test:e2e
```

Run Playwright with a visible browser:

```powershell
npm run test:e2e:headed
```

Run coverage:

```powershell
npm run test:coverage -- --runInBand
```

Run lint:

```powershell
npm run lint
```

Run TypeScript validation:

```powershell
npx tsc --noEmit
```

Run the production build:

```powershell
npm run build
```
