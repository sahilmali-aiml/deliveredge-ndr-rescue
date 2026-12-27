# DeliverEdge AI | Revised project plan

27 December 2026 · Revision 1 · Planning complete · Implementation pending

## 01 / Product direction

Help a delivery operator turn a failed shipment into a reviewed next action. The first demonstration follows one case from the urgent queue through a customer reply to an operator-approved retry.

### Who uses it

An operator triages failed deliveries, checks suggested actions and decides whether to retry. A customer responds from a phone. A delivery coordinator receives approved work as a CSV file.

### First review

Use synthetic data on one computer. Open a failed case, simulate contact, correct an address, request a new slot and show the reply awaiting review. Approve once and export exactly one retry. Repeat with a refusal and demonstrate that it never enters the queue.

### Boundaries

Keep the budget at ₹0. The demo must work without a paid key, trial, hosted database or subscription. Defer n8n, automatic sending and direct courier dispatch. Exporting a row does not confirm a delivery.

### Decision status

The five discussion rounds settled the product choices. The proposed stack, schema, visual tokens and test limits are engineering defaults for review. Only the design prototype exists today. No application or live service has been delivered.

## 02 / Operator and customer experience

Make the next action easy to find. Use urgency to order cases, and keep the customer's own words visible when a suggestion appears.

### Dashboard

Open the most urgent cases first. Use an adjustable list and detail view with collapsible panels. Keep balanced rows as the default, with compact and spacious options. Show failure reason, attempt count, time left, customer reply and suggested action.

### Visual direction

Combine A’s blue controls and clear hierarchy with D’s navy surfaces and violet AI accents. Follow the device theme until the operator chooses light or dark. On phones, show one case at a time and preserve the list position on return.

### Customer choices

Offer address confirmation or correction, a new date or slot, instructions or a callback, and refusal with a reason. A reply is a request. Only an operator may authorise a retry. Unresolved conflicts stay in review.

### Two ways to communicate

Demo Mode simulates both sides with fictional records. Live Mode lets an operator edit and copy a message or link, or open a prefilled WhatsApp conversation. The operator presses Send. A link opening is never proof of sending or receipt.

## 03 / Delivery sequence

Keep the eight agreed phases. Build a narrow working journey early, then replace its simulated steps with complete screens and persistent operations.

### 1–2 / Dashboard and first journey

Build the responsive queue with sample cases and adjustable panes. Connect one case to a simulated customer reply, a review decision and a temporary queue. Confirm the retry cannot appear before approval.

### 3–4 / Customer response and review

Complete the mobile form with all four choices. Save requests separately from original details. Add operator review and persistent queue entries. Test duplicate submissions, refusals and conflicting changes.

### 5–6 / Data exchange and AI

Preview CSV imports, explain invalid rows and export approved retries. Add case summaries, recommended actions, editable drafts and warnings. With AI offline, label rule-based guidance and keep the workflow usable.

### 7–8 / Local review and hosted pilot

Run the full local demonstration first. Only then evaluate a hosted pilot with secure operator access, expiring links, isolated data and a verified free deployment path. Pause the pilot if any prerequisite is missing.

## 04 / Build decisions and evidence

Use local tools first. Keep the domain rules identical across demo and live operation, while separating their data, access and message delivery.

### Proposed implementation

Use React with TypeScript for the interface, FastAPI for the application API and SQLite for local persistence. Use a local model through Ollama when available. Keep a deterministic fallback. Hosting and the live database remain open decisions.

### Evidence for sign-off

Record test results for a successful retry, a refusal, a callback, duplicate approval, a rejected CSV row and AI downtime. Check light and dark themes, phone navigation and keyboard operation. Save a sanitised example export.

### What to build next

Start Phase 1 with synthetic cases and a working split view. Use the existing HTML review as a visual reference. Keep future folders and services on paper until needed. Record actual progress in MEMORY.md when requested.

### Reading order

Start with PRD and PHASES. Pair DESIGN_SYSTEM with FRONTEND. Read ARCHITECTURE, DATABASE and SECURITY before persistence. Use RULES, CODE_STYLE, AI_TOOLS and TESTING during development. Resume from MEMORY.

## Document index

- [PRD.md](PRD.md) — Users, requirements and acceptance criteria
- [PHASES.md](PHASES.md) — Eight delivery milestones
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — Theme, colour and typography
- [FRONTEND.md](FRONTEND.md) — Screens, interactions and states
- [ARCHITECTURE.md](ARCHITECTURE.md) — Stack, boundaries and file layout
- [DATABASE.md](DATABASE.md) — Records, transitions and CSV contracts
- [SECURITY.md](SECURITY.md) — Privacy, access and live release checks
- [RULES.md](RULES.md) — Engineering and product guardrails
- [CODE_STYLE.md](CODE_STYLE.md) — Naming, formatting and error conventions
- [AI_TOOLS.md](AI_TOOLS.md) — Model integration and fallback behaviour
- [TESTING.md](TESTING.md) — Scenarios, evidence and release checks
- [MEMORY.md](MEMORY.md) — Project history, current state and next action
