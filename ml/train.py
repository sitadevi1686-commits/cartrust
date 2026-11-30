"""Train the Reality Check price model and export it for the TypeScript runtime.

    python ml/train.py                      # uses the CarDekho CSV in data/raw/
    python ml/train.py path.csv --synthetic # dev only: marks the model card as synthetic

Writes src/data/model/{price-model,market,metrics}.json and data/clean/holdout.csv.
Next: `node scripts/evaluate.mjs` scores the holdout, tunes the flag thresholds and writes ml/report.md.
"""
import json, sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import KFold, train_test_split

ROOT = Path(__file__).resolve().parents[1]
OUT, CLEAN = ROOT / "src/data/model", ROOT / "data/clean"
DATA_YEAR = 2020  # CarDekho listings were scraped around 2020, so prices are at that level
SEED = 42
QUANTILES = {"p10": 0.1, "p50": 0.5, "p90": 0.9}
OWNER_RANK = {"Test Drive Car": 0, "First Owner": 1, "Second Owner": 2, "Third Owner": 3, "Fourth & Above Owner": 4}
CODES = ["fuel", "seller_type", "transmission"]  # few levels: ordinal codes are fine for trees
SPECS = ["engine_cc", "power_bhp", "seats"]
FEATURES = ["year", "log_km", "km_per_year", "owner_rank", "brand_te", "model_te", *CODES, *SPECS]
TWO_WORD_BRANDS = {"Land Rover"}
SMOOTH = 5  # target-encoding prior weight: rare models lean on their brand
GBR = dict(n_estimators=400, learning_rate=0.05, max_depth=4, subsample=0.8, min_samples_leaf=8, random_state=SEED)
KEEP = ["name", "year", "selling_price", "km_driven", "fuel", "seller_type", "transmission", "owner", "engine", "max_power", "seats"]


def find_csv(arg):
    if arg:
        return Path(arg)
    need = {"name", "year", "selling_price", "km_driven"}
    cols = lambda p: {c.strip().lower() for c in pd.read_csv(p, nrows=0).columns}
    ok = [p for p in sorted((ROOT / "data/raw").glob("*.csv")) if need <= cols(p)]
    if not ok:
        sys.exit("No CarDekho CSV found: put 'Car details v3.csv' in data/raw/")
    return max(ok, key=lambda p: (len(cols(p)), p.stat().st_size))  # v3 has the engine/power columns


def number(s):
    return pd.to_numeric(s.astype(str).str.extract(r"(\d+(?:\.\d+)?)")[0], errors="coerce")


def split_name(name):
    w = str(name).split()
    n = 2 if " ".join(w[:2]) in TWO_WORD_BRANDS else 1
    return " ".join(w[:n]), " ".join(w[: n + 1])


def clean(df):
    df = df.rename(columns=lambda c: c.strip().lower())
    for c in KEEP:
        if c not in df:
            df[c] = np.nan if c in ("engine", "max_power", "seats") else "Unknown"
    df = df[KEEP].drop_duplicates()
    df = df.assign(year=pd.to_numeric(df.year, errors="coerce"), selling_price=pd.to_numeric(df.selling_price, errors="coerce"),
                   km_driven=pd.to_numeric(df.km_driven, errors="coerce"))
    df = df[(df.selling_price > 10_000) & df.km_driven.between(0, 999_999) & df.year.between(1985, DATA_YEAR)].copy()
    df["engine_cc"], df["power_bhp"], df["seats"] = number(df.engine), number(df.max_power), pd.to_numeric(df.seats, errors="coerce")
    names = df.name.map(split_name)
    df["brand"], df["model"] = names.str[0], names.str[1]
    df["owner_rank"] = df.owner.map(OWNER_RANK).fillna(1)
    return df.reset_index(drop=True)


def fit_encoders(tr):
    y = np.log(tr.selling_price)
    base = round(float(y.median()), 6)
    g = float(y.mean())

    def te(key, prior):
        s = y.groupby(tr[key]).agg(["sum", "count"])
        p = s.index.map(prior) if callable(prior) else prior
        return ((s["sum"] + SMOOTH * p) / (s["count"] + SMOOTH)).round(6).to_dict()

    brand_te = te("brand", g)
    model_brand = tr.groupby("model").brand.first()
    model_te = te("model", lambda m: brand_te[model_brand[m]])
    fill = tr.groupby("model")[SPECS].median().round(1)
    return {
        "base": base,
        "brand_te": brand_te,
        "model_te": model_te,
        "codes": {c: {v: i for i, v in enumerate(sorted(tr[c].astype(str).unique()))} for c in CODES},
        "fill": {m: [None if pd.isna(v) else float(v) for v in row] for m, row in fill.iterrows()},
        "fill_all": [float(v) for v in tr[SPECS].median().round(1)],
    }


