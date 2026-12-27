# Privacy and operating limits

## Safe demonstration

Use synthetic data only. The public dashboard simulates contact and keeps shipment data in the browser tab. Reset or reload clears all decisions, including opt-outs. CSV downloads remain on the user's device. Keep the supplied evaluation datasets and database files out of Git.

The CSV importer requires blank phone fields and checks size, columns, record count, IDs and deadlines. The exporter checks for formula prefixes and control characters. These checks cannot detect personal information entered into free-text fields.

## Local desk

- The server binds to loopback. It checks the Host header and checks the origin of form submissions. It has no operator login or tenant access controls.
- SQLite retains unencrypted shipment details and replies. Run the simulator only on a trusted machine with fictional records.
- A STOP reply locks cases with the same customer identifier or phone. Without a shared identifier, matching falls back to the shipment ID. Check pending opt-out writes on linked cases and retry failures.
- The optional Ollama request uses the intent and language categories. The prompt excludes the raw conversation, phone and address. Model output cannot perform actions.
- Store a sandbox key only in the server environment or an ignored `.env`. Never put credentials into browser code, demos, issue reports or screenshots. The public site cannot access the server configuration.

## Before a real pilot

Require authenticated and scoped operator access, verified customer sessions, persistent consent enforcement, retention and deletion policies, encrypted storage and a tested restore procedure. Verify pincode responses, duplicate prevention and reconciliation against the live sandbox. Monitor failed syncs and courier outcomes. Keep actual messaging, payment collection and production dispatch disabled until those controls are verified.
