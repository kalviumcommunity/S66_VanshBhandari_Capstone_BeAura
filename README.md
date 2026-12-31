# BeAura

BeAura is a capstone storefront for skincare, haircare, and beard care. Browse the product catalogue in INR, save products to a wishlist, and use Ask BeAura AI to find options based on your preferences and budget.

## Features

- **Shop and discover.** Filter the MongoDB catalogue by category, collection, skin type, or concern. View product details and manage a wishlist and cart.
- **Personalize your account.** Sign up with email, save your care preferences, and manage delivery addresses and demo orders. Google sign-in and email password recovery require separate provider configuration.
- **Ask BeAura AI.** Sign in and consent to sending your message to the configured provider. Gemini or OpenAI can suggest products from BeAura’s reviewed catalogue. BeAura does not persist chat history. Recommendations are for shopping guidance. Avoid sending sensitive information.
- **Try demo checkout.** Select cart items, add or choose an Indian delivery address, and review prices calculated by the server. Cash on delivery is simulated. Razorpay test checkout requires test credentials. The demo does not ship products.
- **Use the storefront on mobile.** The homepage includes an animated hero and scroll reveals that respect reduced-motion settings.

## Tech stack

React, Vite, and Tailwind CSS on the frontend. Node.js and Express on the backend, with MongoDB and Mongoose for data storage.

## Run locally

Use Node.js 24 and npm. Run the commands from the repository root and preserve any existing environment files.

**Backend** · Copy [backend/.env.example](backend/.env.example) to backend/.env if it does not already exist. Set MONGO_URI to an isolated development MongoDB instance. The default development catalogue database is beaura_dev. If JWT_SECRET is already configured, skip the secret setup command.

```sh
cd backend
npm ci
npm run setup:secret
npm run seed:products
npm start
```

The API listens on http://localhost:5000 by default. Seed only an authorized development database.

**Frontend** · In a second terminal, run the following from the repository root.

```sh
cd client/vite-project
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If you change the frontend origin, update CLIENT_ORIGIN on the backend. If you change the API origin, set VITE_API_URL using the [frontend environment template](client/vite-project/.env.example). Keep private keys and database credentials in the backend environment.

## Checks

```sh
npm --prefix backend test
npm --prefix client/vite-project run lint
npm --prefix client/vite-project run build
```

## Deployment

The [historical Netlify demo](https://relaxed-truffle-1ed884.netlify.app/) may lag behind the repository.

Set VITE_API_URL to the public HTTPS API origin and CLIENT_ORIGIN to the public HTTPS storefront origin. Set VITE_SITE_URL at frontend build time to generate canonical URLs, Open Graph metadata, and sitemap entries for your domain. On Vercel, the build can fall back to the production project URL.

Keep hosted checkout in test mode. Production CORS, deployed security headers, and a full mobile Razorpay test payment remain unverified.
