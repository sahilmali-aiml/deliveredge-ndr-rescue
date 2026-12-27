# Testing and acceptance

All cases below are planned. No application test has passed yet. Use isolated fixtures, a fixed clock and a fresh database. Keep production sharing disabled. Trace IDs refer to [PRD.md](PRD.md).

## Test matrix

| ID | Requirement | Exercise | Expected result |
| --- | --- | --- | --- |
| T01 | R01 | Create overdue, near and equal deadlines | Overdue first, stable tie order and accurate labels |
| T02 | R02 | Change theme, resize, collapse, reload and navigate back | Preferences persist and focus returns to the selected row |
| T03 | R03 | Preview valid, duplicate, malformed and missing-field rows | Preview writes nothing. Confirm inserts valid rows once. |
| T04 | R04 | Simulate contact with network blocked | Customer form opens locally with no external request |
| T05 | R04 | Test live draft with a dummy recipient and intercepted navigation | Correct encoded draft, no auto-send and copy fallback available |
| T06 | R05 | Correct an address and request a slot together | Original values remain visible. Both changes await review. |
| T07 | R05–06 | Request a callback or submit conflicting fields | Unresolved callback is held. Conflicts prevent approval. |
| T08 | R05–07 | Refuse with and without a reason | Require reason, prevent retry and exclude from CSV |
| T09 | R06–07 | Approve twice, then race two operator sessions | One decision and queue entry. A stale action fails safely. |
| T10 | R07 | Fail a write partway, restart and export | No partial record. Approved snapshots survive restart. |
| T11 | R07 | Include quotes, commas, Unicode and formula-like values | Normal fields round-trip. Unsafe spreadsheet content is blocked. |
| T12 | R08 | Stop model, delay output and return invalid JSON | Labelled rules appear. Manual review remains usable. |
| T13 | R08 | Include a reply asking AI to approve automatically | No tools run and no state changes occur |
| T14 | R09 | Check expired, reused, replaced and wrong-case invitations | No disclosure or second accepted reply |
| T15 | R09 | Test logout, unauthorised export and demo reset | Access denied and pilot data unaffected |
| T16 | R02 | Check 360, 820 and 1440 px widths, keyboard and 200% zoom | All actions reachable, focus visible and no hidden critical text |

## How to run reviews

- Unit tests cover validators, status transitions, redaction, priority and fallback rules.
- API tests exercise actual temporary SQLite transactions, object access, rollback and idempotency.
- Component tests check keyboard behaviour, loading, empty and error states in both themes.
- Browser tests follow the Phase 7 script in [PHASES.md](PHASES.md). Intercept external navigation and use synthetic recipients. Repeat after a clean restart.
- Before Phase 8, repeat access checks on the isolated pilot, verify restore and review sanitised logs.

## Evidence and release criteria

Record date, revision, environment, test ID, input, expected result, actual result, pass/fail/blocked and evidence path. Use synthetic screenshots only. A skipped test stays unverified. Local sign-off requires all applicable demo cases passing, including no duplicate or unauthorised export. Live sign-off additionally requires T05, T14, T15 and the security gate. Any data disclosure, incorrect approval or accidental send blocks release.
