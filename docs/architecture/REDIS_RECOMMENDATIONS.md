# Redis and Caching Recommendations

Redis is **not currently used**. The project is a single-shop SQLite/IndexedDB application, and there is no evidence that a cache layer is needed for current scale. Do not add Redis before correcting the authority and synchronization boundaries.

## Candidate data (only after measuring a real bottleneck)

- Read-only catalogue/category data used by the server bootstrap response, if it becomes large and server requests are frequent.
- Aggregated dashboard/report results for a clearly specified date range, with invalidation on committed sale, purchase, return, cancellation, payment, and stock adjustment.
- Low-stock or notification summaries, if repeated server aggregation becomes measurable.
- Short-lived non-authoritative lookup responses, if cache invalidation and multi-instance deployment are deliberately introduced.

Current UI mostly reads from Dexie/Zustand and the Reports screen calls local report functions. Redis would not speed those local browser reads.

## Keep authoritative in SQLite / durable browser journal

Never make Redis the source of truth for:

- Bill headers/lines, UUIDs, totals, payments, and allocations.
- Current stock and inventory movement ledger.
- Returns and cancellation/reversal history.
- Customer/supplier balances and Khata transactions.
- Cost snapshots, weighted-average cost, and audit records.
- Sync outbox or idempotency status unless there is a separate durable store.

Those records need durable transactional behavior and auditability. Cache invalidation must occur only after the durable database transaction commits.

## Readiness blockers

Before adding caching, define which database is authoritative for each data type, implement consistent server auth, and resolve local/server synchronization and data merge behavior. A cache placed in front of two divergent sources of truth would make stale data and inconsistency harder to diagnose. For a single local SQLite server, adding Redis may increase operational cost without measurable benefit.

