# DeliverEdge AI
AI-powered multilingual NDR recovery platform that automates failed delivery resolution through conversational agents, reliable TMS integration and real-time logistics operations monitoring.

## Phase 1 dashboard

Run this command in the project root with Node.js 24.2+ or 26. No install or account is required.

```powershell
node frontend/server.mjs
```

Open [Failed deliveries](http://127.0.0.1:5173/cases) and leave the terminal running. Press Ctrl+C to stop. The local server serves only dashboard assets on loopback. Use the server URL because the browser loads JavaScript modules.

- Start with DE-8042. Inspect the reply and the rule-based suggestion, edit the draft and open the original shipment or history. All 12 cases are fictional. Nothing is sent, approved or queued.
- Search by shipment, customer or city. Combine failure reason and case status filters. The header counts cover all cases. Select the countdown in the detail panel to see the exact local deadline.
- Drag the divider or focus it and press Left, Right, Home or End. Choose list, split or detail view from the top right. Below 820 px, open a case and use Back to cases.
- Theme, density, desktop layout and divider position use browser storage when available. Drafts stay in memory until reload or reset. Reset demo restarts the deadlines and clears edits and filters.

### Verification on 27 December 2026

Run `node --test frontend/dashboard.test.mjs` from the project root. All five checks passed with Node 26.13.1 on Windows. They cover urgency and equal deadlines (T01), search and filtering (R01), pane limits (R02) and the local server routes.

Edge 159 rendered the dashboard in an isolated test page assembled from the local assets. Checks covered selection, filters, empty results, draft retention, refusal, keyboard and pointer resizing, pane changes, light and dark themes with device changes, reset and mobile back navigation with focus and scroll restoration. Layout checks passed at 360, 820 and 1440 CSS pixels and at 720 pixels with a 2× device scale. The test page used fragment navigation and simulated storage. Direct Edge navigation to the server timed out in the test environment. Real reload persistence and browser zoom at 200% still need a normal browser check for T02 and T16.

Phase 1 uses browser JavaScript, CSS and built-in Node modules because the package registry was unavailable. The proposed React and TypeScript stack remains open. Phase 2 will connect the first simulated contact, reply, operator approval and retry queue.
