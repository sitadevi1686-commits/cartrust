// Model artifacts for server code (route handlers, server components). Rebuilt by `npm run train`.
import type { Market } from "../../lib/check";
import type { PriceModel } from "../../lib/model";
import market from "./market.json";
import metrics from "./metrics.json";
import model from "./price-model.json";

export const MODEL = model as unknown as PriceModel;
export const MARKET = market as unknown as Market;
export const METRICS = metrics as typeof metrics & { eval?: Record<string, any> };
