# Walkthrough

[Launch the hosted dashboard](https://sahilmali-aiml.github.io/deliveredge-ndr-rescue/?v=5498c14#/cases/DE-8042) in a new tab. No account, API key or installation is required. Use fictional information throughout.

## 90-second demonstration

| Time | Show | Explain |
| --- | --- | --- |
| 0–15 s | Open DE-8042. Look at the attempt count, missing building name and deadline. | The queue puts overdue shipments first. |
| 15–30 s | Choose **Simulate send**, then **Kal shaam ko aana** and **Send reply**. | The rules suggest tomorrow evening in IST. If the day is Sunday, select an available alternative. |
| 30–45 s | Enter **402, B Wing, Maple Heights, Garden Road, Thane** and **Use gate A**. Choose **Review**, then **Submit request**. | The customer confirms the structured fields. Text alone cannot book a retry. |
| 45–60 s | **Return to desk**. Compare the two addresses. Point to the empty retry queue. | The operator has the final decision. |
| 60–75 s | Choose **Approve retry**, **Confirm approval**, **Retry queue**, then **Export approved CSV**. | One approval produces one row. This is a handoff to a coordinator. |
| 75–90 s | Open **Results & CSV**. Show one simulated contact, reply and approval. | The approval rate counts decisions. Delivery requires later courier confirmation. |

## Practice with a second shipment

1. Save [sample-input.csv](../examples/sample-input.csv) using GitHub's **Download raw file** button. Alternatively choose **Download template** in the application for one example with a fresh deadline.
2. Open **Results & CSV** and select the file. On a fresh session the four-row example previews four valid records. Select **Import valid rows**. Fixed example dates can appear overdue.
3. Simulate contact for DE-9201. Use **Refuse delivery** with the reason “Ordered twice”. Submit and return to the desk. The first approved retry remains the only export. The approval rate is now 50% if you completed the first example.
4. Import the same file again to see duplicate detection. On another case, try **STOP** or **Call me first**. Reset the demo to clear the session.

## Local operator desk

Run `npm run desk` from the repository root with Node 26. Open [the local desk](http://127.0.0.1:5184) and keep the terminal open. For a no-install-command alternative use `node backend/server.mjs`.

Use a waiting shipment, enter “confirm delivery”, **House 12, Demo Road**, **Mumbai** and **400001**, and select an available slot. The simulator accepts that one pincode. Review and approve. Refresh to show the saved decision. Try **Take over** on a second case. Approval here has no effect on the hosted tab.

For optional sandbox testing only, copy [.env.example](../.env.example) to an ignored `.env` and set a dedicated test key privately. Run `node --env-file=.env backend/server.mjs`. A key enables sandbox writes. Leave it empty for interviews. A configured `LOCAL_MODEL` enables optional Ollama hints. Neither live integration was verified.

## Common questions

- **Why rules?** They give predictable decisions for known phrases and work offline. Unclear replies need review. Unseen phrasing can still be misclassified.
- **How are duplicate writes handled?** The browser keeps one snapshot per shipment. The local desk persists each operation and reuses its request ID on retry.
- **How would you measure impact?** Join approved retries to confirmed courier outcomes, compare RTO against a baseline and divide operating cost by confirmed rescues.
- **What comes next?** Verify a test tenant, reconcile external statuses and add authenticated access, durable consent and a monitored messaging channel before a real pilot.
