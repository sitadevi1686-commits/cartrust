# Reality Check: model report

Generated 2026-11-30 from `synthetic.csv` (synthetic — **dev stand-in, not real data**). Prices are at 2020 market level.

## Price model (holdout, 800 rows never seen in training)

| Metric | Model | Baseline (median price of same model + year) |
|---|---|---|
| MAE | ₹50,698 | ₹57,348 |
| MAPE | 9.7% | 12.1% |
| Median APE | 8.3% | |
| Actual price inside P10–P90 | 73.3% (target 80%) | |
| 5-fold CV MAPE (train split) | 9.7% | |

Out-of-market holdout rows (brand unseen in training): 0.

## Red-flag detector (simulated tampering)

Each holdout row got one tampered copy: price cut to 40–70%, odometer rolled back to 10–30%, or model year bumped +2–4.
Thresholds were tuned for the highest recall with at most 5.0% of clean listings flagged red.

| | |
|---|---|
| Recall (tampered → red) | **86.3%** on 782 listings |
| False alarms (clean → red) | 5.0% |
| Recall, price tampering | 96.6% |
| Recall, odometer tampering | 77.9% |
| Recall, year tampering | 84.3% |
| Tuned thresholds | price ≥ 20.0% under fair, km/yr < 30.0% of normal |

The organizers' tampering method is unknown, so this recall is an estimate.

## Features by importance

- year: 38.5%
- model_te: 16.2%
- log_km: 12.6%
- power_bhp: 10.5%
- brand_te: 6.3%
- engine_cc: 6.3%
- km_per_year: 6.0%
- owner_rank: 1.8%
- transmission: 1.3%
- fuel: 0.3%
- seller_type: 0.1%
- seats: 0.1%
