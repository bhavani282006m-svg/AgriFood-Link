# Explainable Local Matching for Food Surplus Redistribution

## Abstract

This draft describes AgriFood Link, a web application for reporting surplus food and coordinating requests from eligible community organizations. Its recommendation component is a deterministic, rule-based score using category compatibility, requestable quantity, shelf-life urgency, geographic proximity, and stated recipient demand. The score is inspectable and excludes expired food. No trained machine-learning model or field-trial outcome is claimed. A reproducible evaluation plan is provided for later testing against a category-and-expiry baseline.

## Problem and motivation

Food surplus is time-sensitive: a useful redistribution opportunity depends on the type and quantity available, safe remaining shelf life, location, and the receiving organization's needs. A workflow that records those constraints can help users coordinate and make operational decisions. This prototype provides a digital workflow; whether it reduces waste in practice requires an independently measured deployment.

## System method

Donors enter food details, a pickup location, and a safety confirmation. Recipients specify demand categories, capacity, and weekly demand. Candidate recommendations require a positive available quantity, a future expiry time, and category compatibility. For eligible pairs, the application computes a 0–100 weighted sum: category 25%, quantity 25%, shelf-life urgency 20%, distance 20%, and demand 10%. Quantity shown to a recipient is capped by donation remaining quantity, stated demand, and recipient capacity. The factors and weights are returned to the user. Missing coordinates receive a neutral distance component rather than a fabricated distance.

The surplus estimator compares the reported amount with the aggregate stated demand of active recipients in the selected category. It is an estimate based on current profile data, not a forecast and not a trained model.

## Evaluation design

Evaluate the ranker and baseline on the same fixed set of eligible donation-recipient pairs. The baseline filters expired and category-incompatible records, then orders candidates by earliest expiry. Report reviewer-labeled top-k relevance (precision, recall, and NDCG), API latency (median and 95th percentile), request-to-delivery conversion, delivered kilograms, and expired recommendation count. Use synthetic fixtures for software correctness and separately identify any later operational dataset, its time window, sample size, consent/de-identification process, and limitations.

## Current status and limitations

The included tests verify deterministic logic and safety constraints. A live database is required for operational metrics. There are no ground-truth relevance annotations, pilot results, or verified waste-impact measurements in this repository. Delivery quantity is an operational proxy and must not be interpreted as food waste prevented without a suitable counterfactual and independent measurement.

## Conclusion

AgriFood Link establishes a transparent operational foundation for matching and tracking surplus food. The next research step is a prospective, ethically governed evaluation with labeled recommendations and independently measured redistribution outcomes.
