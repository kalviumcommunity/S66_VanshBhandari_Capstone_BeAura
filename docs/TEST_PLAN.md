# BeAura Test Plan

## Authentication verification

Run `npm test` in backend. Node tests mock Mongoose and email transport. Coverage includes configuration rejection, registration, password comparison, expired JWTs, cross-user denial, recovery availability, generic responses, expiry, replay, session invalidation and recovery throttling.

Frontend build passed. Chrome smoke checks used simulated API responses for login, both dashboards at 375/768/1440 px, expired session, logout, recovery submission and reset redirect. Cart and old redirects also passed. Live Atlas, real email, proxy limits and deployment remain unverified.

## TASK-008 and TASK-009 results

- Run `npm test` in backend. All 14 tests passed. The recommendation suite uses a real local Express listener and the demo array. Database connections and outbound email are mocked.
- Verify exact IDs and counts for unfiltered, normalized, combined, face-only and unmatched filters. Reject malformed input, unknown keys, invalid profile updates and oversized bodies. Check that internal errors never echo exception details.
- Run `npm run lint` and `npm run build` in client/vite-project. Both passed with the existing ESLint rules.
- Chrome smoke checks above passed again. With malformed cached user JSON and a token, About, Services, Products and ProductDetails rendered without a logout action or page errors.

## TASK-005 verification record

Backend npm test passed with mocked MongoDB. Vite build passed. Chrome smoke checks passed for redirects, simulated login, both dashboards and profile dialogs, About, Services, shop and details at 375, 768 and 1440 px. Cart reload and logout passed. External imagery and live authentication were outside the smoke test. ESLint reported 13 remaining errors, down from 19, including React effects, unused code and a generated page parse error.

## C4 checkout verification

26 offline and 27 disposable MongoDB tests passed. Covered quantity limits, duplicate IDs, injected prices, stale items and price changes. Frontend lint and build passed.

Chrome smoke tests used the production build, local Express routes and disposable MongoDB. At 375, 768 and 1440 px add an item, increase quantity, review, edit, decrease, review again and confirm. Verify the receipt and empty cart. Also checked removal, retry after 503, concurrent cart changes, stock withdrawal and a price change from ₹187 to ₹190.01 requiring reconfirmation. Hosted checkout remains untested.

## C3 verification

Chrome passed at 375, 768 and 1440 px against local Express routes reading Atlas. Tested both dashboard links with simulated sessions, six active products, Services, filters, detail links, INR totals, persistence, stale carts, disabled IDs and retry. Tailwind was loaded separately for styled checks. Hosted deployment remains untested.

## Existing flows

- Signup, login, logout, password reset, and protected profile access.
- Product listing, product details, filtering, and cart persistence.
- Men's and women's dashboard navigation.

## TASK-005 removal

- Check both dashboards, profile dialogs, shop and mobile navigation for stale links. Open /chat, /booking and /clinic directly and expect a safe redirect home.
- Verify the API starts and the former booking POST and appointment GET return 404. Test profile read and update with a legacy fixture. No appointment fields should be returned or stored records deleted.
- Retest login, logout, shop, product details and cart after removal.

## Catalogue and simulated checkout

C2 passed 23 offline tests and 24 with disposable MongoDB. For integration tests expose mongodb-memory-server-core via NODE_PATH and set LOCAL_MONGOD to the mongod executable before running npm test in backend. Coverage includes unique IDs, repeat seeding, disabled variants, manual edits and conflicts.

- Use the [C1 snapshot](CATALOGUE_RESEARCH.md) as a fixed fixture. S1 + S2 + H1 must total 73,800 paise. Check the budget at and one rupee below that threshold.
- Exclude partial ingredient lists from ingredient-restricted results and keep unresolved availability out of purchasable suggestions.

- Compare the same variant across both dashboards, shop, details, AI and cart. Verify INR formatting, quantities and totals in paise.
- Unknown IDs must never display the first product. Reject stale cart entries and confirm changed prices before checkout.
- Confirm the demo flow clearly indicates no charge or fulfilment, collects no payment credentials and sends no real order.

## TASK-010 preview checks

Chrome checks passed on both dashboards at 375, 768 and 1440 px with a simulated profile and disposable MongoDB catalogue. Verified blank-send prevention, Enter, Shift+Enter, Escape, reset, draft preservation, empty category, retry after 503 without duplicate turns, section links and product navigation. Checked that the test message stayed out of network requests. Lint, Vite build and 27 backend tests passed. Physical mobile keyboards, screen readers and hosted deployment remain untested.

## TASK-011 provider endpoint checks

