# Automated checks

Run `npm test` at the repository root with Node 26. The test suite has no third-party dependencies and requires no pilot files or sandbox key. The [GitHub Actions workflow](../.github/workflows/tests.yml) runs the suite and builds the static bundle on pushes and pull requests to main.

| Suite | Passed locally | Coverage |
| --- | ---: | --- |
| [Dashboard](../frontend/dashboard.test.mjs) | 10 | Urgency, filters, panel bounds, local routes, approval, reset, conflict handling, languages and IST slots |
| [CSV and results](../frontend/exchange.test.mjs) | 4 | Preview, invalid and duplicate rows, confirmed import, refusal exclusion, formula checks and session counts |
| [Recovery desk](../backend/desk.test.mjs) | 8 | Pagination, reminders, takeover, restart, deduplication, opt-out, rate limits, model input isolation and HTTP approval |
| Total | 22 | Node 26.13.1 on Windows |

Follow the [walkthrough](DEMO.md) for the manual review. The hosted DE-8042 trial selected tomorrow evening for a Hinglish reply, showed zero retries before approval and one afterward. At 360 pixels the results dialog fit the viewport. Reload cleared the queue.

The tests use simulated upstream responses. They do not validate the external sandbox or live model. See [evaluation](EVALUATION.md) for the separate pilot dataset run.
