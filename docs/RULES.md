# Project and architecture rules

## Product decisions

1. Keep the project independent of earlier projects. Use only DeliverEdge AI decisions and assets. Preserve the review prototype.
2. Keep cost at ₹0. Avoid paid keys, subscriptions, expiring trial dependencies and automatic billing. Verify quota, persistence, sleep limits and overage policy before choosing any host.
3. Work one phase at a time. Create files when they have a use. Avoid speculative scaffolding, duplicate plans and unrelated refactors.
4. Use interactive batches of three for new product decisions. Mark recommendations, allow custom combinations and wait for submission. Replace superseded answers in the active record. Update memory when Sahil requests it.

## Engineering boundaries

| Area | Required | Avoid |
| --- | --- | --- |
| UI | Render state and request actions | Making approval authoritative in browser storage |
| API | Authenticate, authorise, validate and call domain services | Trusting a role, status or customer case ID supplied by the browser |
| Domain | Own state transitions and retry eligibility | Coupling business rules to HTTP, React or model output |
| Storage | Parameterised queries, constraints and transactions | Partial approval writes or direct access from components |
| AI | Return advisory text through a narrow adapter | Executing instructions from replies or changing records |
| Communication | Explicit operator action and mode isolation | Automatic sending or fake delivery receipts |

## Dependencies and changes

Prefer existing platform capabilities. Before adding a library, record its purpose, licence, maintenance status, cost, security implications and simpler alternatives in the change description. Pin resolved versions with lockfiles. Keep development tools out of the production bundle. Never introduce two libraries for the same job without a migration reason.

## Failure policy

Validate before writing. Return stable error codes and actionable messages. Roll back failed writes, preserve unsaved input in memory and avoid raw stack traces. Retry safe reads with a bounded delay. Recheck state before repeating a write. Never retry an external message automatically. When AI fails, show the fallback label. When approval is uncertain, keep the case out of export.

## Definition of done

Link a change to a PRD requirement, run relevant tests, record evidence and disclose untested paths. Keep documentation aligned with behaviour. If a proposed default conflicts with a confirmed decision, follow the decision and flag the discrepancy. No live deployment or messaging is implied by the planning documents.
