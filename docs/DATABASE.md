# Database and exchange contracts

Proposed SQLite design for local persistence. Store UTC timestamps and display local time with a zone label. Keep identifiers and phone values as text. Use separate databases for demo and pilot. Enable foreign keys on every connection.

## Records

| Table | Main fields | Integrity rule |
| --- | --- | --- |
| operators | id, provider_subject, role, active | Unique subject, active access required for pilot decisions |
| imports | id, file_digest, created_by, created_at, counts | Bind preview to operator and content |
| cases | id, shipment_id, customer_label, address, phone, reason, attempts, due_at, status, version, import_id | Unique shipment_id per environment, attempts at least 1 |
| invitations | id, case_id, token_digest, expires_at, used_at, revoked_at | Unique digest, revoke earlier invitations on replacement |
| replies | id, case_id, invitation_id, action_flags, requested_address, slot, notes, callback, refusal_reason, submitted_at | One accepted reply per invitation, mutually exclusive refusal |
| decisions | id, case_id, reply_id, operator_id, action, reason, request_key, created_at | Unique request key, decisions reference the same case as the reply |
| retries | id, case_id, decision_id, final_address, final_slot, instructions, approved_at | Unique case and decision for the first release, approved snapshot only |
| events | id, case_id, actor_type, actor_id, event_type, occurred_at, request_id | Append event metadata without full message or address |

Index cases by status and due_at, replies and events by case_id and time, and retries by approved_at. Synthetic fixtures use an explicit demo actor. Never copy pilot rows into fixtures.

## State transitions

| From | Event | To |
| --- | --- | --- |
| failed | Operator starts contact | awaiting_reply |
| awaiting_reply | Valid customer submission | in_review |
| in_review | Missing details or callback | on_hold |
| on_hold | Operator resolves issue with reason | in_review |
| on_hold | Replacement invitation | awaiting_reply |
| in_review | Refusal acknowledged | declined |
| in_review | Operator approves valid non-refused reply | queued |

A refusal cannot be approved. Recontact after a refusal is outside the first release. Queue export leaves status unchanged. One case represents one recovery cycle. A further failed attempt on the same shipment requires a future cycle design.

## Transaction and concurrency

Within a single transaction, authenticate the operator, check the request key, compare expected version and validate the latest reply. Write the decision, update status and version, insert the snapshot and append the event. Roll back all writes on failure. A repeated identical key returns the prior result. A changed payload with the same key or a stale version returns a conflict.

## CSV input and output

Use UTF-8, comma separation, quoted fields and a header. Proposed input example with fictional data follows.

~~~csv
shipment_id,customer_label,address,phone,reason,attempts,due_at
DE-8042,Demo A,"Building 4, Sample Road",,address_incomplete,2,2026-12-27T14:00:00Z
~~~

Require all headers. Phone may be blank for demo or copy-only use. Reject missing shipment IDs, malformed dates without zones, invalid counts and duplicate IDs. Report row numbers and reasons. Commit only explicitly confirmed valid rows. Never overwrite an existing case on import.

Export only approved snapshots with shipment_id, final_address, final_slot, instructions and approved_at. A blank slot means no change requested. Exclude internal comments, contact numbers, tokens and AI text. Apply [SECURITY.md](SECURITY.md) export safeguards.

## Recovery

Version migrations in order. Back up before migration, test restore in an isolated database and compare case, event and retry counts. Reset only the demo database. Define pilot retention and deletion before accepting real data.
