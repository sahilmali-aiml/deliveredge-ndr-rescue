# Code style and review conventions

Proposed conventions for the stack in [ARCHITECTURE.md](ARCHITECTURE.md). Apply them when implementation starts.

## Naming and formatting

| Area | Convention | Example |
| --- | --- | --- |
| React | PascalCase components, camelCase hooks and handlers | CasePanel.tsx, useCases, handleApprove |
| TypeScript | Strict types, explicit API models, unknown at untrusted boundaries | RetryDecision, parseReply |
| Python | snake_case functions and modules, PascalCase models, type hints | approve_retry, CaseReply |
| Database and API fields | snake_case with consistent singular identifiers | shipment_id, approved_at |
| CSS | Semantic custom properties and local component styles | --color-assist, --space-4 |
| Tests | Describe behaviour and expected outcome | test_refusal_cannot_enter_retry_queue |

Use UTF-8, consistent line endings, two spaces for TypeScript and CSS, four for Python. Proposed tools are Prettier and ESLint for the client, Ruff for Python. Use repository-local configuration. Avoid unrelated mass formatting.

## Service conventions

Keep components focused on presentation. Put network calls in the typed client and map field names once at the boundary. Use named status values instead of scattered string comparisons. Keep UTC timestamps at rest and format only for display. Document decisions that explain a non-obvious invariant.

## Error contract

~~~json
{
  "code": "CASE_VERSION_CONFLICT",
  "message": "This case changed. Reload it before approving.",
  "request_id": "demo-104",
  "fields": {}
}
~~~

| Status | Client response |
| --- | --- |
| 401 or 403 | Request sign-in or show access denied |
| 409 | Reload the latest record and ask for review |
| 422 | Show field errors inline and focus the first invalid input |
| 429 | Explain the delay and respect the retry interval |
| 5xx | Show a safe message and request ID. Check writes before retrying. |

Log event type, request ID and outcome. Keep raw user content and stack traces out of the response. Use structured error handling instead of empty catch blocks.

## Review checklist

- One clear change per commit, such as “Prevent duplicate retry approvals”.
- Add regression coverage for the failure being fixed.
- Confirm no secrets, personal data, generated databases or unrelated changes are staged.
- Document schema changes with migration, restore instructions and tests.
