# Storage and CSV contracts

## Browser session

Cases and approval snapshots live in memory. Only interface preferences use browser storage. Reloading clears imported shipments, decisions and STOP state. The public demo must use fictional data.

## Local SQLite desk

The simulator opens `backend/practice.sqlite`. Sandbox files use a separate filename derived from the configured test key. Automated tests use in-memory or temporary databases. Database files are ignored by Git.

```sql
CREATE TABLE IF NOT EXISTS cases (awb TEXT PRIMARY KEY, data TEXT);
```

The air waybill number (AWB) identifies one shipment. The JSON record holds its customer identifier, state, message history, reminder time and any proposed or pending operations. A random review version rejects stale approvals. A pending operation has a path, payload and stable request ID.

Waiting cases can enter review, transfer to an operator or stop. Approval moves a reviewed case to pending. Successful processing moves it to done. Done means the planned writes completed in the selected mode. It does not confirm delivery. Use one server process per database.

## Input

[Download the example](../examples/sample-input.csv). Use UTF-8, the seven headers below in order, one line per record, 1–2,000 rows and at most 2 MiB. Quote commas and double any quotation marks inside a quoted field.

| Header | Accepted value |
| --- | --- |
| shipment_id | Unique DE- followed by 1–12 digits |
| customer_label | Fictional name, 1–60 characters |
| address | Fictional address, 1–250 characters |
| phone | Required header, empty field |
| reason | `address_incomplete`, `customer_unavailable`, `access_restricted` or `no_answer` |
| attempts | Integer from 1 to 999 |
| due_at | ISO date and time with a zone, for example `2026-12-28T10:30:00+05:30` |

Preview reports invalid rows and duplicates. Confirming adds only the accepted rows. Existing cases are never overwritten.

## Output

[Example approved retry](../examples/example-retries.csv) contains `shipment_id`, `final_address`, `final_slot`, `instructions` and `approved_at`. The approval timestamp is UTC. The selected window includes IST. Export leaves the queue unchanged. Refusals, holds and unapproved requests are excluded.
