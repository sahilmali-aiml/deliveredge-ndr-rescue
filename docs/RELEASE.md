# Release review · 27 December 2026

[Public dashboard](https://sahilmali-aiml.github.io/deliveredge-ndr-rescue/#/cases/DE-8042) · [Source](https://github.com/sahilmali-aiml/deliveredge-ndr-rescue)

## What to demonstrate in 90 seconds

1. Open DE-8042 and simulate contact. Send “Kal shaam ko aana”. Check the IST suggestion and confirm the address. If tomorrow is Sunday, choose a different available day.
2. Review and submit the request. Return to the desk, compare the original with the proposed delivery, approve and open **Retry queue**. Export one approved row.
3. Open **Results & CSV**. Download the template, select it, preview and import the valid shipment. Try a refusal with a reason. The approval count stays at one. Reimporting the template flags the duplicate.
4. Reset before another trial. STOP closes contact for that case in this session. All customer interactions here are simulated.

## Reproduce the checks

Run on Node 26 from the repository root. Pass the extracted Dellivery pilot pack v1.1 as a directory outside the repository.

~~~powershell
node --test frontend/*.test.mjs backend/*.test.mjs
node evaluate.mjs "PATH_TO_PILOT_PACK"
node frontend/build-pages.mjs
~~~

All 22 local tests passed. The evaluation reads customer turns in order and compares the inferred action against the gold label. STOP has priority. The latest recognized intent wins otherwise. Empty turns count as no reply. Timing uses a fixed Sunday, 27 December 2026 at 12:30 IST. The two following days are eligible for retries. The desk uses the current clock during an interactive demonstration.

| Conversation language | Action matches | Total |
| --- | ---: | ---: |
| English | 94 | 94 |
| Hindi | 69 | 69 |
| Hinglish | 87 | 88 |
| Tamil | 49 | 49 |
| Overall | 299 | 300 |

All 97 reschedule requests matched the requested day and slot. All 15 STOP examples matched. One of 18 off-topic requests missed the redirect. These results describe rules tuned on the supplied examples. They do not establish accuracy on unseen customers. The evaluation scores routing and retry timing. It does not score extraction of full addresses, payment completion, TMS acceptance or delivery. The interactive demo asks for structured confirmation.

In a separate in-memory SQLite run, all 2,000 supplied events received simulated initial contact at ingestion. Advancing the clock 30 minutes produced one reminder, then another 30 minutes transferred all 2,000 to an operator. This exercise assumes silence and measures time from ingestion. It cannot verify the 30-minute target from the actual failed attempt.

## Economics and limits

The dashboard reports approved retries divided by simulated contacts. In the two-case test one approval and one refusal yield 50% and exactly one export. No actual delivery was observed. Incremental paid API and messaging spend was ₹0. For a pilot, divide actual channel, compute and desk costs by confirmed rescued deliveries. For example, ₹800 for 100 confirmed rescues would be ₹8 each. The example excludes any claim of realized savings. The pilot targets for RTO, successful retries and resolution time require downstream outcomes.

The hosted site is a static demonstration. The separate local desk persists simulated decisions and optionally calls the sandbox. Live sandbox and Ollama calls remain unverified. Keep real data and contact disabled. Operator authentication, external shipment reconciliation, telephone consent controls and a production messaging channel remain release gates.

## Publishing and rollback

The build prints a new temporary directory. Publish only those assets to gh-pages. Keep main for source. Check the Pages workflow and open a fresh tab on the case link. Verify Results & CSV, a response and approval. If the release fails, revert its single commit on gh-pages, push the revert and check the previous dashboard. The previous static release is 3086d1f. A static rollback does not touch SQLite or undo sandbox writes.
