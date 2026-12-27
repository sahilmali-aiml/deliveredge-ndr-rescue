# Security and privacy requirements

These are proposed controls and release checks, not a security certification. Use only synthetic records in the local demonstration. Treat uploaded CSV values, customer messages and model output as untrusted.

## Access boundaries

| Actor | Allowed | Denied |
| --- | --- | --- |
| Customer | View a masked reference and submit one reply for the linked case | Other cases, internal notes, operator decisions and exports |
| Operator | Review assigned records, prepare contact, approve and export authorised cases | Other scopes, bypassing review and silently changing prior decisions |
| AI adapter | Read minimum redacted context and return proposed text | Tokens, credentials, database writes, sending, approval and export |

For the pilot, require operator authentication through a maintained provider or library, check access on each endpoint and object, and deny unrecognised permissions. Expire sessions and invalidate them on logout. Use HTTPS, secure HttpOnly cookies, an appropriate SameSite setting and CSRF protection for cookie-authenticated changes. Restrict origins to approved clients.

## Customer link lifecycle

1. Generate an opaque high-entropy token with a standard secure library. Store only its digest and case binding. Proposed expiry is 24 hours or the case deadline, whichever is earlier. Block issuance after the deadline until an operator resolves timing.
2. Keep the token out of logs, analytics and referrers. Prefer a URL fragment, exchange it via POST for a short restricted session and clear browser history state immediately. Apply no-store and no-referrer policies.
3. Opening a link must not change delivery status or consume the reply. Validate the invitation again at submission. Atomically record one reply and mark it used. Revoke replaced invitations and their sessions.
4. Rate-limit exchanges and submissions. Show one generic invalid-link response. A forwarded link may reach another person. Mask information and require operator verification of sensitive address changes before approval.

## Files and privacy

- Proposed demo limits are 2 MiB and 2,000 rows per CSV. Check size, parse structure and allowlisted columns server-side. Discard raw content after processing.
- Use a CSV writer. Inspect spreadsheet-bound fields for formulas, including leading whitespace or control characters. Block unsafe exports with row-specific feedback until corrected. Quoting alone is insufficient. Test with the target spreadsheet reader.
- Render text without raw HTML. Never include phone numbers, addresses, message bodies, raw tokens or secrets in logs, screenshots, prompts or issue reports.
- Keep secrets outside source control. Limit backup access and encrypt pilot storage and backups. Establish a retention period, deletion owner and restore procedure before using customer data.
- Before opening WhatsApp, show the destination and draft. Share only after operator action. Treat generated links as sensitive and avoid third-party tracking.

## Pilot release gate

Verify cross-case access denial, revoked and replayed links, logout, export restrictions and redacted logs. Confirm who may receive messages and what data may be retained. Test disabling live links, revoking sessions and restoring the last known good release. If a leak is suspected, stop sharing, revoke affected links, preserve sanitised evidence and assess impact before resuming.

## Engineering references

- [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP token lifecycle guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) adapted for one-time links
- [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
- [OWASP spreadsheet formula injection](https://owasp.org/www-community/attacks/CSV_Injection)
