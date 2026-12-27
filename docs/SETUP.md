# Local setup

Use Node 24 and npm. Install dependencies in backend and client/vite-project separately. Preserve existing configuration files.

## Backend

1. For a fresh installation copy backend/.env.example to backend/.env. Set MONGO_URI to an isolated development database. The default port is 5000.
2. In backend run `npm run setup:secret` once to create a random signing secret in ignored .env.local. It will never overwrite an existing file. Skip this if JWT_SECRET is already configured. Use separate random secrets per environment.
3. Set CLIENT_ORIGIN to the full browser origin without a trailing slash. Local default is http://localhost:3000, matching Vite. Run `npm test` and `npm start`.
4. Recovery is optional. To enable it set RESEND_API_KEY and RESET_FROM for a verified sender. Confirm the frontend origin and use a test inbox before rollout. Without both settings the recovery request returns 503. No email is sent during tests.

## Ask BeAura AI

The backend example leaves AI disabled. To enable the chat for local development using Google's free Gemini API tier, create a key in Google AI Studio and set in `backend/.env` or ignored `backend/.env.local`:

```env
AI_ENABLED=true
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Alternatively, you can use OpenAI by setting `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and `OPENAI_MODEL=gpt-4o-mini`. Restart the backend after changing env settings. Never add provider keys to frontend environment files, source control, screenshots, or chat. Without a configured key the UI remains usable but the API responds with an unavailable message. Tests use a mocked provider and do not require a key or make paid calls.

Chat messages are sent to OpenAI only after the user checks the consent box. BeAura does not store conversation history. The request uses the Responses API with `store:false`; provider-side retention and account data controls are governed by the provider's current terms. Ask users not to include contact details, credentials, or sensitive health information.

## Development catalogue

Run `npm run seed:products` in backend against an authorized development cluster. Inserts missing records in beaura_dev.products and preserves edits. Production requires a separate PRODUCT_DB_NAME. Account storage remains on MONGO_URI.

## Browser

Copy client/vite-project/.env.example to .env.local in that folder if overriding VITE_API_URL. This public API origin must omit /api and the trailing slash. Never place credentials in Vite variables. Run `npm run dev`. Restart Vite after configuration changes.

## Production

For an isolated hosted test, see [preview deployment](DEPLOYMENT.md).

Set NODE_ENV=production, MONGO_URI, JWT_SECRET and HTTPS CLIENT_ORIGIN in server hosting settings. Supply VITE_API_URL at frontend build time. Production ignores backend/.env.local. Restart all API instances together after key rotation. Existing sessions and old demo reset links require a fresh login or recovery request.

Set `AI_ENABLED=true`, `OPENAI_API_KEY`, and `OPENAI_MODEL` in the backend hosting environment to enable chat. Configure provider spend limits and monitor usage before making the endpoint public. The current chat limiter is in process and must be replaced with a shared limiter for multiple API instances.

Before enabling recovery, confirm the host supports email work after an HTTP response or move delivery to a durable queue. Verify real database connectivity, email delivery and origin settings in preview.

## Razorpay payments

Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` only in `backend/.env` or ignored `backend/.env.local` (and server hosting settings for production). Never place `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` in frontend environment variables or source control. Without Razorpay keys configured, payment endpoints return `503` while `POST /api/checkout/preview` demo checkout remains available.

## Google Sign-In

Create a Web Application OAuth Client ID in Google Cloud Console with your frontend origin(s) (e.g. `http://localhost:3000`, `http://localhost:5173`, and your HTTPS Vercel origin) under **Authorized JavaScript origins**. Set `GOOGLE_CLIENT_ID` in `backend/.env.local` (or hosting env) and `VITE_GOOGLE_CLIENT_ID` in `client/vite-project/.env.local` (or Vercel build env).
