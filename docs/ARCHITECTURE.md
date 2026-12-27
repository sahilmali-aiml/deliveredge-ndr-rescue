# Architecture | Local demo to hosted pilot

## Decision record

The five rounds settled the operator journey, hybrid design, customer actions, approval gate, communication modes and delivery order. This is a proposed implementation of those decisions. No framework, hosting provider or model has been installed for this project.

| Layer | Proposed choice | Responsibility |
| --- | --- | --- |
| Client | React, TypeScript, Vite and CSS variables | Responsive interface and presentation state |
| API | Python, FastAPI and Pydantic | Validate requests, enforce access and return typed results |
| Domain | Plain Python services | Decide legal transitions and enforce approval |
| Data | SQLite locally, versioned SQL migrations | Persist cases, replies, events and queue entries |
| Assistance | Local Ollama adapter plus deterministic rules | Provide suggestions without authority to write |
| Checks | pytest, Vitest and Playwright | Domain, component and browser scenarios |

Start with a single application and one database. A browser fixture can stand in for the API during phases 1–2. Once persistence begins, use the server as the only authority. Keep hosting and live storage undecided until cost, durability and access controls are verified.

## End-to-end flow

1. Operator opens a fixture or confirms an import. The service validates the record and stores a failed case.
2. The UI loads cases ordered by deadline. Assistance receives only minimal case fields and returns suggested text.
3. The operator initiates a simulation or prepares a live link. A customer submits a request through a restricted endpoint.
4. The service records the response and increments the case version. Review shows original and requested values.
5. Approval writes the decision, queue snapshot and event in one transaction. Export reads committed approved snapshots.

## Proposed API surface

| Method and path | Boundary |
| --- | --- |
| GET /api/cases and GET /api/cases/{id} | Operator scope and pagination |
| POST /api/imports/preview and /api/imports/confirm | Validate then commit selected rows from the same preview |
| POST /api/cases/{id}/suggest | Advisory result only |
| POST /api/cases/{id}/links | Issue or replace one live invitation |
| POST /api/resolve/exchange and /api/resolve/reply | Restricted customer session, no case listing |
| POST /api/cases/{id}/decision | Expected version, action, reviewed fields and request key |
| GET /api/retries and POST /api/retries/export | Operator list and audited CSV export |

## Proposed file layout

Create these only when a phase uses them. This is a map, not an instruction to generate placeholders.

~~~text
DeliverEdge AI/
  DeliverEdge-Review.html       original visual reference
  docs/                        planning set
  frontend/
    src/
      main.tsx                 entry and routes
      styles/tokens.css        theme variables
      components/              shared accessible controls
      features/                cases, resolve, imports, retries
      api/client.ts            transport and error mapping
  backend/
    app/
      main.py                  application assembly
      routes/                  HTTP adapters
      domain/decisions.py      transition rules
      services/                imports, communication, assistance
      storage/                 repositories and transactions
    migrations/                ordered SQL changes
    tests/                     service and API checks
  fixtures/                    synthetic CSV and demo records
  e2e/                         browser journeys
~~~

## Operating model

Serve the demo on loopback with synthetic data. Keep model access on the backend. In a hosted pilot use HTTPS and isolated pilot storage. A remote host cannot assume access to the developer’s laptop model. Use the rules fallback if no approved free model is available. See [DATABASE.md](DATABASE.md) and [SECURITY.md](SECURITY.md).