`npm test` passed 28 tests, including a disposable-MongoDB AI endpoint test with a mocked OpenAI Responses API. Verified missing authentication, consent and audience validation, contact-number rejection, disabled-provider 503, server-side bearer key use, `store:false`, model selection, approved product payload, catalogue-backed product card fields, disclaimer, no key in the serialized request body, and rejection of a model-selected ID outside the supplied catalogue. No live provider request or paid inference was made. Frontend ESLint and Vite production build passed. Manual browser behavior after wiring the consent checkbox is part of TASK-018 QA.

A Chromium smoke check at 375px also passed for both dashboard sections: chat opens, send stays disabled until consent, successful mocked response renders, and the request carries the correct men/women audience. See TASK-018 for the subsequent responsive and keyboard checks.

## TASK-012 profile extraction checks

The backend suite passed 28 tests with mocked persistence and 29 with disposable MongoDB. Frontend lint and build passed. Chrome smoke checks at 375 px passed on both dashboards for follow-up context, long-reply truncation and New chat clearing prior context.

Run `npm test` in backend. Fixtures verify all four profile fields, missing preferences, zero and invalid budgets, unsupported or duplicate concerns, and a multi-turn request with a corrected skin type and budget. The provider mock verifies the structured schema, message order and endpoint response. It does not measure how accurately OpenAI extracts preferences from real conversation. For live QA, use a synthetic chat with a correction, a cleared preference, and a foreign-currency budget. Verify the returned profile and check that no account preferences change.

## AI MVP

TASK-013 passed 29 offline backend tests and 30 with disposable MongoDB. The selection tests cover dry skin, all-hair-type tags, multiple concerns, mixed skin and hair preferences, exact combined budgets, a one-paise shortfall, zero, no matches and the three-card cap. Authenticated chat tests use a mocked provider and verify a corrected profile, filtered cards, INR total, empty results and clarification replies. Frontend lint and production build passed.

- Chat accepts a normal skincare/haircare request.
- Missing profile details produce a useful follow-up question.
- Recommendations are a subset of the approved catalogue.
- Prices and product links match catalogue data.
- Budget constraints are respected when possible.
- No-product-match response does not invent a product.
- Medical/diagnostic request receives safe limitation language.
- Loading, error, retry, empty, and rate-limit states work.
- Unauthenticated and unauthorized requests are rejected as designed.

## TASK-014 recommendation cards

All 30 backend tests passed with disposable MongoDB and a mocked AI provider. API assertions cover skin type and hair type matches, matched concerns, and catalogue prices. Frontend lint and build passed. Chrome smoke checks with mocked API responses verified brand, name, pack size, INR price, match explanation and detail navigation on both dashboards at 375, 768 and 1440 px.

## TASK-015 routines and lifestyle tips

All 31 backend tests passed with disposable MongoDB and a mocked provider. Tests verify step order, budget-filtered product IDs, profile-aware headings, a frizz tip and empty routines for clarification, no matches and beard-care-only results. Frontend lint and production build passed. Chrome at 375 px verified both routine sections, everyday tips and card links on both dashboards using mocked responses.

## TASK-016 safety and recovery

All 31 backend tests passed with disposable MongoDB and a mocked provider. The tests verify that a medical flag suppresses model text, products and routines, provider refusal text stays private, and the eleventh request returns 429 with matching retry timing without another provider call. Frontend lint and build passed. Chrome checks at 375 px on both dashboards verified loading, cooldown, timeout and retry without duplicate turns, a medical refusal without cards, editing a rejected message and the sign-in link.

## TASK-017 implementation review

See the [implementation review](IMPLEMENTATION_REVIEW.md) for the local regression results and remaining hosted checks.

## TASK-018 responsive release checks

Frontend ESLint and the Vite production build passed. All 31 backend tests passed with disposable MongoDB and a mocked AI provider.

The production build passed six Chrome runs across both dashboards at 375 × 667, 768 × 900 and 1440 × 900. The browser used fixture API responses. Checks covered mobile dashboard switching, chat consent, Enter to send, recommendation rendering, Escape and restored launcher focus, shop audience and category filters, product detail navigation, cart quantity changes, checkout recovery after a 503, price change reconfirmation, and cart clearing after demo confirmation. Viewport bounds and page exceptions were checked. QA added the mobile dashboard links and fixed chat focus restoration.

Physical devices, screen readers, live provider behavior and hosted deployment remain outside this run.

## Quality gates

- Frontend lint passes.
- Frontend production build passes.
- Backend starts with documented environment variables.
- Relevant API tests pass.
- Manual responsive checks at 375px, 768px, and 1440px.
