# Database design

MongoDB documents are modeled with Mongoose schemas in `backend/src/models/`. References use MongoDB ObjectIds.

| Collection | Relationships and important fields | Indexes / constraints |
|---|---|---|
| `users` | Role, identity, bcrypt hash, organization/profile, GeoJSON-style `[longitude, latitude]` coordinates, recipient demand and capacity | Unique normalized email; role; sparse 2dsphere coordinates |
| `fooddonations` | Donor ref, food/category, original and remaining kg, preparation/expiry, pickup details, allergen list, safety confirmation and lifecycle status | donor, category, expiry, `(status, expiresAt, category)` |
| `donationrequests` | Donation ref, recipient ref, kg requested, message, decision and fulfillment status | donation, recipient, status compound |
| `deliveries` | Unique request ref, status, pickup/delivery timestamps, notes, updating user | Unique request; status |
| `feedback` | Request and author refs, rating 1–5, comment | Unique `(request, author)` |

All schemas use timestamps. API-level validation rejects expired donations and unsafe/malformed requests before persistence. Sample seed records are for development only.
