# Implementation phases

All eight phases are pending. These are ordered milestones, not calendar commitments. Complete each exit check before marking the phase done in [MEMORY.md](MEMORY.md).

| Phase | Work and dependencies | Exit check |
| --- | --- | --- |
| 1. Dashboard | Use fictional cases, a responsive list, a resizable detail panel, urgency sorting, search, density and A + D themes. | Select a case, switch theme, collapse and restore panels and return from mobile detail without losing context. |
| 2. First complete journey | Connect Phase 1 to a small in-memory case service. Simulate sending, one address reply, operator review and approval. | Show zero queued entries before approval and exactly one after a repeated click. Reset and repeat. |
| 3. Customer resolution | Replace the scripted reply with the mobile form. Add confirmation, correction, slots, instructions, callback and exclusive refusal. | Submit each option, reject incompatible choices, show receipt and display the reply in review. |
| 4. Review and queue | Persist the Phase 2 rules and Phase 3 responses. Show original versus requested data, hold, approval, refusal acknowledgement and queue. | Restart the service. The approved retry remains, held and refused cases are excluded, and stale approvals fail. |
| 5. CSV exchange | Validate against the schema, preview errors, confirm imports and export approved snapshots. | Import the same file twice safely. Confirm row counts and open the export as text to inspect fields and quoting. |
| 6. AI assistance | Connect a local model adapter, validate outputs and add labelled offline templates. | Demonstrate all four functions and repeat with the model stopped. Neither path changes a decision. |
| 7. Local review | Combine phases 1–6, prepare resettable fixtures, run the test matrix and record defects. | Complete the review script below without real messages, paid services or internet. |
| 8. Hosted pilot | After local acceptance, verify free hosting, persistent storage, sign-in, link controls, monitoring and rollback. Enable manual sharing for a controlled pilot. | Pass the live checks in [SECURITY.md](SECURITY.md) with test recipients before any real customer data. |

## First review script

1. Reset Demo Mode. Open the urgent address case and inspect the AI explanation.
2. Edit the draft, simulate contact and submit an address and slot request on the customer screen.
3. Show that the queue is empty. Compare both values, approve and export the single row.
4. Submit a refusal on another case and confirm that the export count is unchanged.
5. Disable model access, show the fallback label and repeat a callback request. Leave it on hold.

## When a dependency is missing

A missing local model switches to rules. A missing free host postpones Phase 8. A broken approval or privacy check blocks the affected release. Keep the last working demo available.
