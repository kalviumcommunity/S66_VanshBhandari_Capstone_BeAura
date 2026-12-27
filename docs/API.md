# BeAura API

POST and PUT requests use an application/json object with a 16 KiB limit. Error responses contain a human-readable `message`. Handle errors by HTTP status. Malformed requests return 400, missing or expired credentials 401, forbidden profiles 403, missing routes or records 404, duplicate signup 409, oversized bodies 413, unsupported media 415 and throttled authentication 429. Unexpected errors return a generic 500.

## GET /healthz

Returns `200 {"status":"ready"}` when Mongoose reports a connected state or `503 {"status":"unavailable"}` otherwise. Responses use `Cache-Control: no-store`. Use a separate catalogue probe to verify that products can be read.

## GET /api/products

Public list of active, listed, full-declaration INR variants. Returns `{count, products}`. Example request `/api/products?category=skincare&audience=women&budgetPaise=25400`. This ceiling applies to each item. Sort order is ascending price then productId. Repeated or unknown query keys return 400.

## GET /api/products/:id

Returns one product by positive integer productId. Invalid syntax returns 400. Inactive, unknown and legacy demo IDs return 404. The storefront shows unavailable for retired IDs.

## POST /api/recommend

Send a JSON object. Results must also have recommendationApproved enabled. An empty object requests all eligible general care items. Beard care requires an explicit beardcare category. The response contains count, recommendations, totalPaise and currency. No match produces an empty array with zero total.

| Common filter | Values |
| --- | --- |
| category | skincare, haircare, beardcare |
| audience | men, women |
| skinType | dry, oily, sensitive, combination, normal |
| hairType | dry, normal, oily, curly, straight, wavy, coily |
| concern | Single exact tag such as frizz or oiliness |
| faceType | Legacy oval, round, square, heart, diamond. No verified face tags. Alone returns no matches. Ignored when skin or hair is specified. |
| budgetPaise | Nonnegative integer. JSON requests must use a number. |

Text is trimmed and lowercased. Skin and hair matches are combined as alternatives. Other filters narrow those results. A hairTypes value of all matches any supported hair preference.

Recommendations also accept `excludeIngredients`, up to 25 nonempty strings of up to 120 characters. Matching is case-insensitive substring search on declared names only. It cannot resolve synonyms, undisclosed components or allergies. Age labels are metadata, with no age screening. Results are shopping candidates only.

For recommendations budgetPaise caps the combined cost of one unit per result, cheapest first. Example `{"budgetPaise":73800}` yields IDs 104, 101, 102 with the initial seed. No currency conversion, shipping, discounts or clinical ranking is applied.

## POST /api/checkout/preview

Public read-only request for review and confirmation. Send `{"items":[{"productId":101,"count":2},{"productId":104,"count":1}]}`. Accepts 1–100 distinct positive integer IDs and integer counts of 1–99. Extra fields including prices return 400.

Success returns currency INR, totalPaise and items in request order with pack details, count, pricePaise and linePaise. The seed example totals 69500 paise. Any unavailable ID returns 409 with message and unavailable IDs instead of a partial quote. Responses use no-store.

## POST /api/ai/chat

Requires a current bearer session. The JSON body is `{ "audience": "men" | "women", "consent": true, "messages": [{"role":"user"|"assistant","content":"…"}] }`. Send 1–12 recent messages, each 1–500 characters, ending with a user message. Contact details, credentials, unknown fields and unsupported audience values are rejected. The API accepts consent per request and does not persist chat history.

The endpoint returns 503 while `AI_ENABLED` is not `true` or `OPENAI_API_KEY` is absent. It provides only active, listed, full-ingredient, recommendation-approved products to the provider. The model returns an answer and product IDs; the backend rejects IDs outside that exact candidate set and builds product cards from catalogue records. It never accepts model-written prices or product facts. Success includes `answer`, `products`, and a non-medical `disclaimer`. Provider errors return a generic 502; a ten-second timeout returns 504. Per-process limits are 10 requests per user and 60 total per minute; multi-instance hosting requires a shared limiter. Responses are no-store.

## TASK-012 chat profile

Successful chat responses also include a `profile` object. For example, a shopper who describes combination skin, wavy hair, frizz and a ₹750.50 budget can receive `{"skinType":"combination","hairType":"wavy","concerns":["frizz"],"budgetPaise":75050}`. Skin and hair types use the same values as the recommendation filters. Concerns contain up to eight unique supported cosmetic tags from the server's [chat profile schema](../backend/services/chatProfile.js). Unspecified types and budget use `null`, and unspecified concerns use `[]`. A zero budget is valid.

