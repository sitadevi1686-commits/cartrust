# Reality Check: price model, red-flag detector, admin panel, Supabase

Status: draft for approval · 2026-11-30

## Goal

Cover every feature in the problem statement with a real trained model, scored the way the judges score it:

| Problem-statement item | Where it lives |
|---|---|
| Fair-price estimator from specs | `ml/train.py` → quantile gradient boosting (P10 / P50 / P90) |
| Red flag: price too low for age | price residual vs the model, thresholds tuned on simulated tampering |
| Red flag: implausible mileage | km/yr vs the same model + age group in the market data, plus hard rules |
| Maintenance-cost estimate by age and km | `maintenanceForecast` with brand tiers (heuristic, labelled as such) |
| Plain-language reason per flag | templated reasons with the numbers and 3 comparable cars |
| Report error on held-out set | `ml/evaluate.py` → MAE, MAPE, P10–P90 coverage, recall + false-alarm rate |
| UI: price range + flags | existing landing / garage / showroom, plus a new `/admin` |

Decisions already made: classic ML, no paid API · the user downloads the Kaggle dataset · admin behind a shared password · Supabase as the backend.

## 1. Data

- Source: Kaggle "Vehicle dataset from CarDekho" (nehalbirla), CSVs placed in `data/raw/`. Prefer `Car details v3.csv` (≈8k rows: name, year, selling_price, km_driven, fuel, seller_type, transmission, owner, mileage, engine, max_power, seats); fall back to `CAR DETAILS FROM CAR DEKHO.csv` (≈4.3k rows, no engine specs).
- Price age: listings are from ≈2020. Every price shown says "2020 market level". km/yr for dataset rows uses the data year (2020), live checks use the current year.
- Cleaning: drop duplicates and impossible rows (price ≤ 0, km < 0 or > 1,000,000, year after the data year), parse `engine` (CC), `max_power` (bhp), `mileage` (kmpl). Brand = first word of `name`, model = first two words.
- Licence: read on the Kaggle page before the demo; credited in the README and footer.

## 2. Price model (`ml/train.py`)

- Features: year, log km, km/yr, brand, model, fuel, seller_type, transmission, owner rank, engine CC, power, seats. Categoricals are ordinal-encoded; rare models (< 5 rows) fold into "brand/other".
- Target: log(price). Three `GradientBoostingRegressor(loss="quantile", init="zero")` models for α = 0.1 / 0.5 / 0.9. P50 is the fair price, P10–P90 the fair range (replaces the fixed ±7% band).
- Split: 80/20 holdout with a fixed seed, plus 5-fold CV on the 80%. Baseline for comparison: the median price of the same model and year.
- Export: `public/model/price-model.json` with the encoders and every tree as flat arrays (feature, threshold, left, right, value). `init="zero"` makes the prediction exactly `lr × Σ leaf values`, so the JS walker is about 20 lines (`src/lib/model.ts`) and runs in the browser and in API routes. No Python server.
- Parity check: the training script writes 50 golden rows. A node test asserts the JS predictions match Python to within 0.1%.
- Out-of-range guard: brands the model never saw (Lamborghini, Porsche, McLaren) get "not enough market data" instead of a guess.

## 3. Red-flag detector

1. **Price residual:** z = (log asking − log P50) / σ, with σ from holdout residuals in that price band. PRICE_TOO_LOW (red) and PRICE_HIGH (amber) thresholds are tuned below.
2. **Mileage:** km/yr compared with the 5th and 95th percentiles for the same model and age group (fallback: brand, then all cars). ODOMETER_SUSPECT (red) and HEAVY_USE (amber).
3. **Hard rules (red):** km = 0 at age ≥ 2, year in the future, price or km out of physical range, engine or power impossible for the model.
4. **Soft rules (amber):** MANY_OWNERS, "Test Drive Car" older than 2 years.
- **Tuning (`ml/evaluate.py`):** organizers' tampering is unknown, so the script builds its own copy of the holdout with price cut 30–60%, km cut 60–90%, or year bumped +2–4. Thresholds are the ones with the highest recall at ≤ 5% false alarms on clean holdout rows. They are written into the model JSON, so the browser, admin panel and `ml/predict.py` all use the same values.
- **Reasons:** each flag's text includes its numbers plus three comparable market cars (same model, nearest year and km): "3 similar 2015 Swift VDi sold for ₹4.1–4.6 L."

