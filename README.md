# CarTrust

Next.js 15 App Router frontend for the used-car intelligence demo. The existing deterministic assessment rules and nine listings are preserved. Fair prices are illustrative data; the pit-wall price curve and upkeep forecast are demo heuristics, not connected ML predictions.

## Run locally (PowerShell)

Requires Node.js 22.18+ (24 recommended; tests import TypeScript directly).

```powershell
cd C:\Users\Abhishek\next-gen-hackathon
npm ci
npm run dev
```

Open http://localhost:3000. Stop an existing server with Ctrl+C before starting another on the same port.

```powershell
npm test
npm run typecheck
npm run build
npm start
```

## Deploy to Vercel

1. Push this checkout to your Git repository and import it in Vercel.
2. Select the Next.js framework; the included vercel.json sets the build command.
3. Set NEXT_PUBLIC_SITE_URL to the canonical HTTPS deployment domain. This controls absolute Open Graph URLs. The fallback is https://cartrust.vercel.app; replace it for your deployment.
4. Deploy. Check /, /garage, /garage?check=gal-2010-del and /showroom/gal-2011-mum.
5. Check /opengraph-image renders a paper background, headline and gallardo-side.png.

Free (Hobby) plan with a private repo: Vercel only deploys commits made by the account that owns the Vercel project. Push changes to a branch, open a pull request, and merge it from the owner's GitHub account with **Create a merge commit** (squash and rebase keep the original author, so Vercel would block them). The merge commit is the owner's, so it deploys.

The build directory is the standard .next directory expected by Vercel. Google fonts are fetched at build time and self-hosted by Next. No HDR or paid API is needed. Three.js and postprocessing load only through the dynamic showroom boundary.

## Motion

SmoothScroll registers GSAP plugins once, runs Lenis with lerp 0.1 through the GSAP ticker, and cleans up animation state across route changes. Reveal easing matches cubic-bezier(.16,1,.3,1), with 28px travel, 0.9s duration and 0.1s stagger. SplitType wraps display lines in clipping masks.

The start sequence pins for 300vh with scrub 0.5; lights activate at 10/20/30/40/50%, extinguish at 60%, and the car enters during 60–85%. Each data chart pins for 100vh. Mobile below 768px halves these distances, disables parallax and replaces the asphalt strip with a horizontally scrolling top-view row. Reduced motion disables pinning, scrub, parallax, transitions, waving flags and showroom camera animation/auto-spin, and displays final content. Explicit user orbit controls remain available.

Route overlays are managed by AnimatePresence in the root provider: a red kerb wipe for normal page navigation and a black fade into the showroom loader. Query-only garage filters preserve scroll. The drawer traps keyboard focus, closes on Escape, restores focus and pauses background smooth scrolling.

## Assets

