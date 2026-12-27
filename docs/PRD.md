# Problem and scope

A non-delivery report (NDR) records a failed courier attempt. A missing landmark, unavailable customer or cash-on-delivery issue can turn into a return to origin (RTO) if a desk cannot act quickly. The supplied pilot brief estimates ₹150–200 in two-way freight per return.

## Who needs what?

- **Operator** — find urgent shipments, review the reason, inspect the requested change and decide whether to approve a retry.
- **Customer** — correct an address, request a service window, ask for help, decline a parcel or stop messages.
- **Coordinator** — receive a CSV containing only approved retries, with the reviewed address and slot.

## Boundaries

The [public demo](DEMO.md) simulates both sides in one tab. The separate local desk exercises persistence, a reminder timer, human takeover and optional sandbox operations. Neither sends real WhatsApp messages or collects money. A retry request does not guarantee a slot.

The brief targets contact within 30 minutes of a failed attempt, a four-week RTO rate below 24% from 31%, retry success above 70% and median resolution under two hours. These remain pilot goals. The [offline evaluation](EVALUATION.md) measures a narrower set of behaviors.