## 4. Maintenance estimate

The dataset has no service costs, so this stays a transparent heuristic: brand tier (budget / mid / premium / luxury) sets the base, which grows with age and km, giving a 5-year forecast. It's labelled "estimate, not a quote" in the UI.

## 5. Supabase

- All access is server-side (Next.js route handlers) with the service-role key. RLS is on with no anon policies, so the browser can never touch the database directly.
- Tables (`supabase/migrations/0001_init.sql`):
  - `market_cars`: cleaned dataset, used for comparables and admin stats.
  - `listings`: every scored listing (demo seed, CSV uploads, live checks): inputs, P10/P50/P90, flags JSON, verdict, `batch_id`, `source`.
  - `batches`: one row per CSV upload (file name, row count, flagged count).
  - `reviews`: admin decision per listing (`confirmed_fake` / `false_alarm` / `unsure`, note, time).
  - `model_runs`: metrics from each training run.
- Migration: the SQL is applied in the Supabase SQL editor, or by me with `SUPABASE_DB_URL` from `.env.local`. Seeding uses a node script with the service-role key.
- Fallback: if the env vars are missing, the public site still runs from the static data and the model JSON. The admin panel shows "Supabase not configured".

## 6. Admin panel (`/admin`)

- **Gate:** `ADMIN_PASSWORD`. The login route sets an httpOnly HMAC cookie, and middleware protects `/admin/*` and `/api/admin/*`.
- **Overview:** totals, red/amber/green split, latest model metrics, recent flags.
- **Listings:** table with search, filters and sort. A row opens the breakdown: range, flags with reasons, comparables, maintenance.
- **Batch check:** upload a CarDekho-format CSV. It is scored server-side with the same model, saved as a batch, and downloadable as CSV with predictions and flags. This is the judges' scenario.
- **Review queue:** flagged listings with "Confirmed fake / False alarm". Precision and recall on reviewed rows show live.
- **Rules lab:** sliders for the thresholds show recall and false alarms on the holdout set live. It is what-if only; the shipped thresholds come from training.
- **Model card:** data, features, holdout MAE / MAPE / coverage vs baseline, feature importance, known limits.
- Style: Macan palette tokens, a plain fast dashboard (no 3D or scroll effects).

## 7. Public site wiring

- The landing "try it" widget swaps `demoFairPrice` for the model when the brand is in range.
- `getListings()` reads from the API with a static fallback.
- The 3D showcase cars (Lamborghini, Nissan GT-R, McLaren, Porsche) are outside CarDekho's market. They keep their hand-set demo prices, marked "Showcase · demo price", so the visuals stay and nothing pretends to be a model output.

## 8. Judge-facing outputs

- `python ml/predict.py in.csv out.csv`: adds `fair_price, fair_low, fair_high, verdict, flags, reasons` to any CarDekho-format CSV.
- `ml/report.md`: holdout MAE / MAPE, coverage, baseline comparison, and recall and false-alarm rate on simulated tampering.

## Out of scope

An LLM explanation layer, user accounts beyond the admin password, editing listings, an IsolationForest anomaly model (rules plus residuals are explainable and enough), and real maintenance-cost data.

## Risks

- Tampering style is unknown, so recall on simulated tampering only estimates recall on the organizers' planted listings.
- 2020 prices make live-check prices for today look low. This is stated in the UI, not adjusted.
- Others' uncommitted showroom edits (`Showroom.jsx`, `CarModel.jsx`, `showroom.css`) stay untouched.
