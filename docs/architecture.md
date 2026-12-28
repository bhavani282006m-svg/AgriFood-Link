# AgriFood Link architecture

## System overview

```text
React + Vite browser client
       │ JSON REST API (Bearer JWT)
       ▼
Express API ── Mongoose ODM ── MongoDB Atlas
       │
       ├── Authentication and role authorization
       ├── Donation and request lifecycle
       ├── Rule-based match scoring and surplus estimate
       └── Aggregated administration metrics
```

The matching and surplus logic is deterministic and explainable. This application does not claim to train or run a machine-learning model.

## Main data flow

1. Donors register, complete a profile, and create a donation with quantity, category, preparation/expiry times, pickup location, allergen details, and an explicit safety confirmation.
2. Recipients maintain demand categories, weekly demand, capacity, and optional coordinates.
3. The recommendation endpoint excludes expired/empty/incompatible food, estimates the recipient-requestable amount, applies weighted score factors, and returns an explanation with each result.
4. A request is pending until the donor accepts or rejects it. Acceptance atomically reserves remaining quantity with a conditional database update and creates a delivery record.
5. Delivery transitions are recorded as scheduled, picked up, delivered, or issue reported. Admin reports query current MongoDB records.

## Trust boundaries and security

- Password hashes are stored using bcrypt; password hashes are excluded from JSON responses.
- JWTs are signed with `JWT_SECRET`; bearer authentication reloads the account and checks its active state on each request.
- Registration cannot create administrator accounts. Admin identity is provisioned by a trusted seed/deployment process.
- Role middleware protects donor, recipient, and administrator operations.
- Zod request schemas validate public inputs; Mongoose schemas add persistence-level validation and indexes.
- Helmet, a JSON size limit, CORS allowlisting, and an authentication rate limit are enabled.
- Atlas connection details and signing keys are environment-only; never commit `.env` files.

## API outline

| Route | Access | Purpose |
|---|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | Public | Create donor/recipient account; issue JWT |
| `GET/PATCH /api/auth/me` | Signed-in | Read or update own profile |
| `GET/POST /api/donations`, `GET /:id` | Public read; donor write | Browse and manage donations |
| `GET /api/donations/recommendations` | Recipient | Explainable ranked recommendations |
| `POST /api/donations/estimate` | Donor | Rule-based quantity/demand estimate |
| `GET/POST /api/requests`, `PATCH /:id/status` | Signed-in by role | Request and decide donations |
| `GET/PATCH /api/requests/deliveries` | Participants/admin | Track collection and delivery |
| `/api/admin/*` | Admin | Overview, account moderation, operations, analytics |

## Known deployment considerations

Set a production-only high-entropy JWT secret, restrict `CLIENT_ORIGIN`, use TLS, configure MongoDB Atlas network access and least-privilege database credentials, and use a managed secret store. For fully atomic multi-document acceptance and delivery state changes, deploy MongoDB as a replica set and wrap those operations in transactions before operating at scale.
