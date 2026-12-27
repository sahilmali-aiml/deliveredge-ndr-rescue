# Implementation phases

The five-phase schedule below supersedes earlier numbering in the original guides. Phases 1 and 2 are published. Phase 3 covers the interactive local demo.

| Phase | Work and dependencies | Exit check |
| --- | --- | --- |
| 1. Dashboard | Use fictional cases, a responsive list, a resizable detail panel, urgency sorting, search, density and A + D themes. | Select a case, switch theme, collapse and restore panels and return from mobile detail without losing context. |
| 2. First complete journey | Connect Phase 1 to a small in-memory case service. Simulate sending, one address reply, operator review and approval. | Show zero queued entries before approval and exactly one after a repeated click. Reset and repeat. |
| 3. Interactive customer chat | DE-8042, English, Hindi, Hinglish and Tamil keyword routing, address and slot review, refusal, STOP and safe holds. | Confirm or correct an address, review and submit. Only explicit approval queues one retry. Unsafe and ambiguous cases stay out. |
| 4. Sandbox and recovery | Add a server, persistent decisions, TMS polling and deduplicated writes, pincode checks, prepaid handoff, opt-out enforcement, timed contact and one reminder, operator takeover and multilingual assistance with redaction and rules fallback. | Verify outcomes against the sandbox, including timeouts, restarts and duplicate requests. No personal data in model logs. |
| 5. Evaluation and release | Evaluate the supplied conversations, measure recovery and costs, finish CSV exchange, verify hosted access and privacy, test deployment and rollback, finalize README, walkthrough and submission. | Publish verified results and links. Check the complete flow on a fresh device. Keep real contact disabled until security gates pass. |

## Review script

Use the current [README](../README.md) for the chat demo. Phase 4 adds sandbox verification. Phase 5 includes the final hosted review and submission. There are no further numbered phases.

Phase 4 implementation and simulator checks passed locally. Live sandbox verification remains open. See the [recovery desk instructions](../README.md#phase-4-recovery-desk).
