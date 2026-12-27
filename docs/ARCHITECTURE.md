# Architecture

Two separate applications reuse the same rules. Each owns its own state. Approval in the hosted demo cannot trigger a sandbox write.

```mermaid
flowchart TD
  Rules["JavaScript intent and IST slot rules"] --> Web["Browser dashboard"]
  Rules --> Desk["Local Node.js desk"]
  Web --> Session["In-memory cases"]
  Session --> CSV["Approved CSV"]
  Desk --> DB["SQLite"]
  Desk -. optional .-> TMS["TMS sandbox"]
  Desk -. hints only .-> Model["Local Ollama"]
```

## Browser path

[main.js](../frontend/src/main.js) renders the list, customer dialog and review controls. [cases.js](../frontend/src/cases.js) creates immutable case versions. An outdated case cannot approve a new request. A map keyed by shipment ID keeps repeated approval from adding a second snapshot. [exchange.js](../frontend/src/exchange.js) validates imports and writes approved snapshots to CSV.

[server.mjs](../frontend/server.mjs) serves local assets on port 5173. [build-pages.mjs](../frontend/build-pages.mjs) prepares an allowlisted static bundle with relative asset paths and fragment navigation for GitHub Pages.

## Local desk path

[backend/server.mjs](../backend/server.mjs) serves its own HTML forms on loopback port 5184 and serializes commands in one process. [desk.mjs](../backend/desk.mjs) stores each shipment in SQLite. The simulator starts with four shipments. A waiting shipment gets a simulated initial prompt, a reminder after 30 minutes and an operator handoff after another 30 minutes. Takeover stops the timer.

A configured test key enables polling for open NDRs every minute, up to 20 pages of 50 records per pass. The in-memory cursor resumes on the next tick. Duplicate shipment IDs are ignored on insert. The desk checks serviceability before preparing address and reattempt operations. Refusal and prepaid requests have distinct review plans. STOP locks related local records before attempting opt-out sync.

Approval checks the review version and slot. The desk saves pending operations with individual idempotency keys before sending them. It checkpoints each successful step. A timeout or server failure gets up to three attempts with the same key. A 429 pauses requests until the retry interval expires. After an unresolved failure, **Retry sync** resumes pending work. Effective remote deduplication depends on the TMS honoring the key.

The optional local model receives category labels only. It supplies an internal hint and cannot approve or write a shipment. The desk falls back to rules on model failure. See [operational limits](SECURITY.md).
