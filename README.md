# DeliverEdge AI
AI-powered multilingual NDR recovery platform that automates failed delivery resolution through conversational agents, reliable TMS integration and real-time logistics operations monitoring.

## Run the local demo

Run this command in the project root with Node.js 24.2+ or 26. No install or account is required.

```powershell
node frontend/server.mjs
```

Open [Failed deliveries](http://127.0.0.1:5173/cases) and leave the terminal running. Press Ctrl+C to stop. The local server serves only dashboard assets on loopback. Use the server URL because the browser loads JavaScript modules.

### Phase 2 walkthrough

1. Open [DE-8042](http://127.0.0.1:5173/cases/DE-8042). The other 11 fictional cases are available for browsing. The **Retry queue** starts at zero.
2. Choose **Edit draft** to change the message if needed. Select **Simulate send** to see the customer view. You can return to the operator and reopen the customer view without sending twice.
3. Select **Submit reply**. The scripted customer adds Maple Heights, requests tomorrow from 2 to 5 pm and keeps the east gate instruction. Compare the original shipment and the customer request. The queue is still empty.
4. Select **Approve retry**. Cancelling leaves the case in review. **Confirm approval** adds one entry. Open **Retry queue** to check the approved destination, time, instructions and timestamp. Repeated approval cannot duplicate the entry.
5. Use **Reset demo** from the case list to repeat. On a phone, choose **Back to cases** first.

The service runs in memory in one tab. Reloading or resetting clears replies, draft edits, decisions and the queue. The demo makes no external contact, bookings or dispatches. The customer form, durable storage and CSV export belong to later phases.

### Dashboard controls

- Inspect the reply and rule-based suggestion, edit a draft and open the original shipment or history.
- Search by shipment, customer or city. Combine failure reason and case status filters. The header counts cover all cases. Select the countdown in the detail panel to see the exact local deadline.
- Drag the divider or focus it and press Left, Right, Home or End. Choose list, split or detail view from the top right. Below 820 px, open a case and use Back to cases.
- Theme, density, desktop layout and divider position use browser storage when available. Drafts stay in memory until reload or reset. Reset demo restarts the deadlines and clears edits and filters.

### Verification on 27 December 2026

Run `node --test frontend/dashboard.test.mjs` from the project root. All seven checks passed on Windows with Node 26.13.1. Five cover urgency and equal deadlines (T01), search and filtering (R01), pane limits (R02) and local server routes. Two cover the simulated journey (R04–R07), duplicate approvals, reset, stale submissions and rejected held, refused or modified records (T07–T09).

The in-app browser loaded the actual local dashboard for Phase 2. Two runs of DE-8042 showed zero entries before confirmation and one after a double-click on **Confirm approval**. The queue showed the corrected address, slot and instructions. An edited message reached the customer view. Closing and reopening that view worked, cancellation preserved the review, reset restored the default draft and reload cleared the queue. Both wide and narrow layouts were exercised.

During Phase 1, Edge 159 rendered the dashboard in an isolated test page assembled from the local assets. Checks covered selection, filters, empty results, draft retention, refusal, keyboard and pointer resizing, pane changes, light and dark themes with device changes, reset and mobile back navigation with focus and scroll restoration. Layout checks passed at 360, 820 and 1440 CSS pixels and at 720 pixels with a 2× device scale. The test page used fragment navigation and simulated storage. Direct Edge navigation to the server timed out in the test environment. Real reload persistence and browser zoom at 200% still need a normal browser check for T02 and T16.

Phase 1 uses browser JavaScript, CSS and built-in Node modules because the package registry was unavailable. The proposed React and TypeScript stack remains open. Phase 2 uses the same local stack without additional dependencies.