def features(df, enc):
    age = (DATA_YEAR - df.year).clip(lower=0.5)
    X = pd.DataFrame({"year": df.year, "log_km": np.log1p(df.km_driven), "km_per_year": df.km_driven / age, "owner_rank": df.owner_rank})
    X["brand_te"] = df.brand.map(enc["brand_te"])
    X["model_te"] = df.model.map(enc["model_te"]).fillna(X.brand_te)
    for c in CODES:
        X[c] = df[c].astype(str).map(enc["codes"][c]).fillna(-1)
    for i, c in enumerate(SPECS):
        by_model = df.model.map(lambda m: (enc["fill"].get(m) or [None] * 3)[i])
        X[c] = df[c].fillna(by_model).fillna(enc["fill_all"][i])
    return X[FEATURES].astype("float64")


def fit(tr):
    enc = fit_encoders(tr)
    X, y = features(tr, enc), np.log(tr.selling_price) - enc["base"]
    return enc, {k: GradientBoostingRegressor(loss="quantile", alpha=a, init="zero", **GBR).fit(X, y) for k, a in QUANTILES.items()}


def f32_floor(t):
    # sklearn compares float32(x) <= threshold; the largest float32 <= threshold gives the same split and prints short
    a = np.float32(t)
    if a > t:
        a = np.nextafter(a, np.float32(-np.inf))
    return float(str(a))


def export_trees(model):
    lr, out = model.learning_rate, []
    for est in model.estimators_[:, 0]:
        t = est.tree_
        leaf = t.children_left == -1
        out.append({
            "f": np.where(leaf, -1, t.feature).tolist(),
            "t": [0 if l else f32_floor(x) for l, x in zip(leaf, t.threshold)],
            "l": t.children_left.tolist(),
            "r": t.children_right.tolist(),
            "v": [round(float(lr * v), 7) if l else 0 for l, v in zip(leaf, t.value[:, 0, 0])],
        })
    return out


def walk(trees, x):  # mirror of src/lib/model.ts, used for the parity self-check
    s = 0.0
    for tr in trees:
        n = 0
        while tr["f"][n] >= 0:
            n = tr["l"][n] if x[tr["f"][n]] <= np.float32(tr["t"][n]) else tr["r"][n]
        s += tr["v"][n]
    return s


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    path = find_csv(args[0] if args else None)
    raw = pd.read_csv(path)
    df = clean(raw)
    tr, ho = train_test_split(df, test_size=0.2, random_state=SEED)
    tr, ho = tr.reset_index(drop=True), ho.reset_index(drop=True)

    cv = []  # 5-fold CV MAPE of the median model on the training split
    for a, b in KFold(5, shuffle=True, random_state=SEED).split(tr):
        enc, models = fit(tr.iloc[a])
        p = np.exp(models["p50"].predict(features(tr.iloc[b], enc)) + enc["base"])
        cv.append(float(np.mean(np.abs(p - tr.selling_price.iloc[b]) / tr.selling_price.iloc[b])))

    enc, models = fit(tr)
    trees = {k: export_trees(m) for k, m in models.items()}

    Xg = features(ho.head(40), enc)
    golden = []
    for i, x in enumerate(Xg.to_numpy(np.float32)):
        exp = {k: float(np.exp(m.predict(Xg.iloc[[i]])[0] + enc["base"])) for k, m in models.items()}
        mine = {k: float(np.exp(walk(trees[k], x) + enc["base"])) for k in models}
        assert all(abs(mine[k] / exp[k] - 1) < 1e-4 for k in exp), (i, mine, exp)  # exported trees == sklearn
        row = ho.iloc[i]
        golden.append({"input": {c: (None if pd.isna(row[c]) else row[c].item() if hasattr(row[c], "item") else row[c]) for c in KEEP}, "expected": exp})

    OUT.mkdir(parents=True, exist_ok=True)
    CLEAN.mkdir(parents=True, exist_ok=True)
    model = {"version": 1, "data_year": DATA_YEAR, "features": FEATURES, **enc, "two_word_brands": sorted(TWO_WORD_BRANDS),
             "trees": trees, "golden": golden}
    (OUT / "price-model.json").write_text(json.dumps(model, separators=(",", ":")))
    market = {"cols": ["name", "brand", "model", "year", "km", "price", "fuel", "transmission", "owner"],
              "rows": tr[["name", "brand", "model", "year", "km_driven", "selling_price", "fuel", "transmission", "owner"]].astype(object).values.tolist()}
    (OUT / "market.json").write_text(json.dumps(market, separators=(",", ":"), default=lambda v: v.item()))
    ho[KEEP].to_csv(CLEAN / "holdout.csv", index=False)

    imp = dict(sorted(zip(FEATURES, models["p50"].feature_importances_.round(4).tolist()), key=lambda kv: -kv[1]))
    metrics = {"source": "synthetic" if "--synthetic" in sys.argv else "cardekho", "file": path.name, "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
               "data_year": DATA_YEAR, "rows_raw": len(raw), "rows_clean": len(df), "rows_train": len(tr), "rows_holdout": len(ho),
               "brands": len(enc["brand_te"]), "models": len(enc["model_te"]), "cv_mape": round(float(np.mean(cv)), 4),
               "feature_importance": imp, "params": GBR}
    (OUT / "metrics.json").write_text(json.dumps(metrics, indent=2))
    print(f"rows {len(df)} (train {len(tr)}, holdout {len(ho)}) · CV MAPE {np.mean(cv):.1%} · model {(OUT / 'price-model.json').stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
