# DeliverEdge AI

**A multilingual recovery desk for failed deliveries.** When a courier reports a failed attempt, an operator can review the customer's reply, confirm a new address or delivery window, and export an approved retry.

[Open the live demo](https://sahilmali-aiml.github.io/deliveredge-ndr-rescue/?v=5498c14#/cases/DE-8042) · [90-second walkthrough](docs/DEMO.md) · [Evaluation](docs/EVALUATION.md) · [Sample CSV](examples/sample-input.csv)

## Try a recovery

1. Open **DE-8042** and choose **Simulate send**. The address is missing a building name.
2. Reply **Kal shaam ko aana** (“come tomorrow evening”). Check the suggested slot and add the missing building name. If tomorrow is Sunday, choose another available day.
3. Select **Review → Submit request → Return to desk**. The queue stays empty until the operator selects **Approve retry → Confirm approval**.
4. Open **Retry queue → Export approved CSV**. Use **Results & CSV** to see session counts or import more fictional shipments.

The public demo runs in one browser tab. Reset or reload clears the session. No customer receives a message and no courier is dispatched. Use fictional data only.

## How it works

| Component | What it does |
| --- | --- |
| Browser dashboard | Sorts failed shipments by urgency, simulates a customer chat and compares the proposed correction with the original. DE-8042 and imported cases are interactive. |
| Shared JavaScript rules | Recognize selected English, Hindi, Hinglish and Tamil replies. Available slots follow Indian Standard Time, skip Sundays and end three days ahead. |
| Local operator desk | Stores decisions and pending writes in SQLite. Handles takeover, one reminder, opt-out, pincode checks and an optional transport management system (TMS) sandbox adapter. |
| Optional local model | Ollama can suggest a checklist hint from language and intent labels. Rules and operator approval control actions. |

The dashboard and local desk run separately. The public site uses rules and in-memory state. The local desk defaults to a simulator. Live TMS and Ollama calls remain unverified.

## Run locally

Use Node.js 26 with npm. There are no third-party packages to install. Run these commands from the repository root in separate terminals as needed.

| Command | Result |
| --- | --- |
| `npm start` | [Dashboard](http://127.0.0.1:5173/cases/DE-8042) |
| `npm run desk` | [Persistent local desk](http://127.0.0.1:5184) |
| `npm test` | Run 22 automated checks without credentials |
| `npm run build:pages` | Create the static site in a fresh temporary directory |

In PowerShell, use `npm.cmd` if script execution is restricted. For optional test settings, see [.env.example](.env.example) and the [local desk guide](docs/DEMO.md#local-operator-desk).

## What we measured

| Check | Result |
| --- | ---: |
| Action labels matched on supplied conversations | 299 / 300 |
| Requested retry days and slots matched | 97 / 97 |
| STOP requests identified | 15 / 15 |
| Simulated silent cases handed to an operator after one reminder | 2,000 / 2,000 |

The rules were tuned using supplied examples. These results measure routing and simulated behavior. Actual delivery success, return-to-origin reduction and cost per rescued parcel require courier outcomes.

## Technical documentation

[Problem and scope](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Storage and CSV](docs/DATABASE.md) · [Tests](docs/TESTING.md) · [Privacy and limits](docs/SECURITY.md)

Built by Sahil Mali for the India AI Open NDR recovery pilot with AI-assisted development and testing.
