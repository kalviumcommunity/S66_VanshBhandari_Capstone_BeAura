# Project Memory

TASK-017 completed the local implementation review. Both dashboards offer consent-based Ask BeAura chat with approved catalogue cards, a combined INR budget, routines and safety replies. The shop supports a simulated checkout. Account preferences and the temporary chat profile remain separate.

TASK-018 passed local responsive QA. TASK-019 is blocked on hosting access and preview configuration. The [release runbook](DEPLOYMENT.md) covers environment isolation, acceptance checks, rollout, monitoring and rollback. The [security notes](SECURITY.md) record the review and open release issues. Live AI checks require a configured provider key. Rotate the previously exposed MongoDB password before deployment.
