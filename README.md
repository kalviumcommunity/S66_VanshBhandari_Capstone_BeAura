Project Title:
BeAura - Personalized Skincare & Haircare Platform

Historical frontend deployment: [Netlify](https://relaxed-truffle-1ed884.netlify.app/).

Project Overview:
BeAura is a skincare and haircare capstone with a reviewed MongoDB catalogue in INR, Ask BeAura AI shopping guidance and simulated checkout. See the [MVP scope](docs/PRD.md), [local setup](docs/SETUP.md), and [preview and production runbook](docs/DEPLOYMENT.md). Hosted preview verification for the current build is pending.

Key Features:
Ask BeAura AI:
Sign in, open either dashboard and choose **Ask BeAura AI**. After checking the consent box, ask a skincare, haircare or beard-care question. When the backend provider key is configured, replies can include product cards from BeAura's approved MongoDB catalogue. Chat history is temporary and not saved by BeAura. AI is general shopping guidance, not diagnosis or treatment. See [provider setup](docs/SETUP.md#ask-beaura-ai).

Simulated checkout:
Adjust quantities and select **Review demo order**. BeAura checks INR prices and availability again when you select **Confirm demo order**. Changes require review. The receipt is temporary. No payment, shipment or real order occurs.

User Authentication & Recovery:
Signup and login use one-hour bearer sessions. Password recovery requires email configuration. See [setup](docs/SETUP.md) and [security notes](docs/SECURITY.md).

Personalized Curation & Product Suggestions:
Shop and Services share live catalogue filters. The [recommendation API](docs/API.md) now uses MongoDB products. See the [test plan](docs/TEST_PLAN.md) for verification commands.

[TASK-005](TASKS.md) removed consultations, appointments and clinic maps. Old links redirect home. Run `npm test` in `backend` for isolated API regression checks.

Unified Profile Modal:
Access saved account preferences and profile details across the app.

Tech Stack:
Frontend: React.js with Tailwind CSS
Backend: Node.js with Express
Database: MongoDB (Atlas)
Version Control: GitHub
API Testing: Postman
Deployment: Vercel configurations for the frontend and backend. See the runbook above for current release status.

Why This Project?
I chose this project to help people find skincare and haircare products that suit their preferences and budget.

Through this project, I will learn:
- Constructing data-driven personalization algorithms and database models.
- Building product details, cart drawers and simulated checkout.
- Implementing secure user flows including password resets and unified session modals.
- Syncing full-stack frontend routing with cloud database connections.
