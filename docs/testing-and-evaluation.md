# Testing and research evaluation

## Run automated tests

From the project root:

```powershell
npm install
npm install --prefix backend
npm install --prefix frontend
npm test
npm run build
```

Backend unit tests cover score bounds and quantity limits, category/shelf-life eligibility, expiry exclusion, distance calculation, surplus-estimate input behavior, and safe expiry-first baseline ranking. The administrator-only `GET /api/admin/evaluation` compares rule ranking to a category-compatible, expiry-first baseline using live database records and reports per-call response time plus transparent-score proxy summaries. API integration checks require a configured MongoDB instance and are part of the manual checklist below.

## Manual API acceptance checklist

1. Configure a development MongoDB Atlas database and copy `backend/.env.example` to `backend/.env`; set private credentials and a 32+ character JWT secret.
2. Seed development records with `npm run seed --prefix backend`.
3. Run `npm run dev`, register/login a donor and recipient, and verify donor-only creation and recipient-only request endpoints reject the wrong role.
4. Create an in-date, safety-confirmed donation. Confirm it appears in browse and recipient recommendations; change its expiry into the past and confirm it is excluded.
5. Submit two pending requests whose combined quantity exceeds the donation. Confirm only requests that fit the remaining quantity can be accepted; verify the delivery records.
6. Update delivery through pickup and delivered. Confirm overview/analytics counts update from the records.
7. Check unauthenticated, malformed IDs, invalid categories, invalid dates, and inactive-account access return useful 4xx responses.

## Research evaluation protocol

The app's admin analytics and recommendation response include live operational measurements from the configured database. The rule-based ranker can be compared with a deliberately simple baseline that filters by category and expiry, then orders by earliest expiry without quantity/demand/distance weighting.

Recommended evaluation dataset: a fixed, versioned set of synthetic or consented, de-identified donation/recipient pairs with explicit eligibility labels from domain reviewers. For each approach, report top-k precision/recall, NDCG, response latency distribution (median/p95), accepted and delivered rates, and expired-item recommendation count. Separate synthetic results from any pilot data and document dataset size, date range, and labeling process.

Current limitations: there are no ground-truth recommendation labels or completed field pilot included. Therefore the application reports score-based fit proxies and database-derived delivery counts, not measured real-world relevance or causal food-waste reduction. Expired-item prevention is tested as a zero-eligibility invariant; do not describe avoided expiry records as proven waste reduction.

## Reproducible comparison

Record each candidate donation's features, baseline rank, proposed rank, score factors, response time, and whether reviewers considered it suitable. Store the fixture and script revision with the report. Compare identical inputs and cutoff times, exclude expired items in both systems, and publish confidence intervals for measured outcome rates when sample size supports them.
