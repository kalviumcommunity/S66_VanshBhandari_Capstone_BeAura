# BeAura Architecture

## Verified current stack

- Frontend: React 19, Vite, React Router
- Backend: Node.js, Express 5
- Database: MongoDB via Mongoose
- Authentication: JWT and bcryptjs
- Deployment configuration: Vercel frontend/backend files; README also references Netlify and Render

## Current flow

React pages → Express API → MongoDB for user profiles. The appointment API has been removed. Old /chat, /booking and /clinic URLs redirect home.

List, detail and recommendations share backend/services/catalogue.js and a Mongoose Product model.

## Storefront

Shop.jsx shares catalogue loading and cart behavior. Dashboard links set audience. Cart rows use productId and count. Pack quantity and prices come from the API. Stale items require review. Category icons stand in for photos pending image rights.

## Simulated checkout

CartDrawer requests a fresh quote at review and confirmation. Editing requires a fresh review. Changed prices or pack details require reconfirmation. Missing items block checkout until removed. Failed requests retain the cart. The browser checks stored quantities and IDs before clearing the cart.

The receipt lives only in the open dialog. The backend reads products without reserving stock, storing orders, sending email or processing payment.

## TASK-010 and TASK-011 AI chat

Both authenticated dashboards mount AskBeAura with their own audience. The user must consent before sending a message. The browser sends recent chat turns to `/api/ai/chat` with the bearer token. Express validates audience, consent, message count/size and blocks obvious contact details and credentials. It loads only approved catalogue rows for the selected audience, including beard care, and sends those records plus recent messages to the OpenAI Responses API. Conversations are not persisted by BeAura. The provider key stays on the backend.

The model returns structured answer text and product IDs. The backend validates each ID against the candidate set and attaches the complete product records from MongoDB. Product cards therefore use server catalogue prices and links. Provider failures are redacted; requests time out after ten seconds. Rate limits are 10 per user and 60 total per process per minute. The AI must not diagnose, prescribe or make treatment claims. The retired `/chat` URL still redirects home.

## TASK-012 chat profile extraction

The existing OpenAI request extracts skin type, hair type, cosmetic concerns and budget in INR paise alongside the answer and product IDs. The browser sends the current message and up to five successful prior exchanges. Each request recalculates the profile from that window, so preferences can fall out of context in longer chats. The profile lives in the chat response and is separate from account preferences.

## Catalogue filtering

TASK-013 applies the validated profile to the model's proposed catalogue IDs on the server. It checks type and concern tags, orders eligible variants by price and ID, and accumulates integer paise up to the budget and three-card limit. Both dashboards display the returned total for one unit per card.

A shared Express product service should read the [MongoDB catalogue](DATABASE.md) for listing, details, recommendations and demo totals. Validate returned IDs, enforce the total INR budget and render facts from the records. Return an empty match when constraints cannot be met. The cart supplies IDs and quantities. Recalculate prices before simulated confirmation.

## TASK-015 routines

The backend builds routines and everyday tips from the validated profile and final set of product cards. Routine steps reference card IDs and the shared dashboard chat resolves their names from those cards. The routine builder uses package directions for usage and inherits the existing recommendation budget.

## Architectural rules

- Preserve the existing MERN stack unless a documented decision approves a change.
- Keep AI provider calls server-side.
- Keep catalogue retrieval separate from response generation.
- Validate and authorize requests on the backend.
- TASK-005 retires clinical routes and API dependencies. Preserve existing data and keep AI independent of the old consultation UI.
