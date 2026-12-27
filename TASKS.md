# BeAura Task Plan

## Phase 0 — Audit and planning

- [x] TASK-001 Audit repository structure and current features
- [x] TASK-002 Define revised AI MVP scope
- [x] TASK-003 Create core planning documentation
- [x] TASK-004 Choose real brands, INR and simulated checkout. See [catalogue plan](docs/DATABASE.md).
- [x] TASK-005 Decide to remove doctor consultations, booking, clinic discovery and maps. Plan below.

## TASK-005 completed work

- [x] 005A Fix the existing syntax error in backend/controllers/userController.js at line 37. Check syntax and test profile updates separately from removal.
- [x] 005B Remove booking and clinic links, consultation actions and promises from both dashboards, ProfileModal, About, Services, Products and ProductDetails. Keep shop and profile access.
- [x] 005C Remove the Booking, ClinicFinder and clinical Chat pages and imports in client/vite-project/src/App.jsx. Redirect old /booking, /clinic and /chat links to the home page. Keep the future AI assistant separate.
- [x] 005D Unmount /api/appointments from backend/server.js and retire appointmentRoutes.js and appointmentController.js. Verified startup with mocked MongoDB.
- [x] 005E Remove appointment population and references from userController.js and models/users.js, retire models/appointment.js and explicitly exclude legacy fields from profile responses. Preserve stored data.
- [x] 005F Review DoctorConsultation, ConsultationChat and ClinicFinder prototypes in page_designs and pages_gen. Verify removal using [test plan](docs/TEST_PLAN.md).

## Phase 1 — Safe foundation

- [x] TASK-006 Add backend and frontend environment examples and local secret setup
- [x] TASK-007 Require secure JWT configuration and harden profile authorization, login and recovery
- [x] TASK-007A Test authentication with mocked persistence and email
- [ ] TASK-007B Verify preview database, sender, recovery delivery and proxy limits before launch
- [x] TASK-008 Validate JSON requests and profile updates and standardize safe API errors
- [x] TASK-009 Cover the demo recommendation API, empty matches and invalid requests
- [x] TASK-009A Resolve all 11 frontend lint errors and verify the production build

## Catalogue and demo shopping before AI

- [x] C1 Research nine variants with dated official sources and [ingredient coverage](docs/CATALOGUE_RESEARCH.md).
- [ ] C1 follow-up — source full B2/B3 labels and resolve H3 stock before activating those records.
- [x] C2 Seed reviewed products in MongoDB and test list, detail and recommendation APIs.
- [x] C3 Connect shop, details and Services. Test stale IDs and both dashboards.
- [x] C4 Implement cart review, quantity controls, server revalidation and simulated confirmation.

## Phase 2 — AI vertical slice

- [x] TASK-010 Build and test Ask BeAura AI preview on both dashboards
- [x] TASK-011 Research provider, select OpenAI Responses API with GPT-6 Luna, add the authenticated catalogue-grounded endpoint, connect both dashboard chats, test and document. See [provider decision](docs/DECISIONS.md#adr-006--openai-responses-api-for-the-chat-mvp).
- [x] TASK-012 Extract skin type, hair type, concern tags and INR budget from Ask BeAura conversation history.
- [x] TASK-013 Filter approved chat recommendations by extracted types and concern tags and enforce the combined INR budget.
- [x] TASK-014 Show verified product details, catalogue match reasons and product links on both dashboards.
- [x] TASK-015 Show personalized skincare and haircare routines and everyday care tips.
- [x] TASK-016 Add medical refusals, cooldown, loading and recoverable error states to both dashboards.

## Phase 3 — Verification and release

- [x] TASK-017 Review the implemented MVP against the docs and resolve local gaps. See [implementation review](docs/IMPLEMENTATION_REVIEW.md).
- [x] TASK-018 Pass lint, build, backend API tests and responsive Chrome QA for both dashboards, chat, shop and demo checkout.
- [ ] TASK-019 Deploy and test the live preview. Blocked on hosting access and preview configuration.
- [x] TASK-020 Complete the local security and code review, apply fixes, and document hosted release checks.
- [x] TASK-021 Update README, MEMORY, decisions, and deployment documentation.
- [x] TASK-022 Document the production rollout, monitoring and rollback plan.