- public/models/gallardo.glb, gtr.glb, senna.glb: showroom, with per-model attribution from src/data/cars.ts.
- public/thumbs/{gallardo,gtr,senna}-side.png: landing teaser; gallardo-side also in intro and OG image.
- public/thumbs/{gallardo,gtr,senna}-top.png: editorial asphalt strip and mobile row.
- public/thumbs/{listingId}-side.png (nine): garage cards.
- public/img/asphalt.jpg: editorial track and flags section.
- public/img/rumble-red.svg: flag-section kerbs.
- public/img/rumble-white-vertical.svg: editorial strip kerb.
- public/img/finish-line.png: footer finish band.
- public/espn/ (judges-only demo; from the saved ESPN "History of F1 design" page, credited in the footer). Scenes live in src/components/landing/Espn.jsx:
  - loader-base.png + loader-1..4.png: start-light page loader
  - lead.mp4, lead-car.png, tire-front/back.png, fig-intro.svg: hero
  - big-arrow.svg, bg-1..9.jpg, fig-1..9.svg: the nine-listing sideways timeline (painted backgrounds behind our own car renders)
  - engine-v12/v10/v8/v6.png + sound/*.mp3, {tires,floor,fin}-{old,new}.jpg: "Under the bonnet" panels
  - aerial.png, aerial-bg.jpg, hl-{tire,engine,fin,width}.svg: "What we check" scene
- public/porsche/*.avif (six porsche.com side shots): photo-only "Porsche Line-up" listings in the garage (no 3D showroom).
- public/models/p930.glb (1975 911 Turbo, CC BY-NC-SA 4.0), p996.glb (2000 911 Carrera, CC BY-NC-SA 4.0), gt3r.glb (911 GT3 R Rennsport, CC BY-NC 4.0): showroom and garage listings. Non-commercial licences: fine for the hackathon demo, not for a commercial product. The 930 also drives the landing-page "Inspection bay" scan (src/three/InspectionBay.jsx), loaded only when that section is near.
- Thumbnails: run `npm run dev`, open /thumbs (or /thumbs?only=p930,gt3r) and keep the tab visible until it reports done. Dev-only; /thumbs and /api/save-thumb 404 in production.
- Not used: the ESPN logo, driver photos, trophy art and the Porsche Next font.

## Brief features
- Garage: Compare checkbox on every card (max 3) opens a sticky side-by-side tray (verdict, asking, gap, km/yr, upkeep).
- Showroom: Interior camera, 4 hotspots tied to the reality check (odometer, price, service history, wheels & brakes), headlights toggle (emissive + bloom), PNG screenshot, roll-in on listing change, neighbour models prefetched into the HTTP cache.

## Price model, red flags and admin panel

1. Download Kaggle "Vehicle dataset from CarDekho" (nehalbirla) and put `Car details v3.csv` in `data/raw/` (gitignored; check the dataset licence on its Kaggle page).
2. `npm run train` cleans the data, trains three quantile gradient-boosting models (P10/P50/P90 of log price, scikit-learn), exports the trees to `src/data/model/`, scores the 20% holdout, tunes the red-flag thresholds on simulated tampering (best recall at ≤ 5% false alarms) and writes `ml/report.md` (MAE, MAPE, coverage, recall).
3. `npm run predict -- in.csv out.csv` scores any CarDekho-format CSV: fair range, verdict, `is_suspect`, flag codes and plain-language reasons.
4. `npm test` includes a parity test: the TypeScript tree walker (`src/lib/model.ts`) must match scikit-learn on 40 golden rows.

The site, the admin panel and `predict` share one code path: `src/lib/check.ts` (model + market context + comparables) on top of the rule layer in `src/lib/assess.ts`. The 3D showcase cars are outside the CarDekho market and keep their hand-set demo prices.

Admin panel at `/admin`: copy `.env.example` to `.env.local` and set `ADMIN_PASSWORD`. For stored batches and the review queue, create a Supabase project, run `supabase/migrations/0001_init.sql` in its SQL editor, and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server-only; also add all three to the Vercel project's environment variables). Pages: Overview, Listings, Batch check (CSV upload, `public/sample/listings-sample.csv` to try), Review queue, Rules lab and Model card.

## Dealer outreach (`/admin/dealers`)

Finds car dealers inside a circle you pick on the map (click a point, type an area, or paste a Google Maps link or "lat, lng"; 1–50 km) on OpenStreetMap (Overpass radius search, Nominatim fallback when Overpass is busy), looks for a published email on each dealer's website, has DeepSeek draft a personal listing proposal, and sends approved drafts from your SMTP mailbox. Setup: run `supabase/migrations/0002_dealer_outreach.sql`, then fill the "Dealer outreach" block of `.env.example` into `.env.local`.

- Nothing sends without review: every draft must be approved, and sending is a dry run until `OUTREACH_SEND_LIVE=true`.
- Each email has an unsubscribe link (`/unsubscribe`, plus one-click headers); opted-out addresses go to `suppressions` and are never emailed again. Sends are capped per rolling 24 h (`OUTREACH_DAILY_CAP`, default 40).
- OpenStreetMap lists few dealer emails in India (Pune test: 40 dealers, 1 email, 2 websites, 5 phones). Add emails by hand, or import your own list as CSV (name, email, phone, website, city).
- Your responsibility: send only to business addresses, identify yourself (`SENDER_NAME`, `SENDER_ADDRESS`), honour opt-outs, and follow Indian IT and data-protection law. Dealer data is © OpenStreetMap contributors (ODbL).

## Data and source

src/lib/assess.ts contains the original calculation rules with added types. npm test runs the original five regression tests, including all three planted red listings. src/lib/api.ts is the future getListings() API boundary. Chart values derive from listings and assess(). Assessment uses the current year, while regression fixtures explicitly use 2026.

The application retains the existing JSX UI components during this migration; route modules, metadata and the assessment/data layer use TypeScript. The original asset-generation page remains source-only at src/views/Thumbs.jsx.

## Validation limits

Lighthouse scores are targets, not claimed measurements. Physical-device GPU performance and every model's front-axis orientation require visual validation on target hardware. Hotspot positions are approximate per model (front +Z, 4.6 m long) and the interior camera sits on the centre line; check both on each car. A car switch rolls the new car in; the old one is not faded out.

## Source tree

```text
app/
  layout.tsx                  Fonts, metadata, shared motion provider
  page.tsx                    Landing route
  opengraph-image.tsx          Generated 1200×630 share image
  garage/page.tsx              Garage route with query-param suspense
  showroom/[id]/page.tsx       Listing-specific metadata and 404 handling
src/
  components/
    Wordmark.jsx
    landing/DataStory.jsx
    ui/SmoothScroll.tsx
    ui/ShowroomLoader.jsx
  data/cars.ts
  data/listings.ts
  lib/api.ts
  lib/assess.ts
  lib/assess.test.js
  lib/hooks.js
  lib/navigation.jsx
  views/Landing.jsx
  views/Garage.jsx
  views/Showroom.jsx
  views/Thumbs.jsx
  three/CarModel.jsx
  styles/base.css
  styles/landing.css
  styles/garage.css
  styles/showroom.css
  styles/motion.css
public/                       Existing model, thumbnail and track assets
scripts/optimize-models.mjs
next.config.ts
next-env.d.ts
tsconfig.json
vercel.json
package.json
package-lock.json
```
