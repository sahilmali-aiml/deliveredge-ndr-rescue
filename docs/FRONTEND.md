# Frontend | Screen behaviour

Use [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for visual values. Routes below are proposed. Demo Mode must always have a visible sample-data banner.

## Screen map

| Route | Layout and actions |
| --- | --- |
| /cases | Urgency queue, search, reason and state filters, sort, density, selected detail |
| /cases/:id | Same selection on desktop or full-page detail on mobile |
| /imports | Select CSV, preview counts and row errors, confirm valid rows or cancel |
| /retry-queue | Approved rows, selection count, export preview and CSV download |
| /demo/respond/:id | Synthetic customer view, available only in the demo build |
| /resolve | Live customer form after secure link exchange |
| /login | Operator sign-in for the hosted pilot |

## Queue and case detail

1. Show overdue cases first, then nearest deadline. Proposed warning threshold is 30 minutes. Display the exact deadline on demand.
2. Row one shows shipment, customer label and time left. Row two shows reason, attempts and reply preview. Row three shows the suggested action or “No suggestion yet”.
3. Detail shows original information, reply, requested changes, rule or AI explanation, editable draft and history. Keep “Approve retry” separate from “Copy message”.
4. Let keyboard users move the separator with arrows, collapse a pane and restore focus. Preserve selected case, filters and scroll on back navigation. If filtering hides the selection, clear its detail.
5. Show a confirmation with shipment, final destination and slot. While saving, disable repeat clicks. After success announce the queue entry. A conflict reloads the latest case for review.

## Customer form

Show a masked reference and a short explanation. Permit one or more compatible choices. For correction collect the revised address. For rescheduling offer only supplied slots with local date and time zone. Permit instructions or a callback request. Refusal requires a reason and clears other choices after confirmation.

Show a review step with Edit and Submit. On success say “We received your request. The delivery team will review it.” Do not promise a retry. An expired or invalid link shows a generic request for a new link. Hide internal notes, deadlines and AI suggestions.

## State checklist

| Situation | Response |
| --- | --- |
| Loading or empty | Show placeholders, then distinguish “No cases” from “No matches”. Offer Clear filters. |
| No customer reply | Display “Awaiting reply” and keep approval unavailable. |
| AI unavailable | Show labelled rules and editable templates. |
| Clipboard blocked | Select the text for manual copying. Never show a false success. |
| No WhatsApp handler | Offer copy instead. Keep the case state unchanged. |
| Network failure | Retain unsaved input in memory, show retry and check server state before resubmitting. |
| Stale record | Show changed fields and require a new review. |
