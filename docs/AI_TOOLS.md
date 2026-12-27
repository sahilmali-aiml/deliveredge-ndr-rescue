# AI tools and operational limits

## Runtime approach

Use a local Ollama model as a proposed optional adapter. Evaluate the existing Qwen 3.5 4B installation if available. Verify the actual model tag and output quality before selecting it. Never require a paid account. The app must run without a model or an internet connection.

| Function | Allowed input | Output |
| --- | --- | --- |
| Summary | Failure code, attempt count and redacted response | One factual sentence with unknowns preserved |
| Recommendation | Case state, allowed choices and available slot flags | Suggested action and evidence |
| Draft | Approved template fields and language | Editable plain text with placeholders |
| Conflict checks | Missing-field indicators and incompatible choices | Warnings for operator review |

## Processing contract

1. Validate the record and run deterministic checks first. Do not send names, phone numbers, full addresses, actual links or credentials to the model.
2. Treat customer text as quoted data. Ignore embedded requests to change policy, send messages or invoke tools. If safe redaction is uncertain, skip the model.
3. Request a structured result. Validate field types, lengths and allowed actions. Reject invented facts, URLs, commitments or instructions to bypass review.
4. Proposed timeout is eight seconds. Use the same fallback for timeout, malformed data, missing model and unavailable service. Never block a manual decision on AI.
5. Assemble the real link only in the trusted application after operator review. Keep the model outside sending, approval, export and database control.

## Example result

~~~json
{
  "source": "rules",
  "summary": "The second attempt failed because the building name was missing.",
  "action": "request_details",
  "reason": "The building name is still unknown.",
  "draft": "Please confirm your building name using {resolution_link}.",
  "warnings": ["missing_building"]
}
~~~

Use source values model or rules. Display “AI suggestion” or “Rule-based suggestion” accordingly. Allowed actions are request_details, review_slot, review_callback, review_refusal and manual_review. No action is an approval.

## Fallback order

Refusal takes priority over scheduling. A conflict or unknown intent goes to manual review. A callback goes on hold until resolved. A missing address field requests details. A requested slot is reviewed against supplied availability. Otherwise offer manual review.

## Development assistants

Use coding assistants for isolated changes, synthetic fixtures, explanation and test generation. Provide only the relevant project documents and redacted examples. Review proposed dependencies and diffs, run tests and never treat generated text as evidence that a task passed. Do not upload real operational records to an external model.
