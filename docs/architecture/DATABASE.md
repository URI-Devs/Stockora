# Database and Storage

## Storage systems

The application has two independent persistence layers:

1. **Server:** SQLite via Prisma, schema in `prisma/schema.prisma`; database path comes from `DATABASE_URL`.
2. **Browser:** IndexedDB via Dexie, database name `hardware_shop_local_v1`; schema/index definitions are in `src/lib/localDb.ts`.

The schema below describes the server database. Browser tables broadly mirror domain data but are not an automatic replica with enforced relational foreign keys; browser state also includes settings and a local payments table.

## Prisma models

| Model | Purpose / important columns |
|---|---|
| `ShopConfig` | Shop name, default unit/thresholds, reminders, bill rounding setting. |
| `Category` | Category labels/icons and hierarchy; relates to `Item`, catalogue attributes, and category images. |
| `CatalogueAttribute`, `CatalogueAttributeOption` | Category-specific catalogue metadata and options. |
| `CategoryImage` | Category image library entries and default flag. |
| `Item` | Product metadata, current and initial quantity in base units, price/cost, low-stock threshold, sale mode, active flag. |
| `ItemUnit` | Item unit names and `conversionToBase`; one unit is marked base unit. |
| `RateHistory` | Prior and new selling prices by item. |
| `StockAdjustment` | Manual adjustment type, delta, resulting quantity, reason, optional system/count snapshot. |
| `InventoryMovement` | Movement ledger: signed base-unit delta, resulting stock, reference, reason, optional cost snapshot. |
| `AuditLog` | Action/entity/details/reason audit entries. |
| `Customer`, `Supplier` | Party identity and cached receivable/payable balances. |
| `SaleBill`, `SaleBillLine` | Sale header (UUID, payment totals/status, cancellation) and item/unit/price/quantity snapshots. |
| `PurchaseBill`, `PurchaseBillLine` | Purchase header, supplier, payment, invoice metadata and item/unit/cost/quantity snapshots. |
| `Return` | Customer or supplier return linked optionally to a sale or purchase line; quantity, reason, disposition, refund amount. |
| `KhataTransaction` | Append-style customer/supplier balance event, amount, type and optional linked sale/purchase/return. |
| `Payment`, `PaymentAllocation` | Payment record and its allocation to sale or purchase bills. |
| `AppNotification` | Low-stock and Khata reminder notifications, read state, optional linked item/party. |

## Relationship outline

```text
Category 1---* Item 1---* ItemUnit
Category 1---* CategoryImage
Category 1---* CatalogueAttribute 1---* CatalogueAttributeOption
Item 1---* SaleBillLine *---1 SaleBill *---0..1 Customer
Item 1---* PurchaseBillLine *---1 PurchaseBill *---1 Supplier
SaleBillLine 1---* Return
PurchaseBillLine 1---* Return
Item 1---* StockAdjustment
Item 1---* InventoryMovement
Customer/Supplier 1---* Payment 1---* PaymentAllocation
SaleBill/PurchaseBill 1---* PaymentAllocation
```

Khata transactions use polymorphic `partyType` + `partyId` rather than a relational FK to either party. `InventoryMovement.referenceType` and `referenceId` are also a flexible reference pair rather than a typed FK. `Return` has two optional line relations; source code determines which one is populated.

## Quantity and money representation

- `Item.qtyInBaseUnit` and all movement deltas are in the item's chosen base unit.
- `ItemUnit.conversionToBase` converts a selected sell/purchase unit into base units.
- Bill lines snapshot sold/purchased-unit quantity, base-unit quantity, selected unit, conversion factor, price/cost, and line total.
- Sale lines snapshot `costSnapshot`, and estimated-weight fields capture rate, exact estimate, rounded grams, and policy version.
- Monetary values use SQLite `Float`, not a fixed-scale decimal type. `round2` is applied in many service paths, but not consistently at every read/report aggregation.
- Party balances are stored as cached fields (`Customer.khataBalance`, `Supplier.payableBalance`) and also derivable from Khata events. Business helper `computeBalance` defines positive customer balance as amount owed to shop and positive supplier balance as amount shop owes.

## Ledger and cached stock

`Item.qtyInBaseUnit` is mutable current quantity; `InventoryMovement` is the audit ledger. Reconciliation compares the current cached quantity to the sum of all deltas. Opening stock is recorded in the ledger when created through server `createItem` only if opening quantity is positive. Subsequent server sale, purchase, return, cancellation, and adjustment services write movements in transactions.

The local flows also create movement entries, but some legacy Zustand paths use type strings and fields that differ from the Prisma schema naming (for example local `note` versus server `reason`). The browser model is typed as a client contract and is not identical to generated Prisma records.

## Backups and migration state

`prisma/schema.prisma` is present; no Prisma migration directory was found during the repository inventory. Setup scripts document `prisma db push`. SQLite database files and backups exist in the working tree but are deliberately excluded from `AGENT_CONTEXT/` and are not inspected or copied as part of this package.

