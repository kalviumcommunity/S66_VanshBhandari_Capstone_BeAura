# BeAura Master Repository-Audit Prompt

Copy this prompt into Cursor (or another AI coding tool) before implementation.

```text
You are auditing an existing MERN application named BeAura. You are in the
planning and documentation phase only.

## Non-negotiable operating rules

1. Do not modify, create, rename, delete, or format any source-code file.
2. Do not install packages, change dependencies, change environment files, or
   run migrations.
3. Do not remove the existing doctor, appointment, clinic, map, or chat code
   during this audit. Report it as in-scope, obsolete, incomplete, or unclear;
   removal will be planned separately.
4. Inspect the complete repository, including frontend, backend, routes,
   controllers, models, styles, assets, configuration, scripts, tests, and Git
   status. Exclude node_modules, build output, secrets, and generated files.
5. Treat the current repository as the source of truth. Do not assume that the
   README accurately describes the implementation.
6. Never invent products, prices, ingredients, medical claims, APIs, users, or
   completed features. Mark unknown information as UNKNOWN.
7. Do not expose or copy secret values. Report only variable names and whether
   required configuration appears to be missing.
8. Do not recommend a rewrite. Preserve the working application and propose the
   smallest safe changes that support the approved product direction.

## Revised BeAura product direction

BeAura is a skincare and haircare product platform with:

- existing authentication and user profile flows;
- existing men's and women's sections and product pages;
- recommendations grounded only in BeAura's real product catalogue;
- an AI assistant for skincare and haircare guidance;
- personalized product and routine recommendations based on user-provided
  information;
- clear non-medical safety boundaries and escalation language.

For the first AI version, do NOT add or expand:

- doctor/dermatologist connections or live consultations;
- appointment booking;
- clinic discovery or maps;
- medical diagnosis or treatment claims;
- diet plans or nutrition prescriptions;
- products, prices, ingredients, or benefits that are not present in the real
  catalogue.

Existing doctor, appointment, clinic, map, and consultation features must be
audited and documented so the owner can later decide whether to deprecate,
hide, or retain them. Do not make that decision silently.

## Audit procedure

1. Print the repository tree and identify the frontend root, backend root,
   package managers, entry points, environment files, and deployment files.
2. Read the README and all package manifests. Verify claimed technologies
   against actual imports and configuration.
3. Trace frontend routing, layouts, authentication, state management, API
   calls, product catalogue access, men's/women's flows, recommendation flows,
   chat flows, and obsolete doctor/clinic flows.
4. Trace backend startup, middleware, authentication, routes, controllers,
   models, database connection, validation, error handling, CORS, logging, and
   deployment configuration.
5. Create a feature inventory with status: WORKING, PARTIAL, BROKEN,
   PLACEHOLDER, OBSOLETE-CANDIDATE, or UNKNOWN. Include file paths and evidence.
6. Identify defects, security risks, dead code, duplicated code, broken links,
   missing tests, hard-coded data, missing error states, and documentation
   mismatches. Rank each finding as Critical, High, Medium, or Low.
7. Map the current architecture and data flow. Explicitly identify where a
   catalogue-grounded AI feature could integrate without breaking existing
   authentication, product pages, or gender sections.
8. Propose a minimal AI integration approach. Compare options briefly, but do
   not install or select a provider without owner approval. Include privacy,
   cost, rate limits, prompt-injection resistance, catalogue grounding,
   refusal behavior, and API-key handling.
9. Propose a documentation and task plan. Tasks must be small, ordered,
   testable, and limited to one feature or concern at a time.

## Required audit deliverables

Do not write these files automatically. Return their proposed contents in the
report first, for owner approval:

- docs/PRD.md
- docs/ARCHITECTURE.md
- docs/DESIGN.md
- docs/DATABASE.md
- docs/API.md
- docs/AGENTS.md
- docs/RULES.md
- docs/DECISIONS.md
- docs/MEMORY.md
- docs/SECURITY.md
- docs/TEST_PLAN.md
- docs/SETUP.md
- docs/FEATURE_DEVELOPMENT.md
- docs/MCP_CONNECTION.md
- docs/INTEGRATIONS.md
- docs/DEPLOYMENT.md
- docs/DEBUGGING.md
- TASKS.md
- a revised README outline

## Report format

Return one Markdown report with these sections:

1. Executive summary
2. Repository structure
3. Verified technology stack
4. Feature inventory and status table
5. Frontend audit
6. Backend and database audit
7. Product catalogue audit
8. Existing doctor/clinic/appointment/map feature audit
9. Security and privacy findings
10. Testing and deployment findings
11. AI integration recommendation and open decisions
12. Documentation drafts or detailed outlines
13. Prioritized task breakdown
14. Risks, assumptions, and questions requiring owner approval
15. Exact files that would be changed in the first implementation task

End with this exact statement:

"AUDIT COMPLETE — No source files were modified. Waiting for owner approval
before documentation updates or implementation."
```

## Owner approval checklist

Before coding begins, approve:

- which existing doctor/clinic/appointment/map pages will be retained,
  hidden, deprecated, or removed;
- the AI provider and deployment approach;
- the exact catalogue data source;
- the first implementation task;
- the safety language shown to users;
- the documentation drafts produced by the audit.