The model extracts shopping preferences from the submitted message window. The prompt gives the latest explicit correction priority and treats assistant suggestions as context. The server checks the response structure and supported values. An invalid profile returns the existing generic 502.

### TASK-013 chat recommendations

The server checks every proposed ID against the selected audience's approved catalogue. If skin or hair type is known, each card must match at least one supplied type. A hair tag of `all` matches any specified hair type. If concerns are given, each card must also match at least one concern tag. Unknown preferences leave that filter open.

The server selects up to three matching candidates, cheapest first, using product ID to break price ties. The combined price of one unit per card must fit `profile.budgetPaise`. An exact fit is allowed. Success includes `totalPaise` and `currency: "INR"`. Empty selections total zero. A clarification or refusal can return an answer without cards. For example, candidates priced at ₹254 and ₹297 both fit a ₹551 ceiling. With ₹550.99, only the ₹254 candidate fits after sorting.

### TASK-014 recommendation details

Each chat product includes a server-built `match` object with `skinType`, `hairType` and `concerns`. The type fields are nullable and the concern list contains only tags shared by the product and extracted profile. Cards use this evidence for their explanation. With no matched tags, the card describes the product as an approved option from the collection. Product name, brand, pack size and INR price come from the catalogue, and the product ID supplies the detail link.

### TASK-015 routines and everyday tips

Chat responses include `routines`, with a category, profile-aware title and ordered steps containing an action and product ID. Steps reference only the final recommended skincare and haircare cards after budget and profile filtering. Reviewed variants have named steps. Other eligible variants use a generic product care step. Follow the package directions for each product.

`lifestyleTips` contains general care habits relevant to the returned routines. Both arrays are empty when the reply has no eligible skincare or haircare cards, including clarification and beard-care-only replies.

### TASK-016 refusals and retries

When the provider flags a medical request, the server returns a fixed reply and `refusal: "medical"`. A provider refusal returns `refusal: "unsupported"`. Both are HTTP 200 responses with an empty profile, zero total, and no cards, routines or tips. The model's medical classification still needs live evaluation.

A 429 response includes `retryAfterSeconds` in JSON as well as the `Retry-After` header. The chat pauses sends and retries for that interval and retries only when the user asks. A 400 lets the user edit the failed message, a 401 links to sign-in, and timeouts and temporary failures offer retry.

When chat classifies a request as involving an allergy or ingredient restriction, it returns `refusal: "ingredient"` with a fixed label-check message and no products or routines. The public recommendation API's declared-ingredient substring filter has a separate contract.

## Accounts and profiles

- POST /api/auth/signup accepts name, email and password. POST /api/auth/login accepts email and password. Both return a token and public user fields.
- POST /api/auth/google accepts `{credential}` (Google Identity Services ID token), verifies it against `GOOGLE_CLIENT_ID`, creates or links the user without storing a password, and returns a BeAura bearer session `{token, user}`. Returns `503` when `GOOGLE_CLIENT_ID` is not configured.
- POST /api/auth/forgot-password accepts email and returns 202 when recovery is configured or 503 when disabled. POST /api/auth/reset-password accepts token and password in the body.
- GET and PUT /api/user/:id require an owner bearer token. PUT allows name, skinType, hairType and faceType. Supply at least one editable string of up to 100 characters. Values are trimmed. Name must be nonblank. Other keys are ignored. Profile preferences can be cleared with empty strings. Omit empty preferences when requesting recommendations.

## Payments and orders (Razorpay)

- `POST /api/payments/orders` requires a bearer session. Accepts `{"items":[{"productId":101,"count":1}]}`. Validates availability and computes INR totals from the catalogue, creates a Razorpay order, persists an `Order` with `status: "created"`, and returns `201` with `{orderId, razorpayOrderId, amountPaise, currency, keyId, items}`. Returns `503` if Razorpay keys are not configured.
- `POST /api/payments/verify` requires a bearer session. Accepts `{razorpay_order_id, razorpay_payment_id, razorpay_signature}`, verifies the HMAC-SHA256 signature with `RAZORPAY_KEY_SECRET`, and transitions the owner's order to `status: "paid"`.
- `POST /api/payments/webhook` verifies `X-Razorpay-Signature` against the raw JSON body using `RAZORPAY_WEBHOOK_SECRET` and idempotently updates order status on `payment.captured`, `order.paid`, and `payment.failed`.
- `GET /api/orders` and `GET /api/orders/:id` require a bearer session and return the authenticated user's persisted orders. Responses use `no-store`.
