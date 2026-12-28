<<<<<<< HEAD
# AgriFood Link

AgriFood Link connects food donors with registered recipient organizations to coordinate surplus listings, requests, and delivery handoffs. Its match ranking and surplus estimate are deterministic, explainable rules; no trained machine-learning model or verified real-world waste reduction is claimed.

## Stack

- Frontend: React 18, Vite, React Router, Axios, Lucide React
- Backend: Node.js ES modules, Express, JWT, bcrypt, Zod
- Database: MongoDB Atlas through Mongoose

## Project structure

```text
backend/
  src/config/       MongoDB connection
  src/middleware/   Authentication, roles, error handling
  src/models/       User, FoodDonation, DonationRequest, Delivery, Feedback
  src/routes/       Auth, donation, request/delivery, administrator REST APIs
  src/services/     Transparent recommendation and surplus calculation
  test/             Rule and safety invariant tests
frontend/
  src/              React app, role workspaces, API and auth context, responsive styles
docs/               Architecture, database design, test/evaluation protocol, research draft
```

## Start locally

Requires Node.js 20.19+ and a MongoDB Atlas database.

```powershell
npm install
npm install --prefix backend
npm install --prefix frontend
Copy-Item backend\.env.example backend\.env
```

Edit `backend\.env` with a private Atlas URI, a random JWT secret of at least 32 characters, and a frontend origin. Never commit the `.env` file. Then run both applications from the root:

```powershell
npm run dev
```

The web app is at `http://localhost:5173`; the API is at `http://localhost:4000/api`. Vite proxies `/api` requests to the local Express server. A database connection is required to use API-backed pages.

### Optional development seed

Set a private `SEED_PASSWORD` of at least 12 characters in `backend\.env`, then run:

```powershell
npm run seed --prefix backend
```

This adds demo donor/recipient profiles and in-date food listings. Demo login emails are `donor.demo@agrifoodlink.org` and `recipient.demo@agrifoodlink.org`; both use the locally configured `SEED_PASSWORD`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to provision an administrator. The seed script refuses to run with `NODE_ENV=production`.

## Validate

```powershell
npm test
npm run build
```

See [testing and evaluation](docs/testing-and-evaluation.md), [system architecture](docs/architecture.md), [database design](docs/database-design.md), and the [research draft](docs/research-draft.md).

## Core workflows

- Donors can register, edit their profile, create/edit/cancel food listings, estimate stated category demand, review and decide requests, and update pickup/delivery status.
- Recipients can register, configure capacity/demand/category preferences, browse live listings, inspect ranked recommendations and factors, request an amount, and track fulfillment.
- Administrators can be provisioned outside public registration, inspect current totals and records, activate/deactivate accounts, and view analytics with metric definitions.
- Food recommendations exclude expired, empty, cancelled, and category-incompatible listings. An accepted request reserves stock with a conditional atomic quantity update.

## Operational notes

This is a functional starter implementation. Before production, add automated API integration tests against a replica-set MongoDB, stronger admin provisioning/2FA, audit logging, data-retention controls, observability, and transactional multi-document coordination. Configure Atlas network access, database least privilege, TLS, and secret storage. Follow local food-safety rules; platform confirmation is not a food safety certification.
=======
# AgriFood-Link
>>>>>>> e473522e43ee43cd70985d8eca9b4a6f88be7166
