# Product requirements | DeliverEdge AI

## Problem and outcome

When delivery fails, the reason, customer response and next action can sit in different places. An operator needs to decide quickly whether the shipment is ready to retry. The first release brings those decisions into one review queue.

| User | Job | Success looks like |
| --- | --- | --- |
| Operator | Triage exceptions, contact customers and review replies | Can explain a decision from the case history |
| Customer | Respond quickly on a phone | Can request a change without seeing internal notes |
| Delivery coordinator | Collect approved retries | Receives one usable row per approval |

## Requirements and acceptance

| ID | Requirement | Acceptance example |
| --- | --- | --- |
| R01 | Triage by urgency | Overdue cases precede upcoming cases. Ties use shipment ID. Search and sorting retain the selected case if visible. |
| R02 | Adjustable workspace | Resize or collapse panes, change density and theme, then reopen without losing preferences. |
| R03 | Input | Start with demo fixtures or preview a CSV. Identify row errors and duplicates before any write. |
| R04 | Contact | Simulate contact in Demo Mode. In Live Mode offer editable copy, link copy and prefilled WhatsApp. No automatic send. |
| R05 | Customer response | Accept address confirmation or correction, scheduling, instructions or callback, and refusal with reason. A refusal excludes other actions. |
| R06 | Human decision | Show original and requested values side by side. Require explicit approval. Hold unresolved callbacks and conflicts. |
| R07 | Handoff | Persist one queue entry per approved case and export the reviewed values. Exclude refused and pending cases. |
| R08 | Assistance | Summarise, recommend with reasons, draft and flag conflicts. Label fallback suggestions and keep controls usable without AI. |
| R09 | Safe access | Separate demo and live data. Only the authorised operator may approve. A customer link is limited to its own case. |

## Example journey

DE-8042 failed on attempt two. The customer adds a building name and requests tomorrow afternoon. The operator sees both changes, checks the slot and approves. The queue gains one entry. For DE-8043 the customer refuses the parcel. The operator acknowledges the refusal without creating a retry.

## Measures for review

Run both journeys on a fresh local dataset. Require zero unapproved exports, zero duplicate queue entries and all four reply types working. Record time from opening a case to decision and the number of manual corrections as baselines. Do not claim recovery-rate improvements from synthetic data.

## Scope limits

The first review is local. Live hosting follows separately. No payment collection, autonomous dispatch, automatic WhatsApp sending, route optimisation or n8n. A retry request does not guarantee a courier slot. See [PHASES.md](PHASES.md) and [TESTING.md](TESTING.md).
