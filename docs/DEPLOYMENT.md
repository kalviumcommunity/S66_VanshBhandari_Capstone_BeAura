# BeAura preview deployment

Use the Vercel projects for the frontend and backend with roots `client/vite-project` and `backend`. Confirm project ownership and preview access before linking. Deploy to the Preview target and use stable preview aliases for the two origins so a redeploy does not break the frontend API URL or backend CORS. See the [Vercel CLI deployment guide](https://vercel.com/docs/cli/deploying-from-cli).

## Preview settings

| Project | Preview environment variables |
| --- | --- |
| Frontend | `VITE_API_URL` set to the HTTPS backend preview origin without a trailing slash or `/api`. Vite reads this during the build. |
| Backend | `CLIENT_ORIGIN` set to the exact HTTPS frontend preview origin. Set a dedicated `JWT_SECRET`, an authorized `MONGO_URI` naming the preview account database, and `PRODUCT_DB_NAME` naming the seeded preview catalogue. |
| Backend AI | Set `AI_ENABLED=true`, `OPENAI_API_KEY`, and `OPENAI_MODEL` in the preview environment to exercise live chat. |

Use an isolated preview MongoDB environment. Provision the reviewed catalogue there before QA. A hosted backend running in production mode requires a catalogue database name other than `beaura_dev`. The existing seed command is restricted to development, so a hosted preview catalogue needs an intentional import of the reviewed fixtures into its own database. Add all secrets in the hosting settings. Local environment files are excluded from CLI uploads.

Check the backend preview from the browser before signing in. If deployment protection blocks cross-origin API requests, use an approved preview access configuration. Keep test accounts and test data in preview.

## Live acceptance checks

1. Open the backend root and catalogue endpoints, then confirm the frontend can fetch the catalogue. Reload a deep link to check SPA routing.
2. Sign in with a preview test account and open both dashboards at narrow and desktop widths. Check profile loading, section switching, and shop links.
3. Consent to Ask BeAura and send synthetic shopping requests. Verify a recommendation, a follow-up budget change, product details, a medical refusal, and an ingredient restriction reply. Record live provider failures separately from UI behavior.
4. Add a product, change quantity, review the cart and confirm the demo order. Compare INR totals and check that the cart clears and the receipt explains the simulation.
5. Record both preview URLs and the results below. Keep TASK-019 open until deployment and live QA are verified.

## TASK-019 status

No preview URL is available. The CLI reports that it is logged out and no projects are linked. Vercel's anonymous temporary deployment targets Production and does not provide the intended authenticated Preview environment. Isolated MongoDB and live AI settings remain unverified. See the [Vercel temporary deployment behavior](https://vercel.com/docs/cli/deploy#temporary) and the [local Chrome results](TEST_PLAN.md).

## Production release plan

1. Record the release revision, approved catalogue snapshot, both preview URLs and the completed live acceptance checks. Verify preview authentication, recovery delivery if enabled, and AI behavior with synthetic prompts.
2. Use separate production database credentials, account and catalogue databases, JWT secret, and provider project credentials. Rotate the previously exposed database credential. Verify that the API connects with the database permissions it needs and that only reviewed variants are active. Keep recovery disabled until delivery is verified on the host.
3. Verify shared rate limits for auth and chat behind the hosting proxy and provider spend controls. Apply the production environment settings independently of preview. Build with the production API origin and configure the backend for the exact production frontend origin.
4. Deploy backend and frontend versions that have passed preview together. Record their deployment IDs and the previous known-good pair before routing production traffic. Smoke-test sign-in, both dashboards, catalogue, Ask BeAura and simulated checkout with a dedicated account.

## Monitoring and rollback

| Check | Signal and response |
| --- | --- |
| API readiness | Poll `GET /healthz` once per minute. Three consecutive failures trigger an investigation of host, runtime and database logs. This endpoint reports the MongoDB connection state. Use `GET /api/products` as a separate smoke check for catalogue access. |
| API quality | Review route status and duration in [Vercel Runtime Logs](https://vercel.com/docs/logs/runtime). Investigate sustained 5xx, checkout verification failures and chat timeouts. Monitor 429s separately from 5xx. |
| AI quality and spend | Review provider usage and refusal samples from synthetic QA. Disable chat via `AI_ENABLED=false` and redeploy the backend if spending or safety exceeds expectations. |
| Privacy | Log status, route, timing and deployment ID. Exclude request bodies, chat text, bearer tokens, database URIs and recovery links. |

The release operator owns the checks during rollout and reviews the same signals during the first day. If sign-in, catalogue or checkout breaks after a release, restore the recorded known-good frontend and backend pair. Check whether environment changes need separate reversal, keep any rotated secrets current, and rerun the smoke tests. Preserve database records while diagnosing the release.

Production release and alert setup are pending hosted QA. This plan records the checks and rollback procedure.
