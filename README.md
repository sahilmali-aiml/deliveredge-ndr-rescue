# DeliverEdge AI
A multilingual failed-delivery demo with rule-based customer chat and operator approval.

[Try the public demo](https://sahilmali-aiml.github.io/deliveredge-ndr-rescue/#/cases/DE-8042) · [90-second walkthrough and evaluation](docs/RELEASE.md) · [Sample retry CSV](docs/example-retries.csv)

## Phase 5 release

The static dashboard handles fictional shipments in one tab. **Results & CSV** shows simulated contacts, replies, holds, refusals and approvals. Download its template, select a fictional CSV, review validation messages and confirm the valid rows. Use unique DE- numbers, blank phone fields, single-line records and time-zone-qualified deadlines. Open **Retry queue** to export approved rows only. Reloading clears imported data and decisions.

Local verification covered 22 automated tests. The rules matched 299 of 300 supplied action labels and 97 of 97 requested retry dates and slots. These are sample-set results. Successful deliveries and cost per rescue remain unmeasured. The separate SQLite operator desk runs locally. Live sandbox calls are unverified.

## Run the local demo

Run this command in the project root with Node.js 24.2+ or 26. No install or account is required.

```powershell
node frontend/server.mjs
```

Open [Failed deliveries](http://127.0.0.1:5173/cases) and leave the terminal running. Press Ctrl+C to stop. The local server serves only dashboard assets on loopback. Use the server URL because the browser loads JavaScript modules.

### Phase 3 walkthrough

[Open the public demo](https://sahilmali-aiml.github.io/deliveredge-ndr-rescue/#/cases/DE-8042) or open DE-8042 locally. Use fictional data only.

1. Edit the message if needed. Choose **Simulate send**.
2. Type **Kal shaam ko aana** and choose **Send reply**. Review the suggested evening slot. If unavailable, select another offered time. Slots use IST, exclude Sundays and cover today through three days ahead.
3. Enter **402, B Wing, Maple Heights, Garden Road, Thane** and optional gate instructions, or explicitly confirm the displayed address. Choose **Review**, **Submit request**, then **Return to desk**.
4. Compare both versions. Confirm approval and check one entry in the retry queue.
5. Reset the demo between trials. Try **कल दोपहर**, **நாளை காலை**, **Call me first**, **Pay online**, **Refuse delivery** or **STOP**. STOP takes effect immediately in this tab. A refusal requires a reason. Callback, payment and unknown requests go on hold.

DE-8042 and confirmed CSV imports are interactive. Local keyword rules recognize selected English, Hinglish, Hindi and Tamil phrases. Structured fields capture the actual address and slot. The desk and field labels are English. Reload or reset clears all demo decisions, including opt-outs. No live messages, payments, model calls or TMS writes occur. See [the five-phase plan](docs/PHASES.md).

### Dashboard controls

- Inspect the reply and rule-based suggestion, edit a draft and open the original shipment or history.
- Search by shipment, customer or city. Combine failure reason and case status filters. The header counts cover all cases. Select the countdown in the detail panel to see the exact local deadline.
- Drag the divider or focus it and press Left, Right, Home or End. Choose list, split or detail view from the top right. Below 820 px, open a case and use Back to cases.
- Theme, density, desktop layout and divider position use browser storage when available. Drafts stay in memory until reload or reset. Reset demo restarts the deadlines and clears edits and filters.

### Verification on 27 December 2026

Run `node --test frontend/dashboard.test.mjs` from the project root. All ten checks passed on Windows with Node 26.13.1. Five cover urgency and equal deadlines (T01), search and filtering (R01), pane limits (R02) and local server routes. Three cover chat routing, validation and blocked outcomes. Two cover the simulated journey (R04–R07), duplicate approvals, reset, stale submissions and rejected held, refused or modified records (T07–T09).

The in-app browser loaded the actual local dashboard for Phase 2. Two runs of DE-8042 showed zero entries before confirmation and one after a double-click on **Confirm approval**. The queue showed the corrected address, slot and instructions. An edited message reached the customer view. Closing and reopening that view worked, cancellation preserved the review, reset restored the default draft and reload cleared the queue. Both wide and narrow layouts were exercised.

During Phase 1, Edge 159 rendered the dashboard in an isolated test page assembled from the local assets. Checks covered selection, filters, empty results, draft retention, refusal, keyboard and pointer resizing, pane changes, light and dark themes with device changes, reset and mobile back navigation with focus and scroll restoration. Layout checks passed at 360, 820 and 1440 CSS pixels and at 720 pixels with a 2× device scale. The test page used fragment navigation and simulated storage. Direct Edge navigation to the server timed out in the test environment. Real reload persistence and browser zoom at 200% still need a normal browser check for T02 and T16.

Phase 1 uses browser JavaScript, CSS and built-in Node modules because the package registry was unavailable. The proposed React and TypeScript stack remains open. Phase 2 uses the same local stack without additional dependencies.

## Phase 4 recovery desk

Run `node backend/server.mjs` with Node 26 and open [the local desk](http://127.0.0.1:5184). The desk is separate from the static Pages walkthrough. It stores fictional cases in ignored SQLite files. Use one server process per database. Keep it on loopback with synthetic data only.

1. Select a waiting shipment. Try “kal shaam ko aana” with 12 Test Street, Mumbai, 400001. If tomorrow is Sunday, use “confirm delivery” and select an available slot. Only 400001 passes in practice mode.
2. Inspect the address and reattempt before approving. Restart and refresh to check persistence. Use **Retry sync** after a failed write. Successful steps are checkpointed.
3. Try “pay online” for operator review of a sandbox payment-mode change. No money is collected. “Call me” hands off to an operator. STOP locks contact immediately, even if syncing fails. Cross-shipment suppression depends on a shared customer identifier or phone. Without one, only the AWB is matched.
4. Leave a waiting case alone. Contact is simulated at intake, with one reminder after 30 minutes and operator handoff after another 30 minutes while running.

For sandbox mode, supply `TMS_KEY` through the server environment before launch. The desk polls up to 20 pages of open NDRs per minute and resumes on the following tick. It expects an AWB per row and a boolean serviceable field for pin checks. Live sandbox access and response shapes remain unverified. Closed or externally changed shipments are not reconciled. Use test tenants only.

Optional `LOCAL_MODEL` selects an installed Ollama model for internal hints. Only recognized language and intent categories enter the prompt. Rules control actions even if the model is offline. No live model run has been verified.

Run `node --test frontend/dashboard.test.mjs backend/desk.test.mjs`. The 17 local checks include HTTP approval, restart recovery, suppression, mocked API failures and model input isolation.
