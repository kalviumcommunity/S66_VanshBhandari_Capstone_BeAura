# Architecture Decisions

## ADR-001: Extend the existing MERN application

Status: Approved. BeAura already uses React/Vite, Express, MongoDB, and JWT. The AI feature will be added without a rewrite.

## ADR-002: Catalogue data is authoritative

Status: Approved. The AI may explain and rank retrieved BeAura products, but it may not create product facts.

## ADR-003: Defer complex retrieval infrastructure

Status: Proposed. Do not add Python, ChromaDB, LangChain, or embeddings until the catalogue and initial AI flow demonstrate a real need.

## ADR-004 — Real brands and simulated checkout

Approved choices 1B, 2A and 3A. Replace demo records with verified products from existing brands. Use Indian rupees throughout. Simulate checkout without collecting payment credentials, charging users or sending orders.

## ADR-005 — Retire clinical services

Removed under TASK-005 because BeAura has no participating doctor network. Retired consultations, appointments, clinic discovery and maps. Keep non-medical AI guidance separate. Existing database records remain untouched.

## ADR-006 — OpenAI Responses API for the chat MVP

Status: Approved for the TASK-011 vertical slice. OpenAI Responses API with `gpt-6-luna` is the default. The repository already had a small server-side Responses API experiment, and the selected model supports structured outputs at published input/output rates of $0.10/$0.50 per million tokens. Claude Haiku 5.5 also supports structured output at a similar published token price, and Gemini offers JSON-schema structured output. Provider choice here is based on lowest implementation change and existing code, not a claim that OpenAI has the best answer quality. No head-to-head quality evaluation has been run. OpenAI describes GPT-6 Luna as an efficient model for focused, high-volume tasks. [Model details](https://platform.openai.com/docs/models/gpt-6-luna), [structured outputs](https://platform.openai.com/docs/guides/structured-outputs), [Claude pricing](https://docs.anthropic.com/en/docs/about-claude/pricing).

Gemini and Claude also document JSON-schema structured outputs, so neither is ruled out on capability. [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output), [Claude structured outputs](https://docs.anthropic.com/en/docs/build-with-claude/structured-outputs). Revisit the provider if live evaluation shows better answer quality, data controls, availability, or total cost elsewhere. Do not send user messages until consent is collected. `store:false` and no BeAura conversation storage are not a guarantee of zero provider-side retention; review current provider settings and terms before production. Keep the provider integration isolated for a later migration.

## ADR-007 — Explicit hosted API origins

Hosted frontend builds require an explicit environment-specific HTTPS API origin. Preview and production use separate settings, credentials and database names. Verify the pair in preview before production rollout. See the [release plan](DEPLOYMENT.md).
