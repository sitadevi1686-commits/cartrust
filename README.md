# Reality Check — used-car frontend

```
npm install
npm run dev      # http://localhost:5173
npm test         # rule-engine tests
```

| Route | What it is |
| --- | --- |
| `/` | Editorial landing: start-lights intro, asphalt strip, flag system, live "pit wall" checker, method |
| `/garage` | Listings dashboard with filters; **Reality Check** opens the report drawer (`?check=<id>`) |
| `/showroom/:id` | 3D showroom for a listing: paint, camera presets, spin, verdict card |
| `/thumbs` | Dev only: re-renders `public/thumbs/*.png` from the 3D models |

## Hooking up the ML backend
- `src/data/listings.js` mirrors the CarDekho columns plus `fair_price` (the model's prediction). Replace it with your API response of the same shape.
- `src/lib/assess.js` holds the explainable rules (price gap, km/year vs model norm, owner count) and the running-cost curve. Keep the backend and this file in sync, or move the rules server-side and return `flags` directly.
- The landing-page checker uses `demoFairPrice()` until a `/predict` endpoint exists.

## Assets
- Car models: CC BY 4.0 (credits in the site footer and showroom). Raw files compressed with `npm run models -- <folder>`.
- After changing models or listing paints, open `/thumbs` in the dev server to regenerate the PNGs.
