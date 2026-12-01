"""Generates data/offers.json and data/stores.json: example prices for 4 stores.

Run from the repository root:  python3 scripts/generate_offers.py
Same input -> same output (seeded), so a re-run only changes rows whose inputs changed.
Base prices and pack sizes live in scripts/price_base.py; store tendencies are below.
Every row is marked "example": true, because these prices are generated, not checked in a store.
"""
import hashlib, json, math, random, datetime, collections, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from price_base import BASE, NICHE
ING = {v["id"]: v for v in json.load(open(ROOT / "data" / "ingredients.json", encoding="utf-8"))}

STORES = [{"id": "ah", "name": "Albert Heijn"}, {"id": "jumbo", "name": "Jumbo"},
          {"id": "spar", "name": "SPAR"}, {"id": "lidl", "name": "Lidl"}]
BRAND = {"ah": "AH", "jumbo": "Jumbo", "spar": "SPAR", "lidl": "Lidl"}

# Price tendency per store: mean multiplier on the base price, by category ("*" = default).
# Each product then gets its own random spread, so no store is cheaper on everything.
TENDENCY = {
    "ah":    {"*": 1.00},
    "jumbo": {"*": 0.97, "Vegetables": 0.95, "Fruit": 0.95, "Dairy & eggs": 0.99},
    "spar":  {"*": 1.16, "Basics": 1.07, "Grains & bread": 1.10, "Meat, fish & tofu": 1.25, "Dairy & eggs": 1.20},
    "lidl":  {"*": 0.86, "Dry goods": 0.80, "Cans & jars": 0.80, "Grains & bread": 0.82, "Baking": 0.80,
              "Vegetables": 0.95, "Fruit": 0.93, "Herbs": 0.97, "Meat, fish & tofu": 0.89},
}
SPREAD = {"ah": 0.05, "jumbo": 0.12, "spar": 0.12, "lidl": 0.14}   # std. dev. of the log price factor
MISSING = {"ah": (0, 0), "jumbo": (0.15, 0.0), "spar": (0.5, 0.07), "lidl": (0.6, 0.04)}  # (niche, other)
EXTRA_PACK = {"ah": 0.85, "jumbo": 0.75, "spar": 0.35, "lidl": 0.40}
OFFER_CHANCE, DISCOUNTS = 0.09, [20, 25, 30, 35]
FIRST_MONDAY, WEEKS = datetime.date(2026, 11, 30), 9          # offers run until Sun 31 Jan 2027
PACK_TEXT = {("vegetable-stock", 4000): "8 cubes", ("onion", 6): "1 kg", ("carrot", 14): "1 kg",
             ("red-onion", 4): "500 g", ("garlic", 10): "1 bulb", ("garlic", 30): "3 bulbs",
             ("sliced-bread", 22): "whole loaf", ("sliced-bread", 11): "half loaf", ("spring-onion", 6): "bunch",
             ("banana", 5): "bunch of 5", ("chili", 3): "3 pack"}

def rng(*parts):
    return random.Random(int(hashlib.sha256("|".join(map(str, parts)).encode()).hexdigest()[:16], 16))

def shop_price(cents):
    return max(19, int(round(cents / 10.0)) * 10 - 1)   # €1.29-style prices

def pack_text(iid, q, unit):
    if (iid, q) in PACK_TEXT: return PACK_TEXT[(iid, q)]
    if unit == "g": return f"{q // 1000} kg" if q >= 1000 and q % 1000 == 0 else f"{q} g"
    if unit == "ml": return f"{q / 1000:g} l" if q >= 1000 else f"{q} ml"
    return "" if q == 1 else f"{q} pack"

def unit_price(iid, q, cents):
    v = ING[iid]
    if v["unit"] == "g": return round(cents * 1000 / q), "kg"
    if v["unit"] == "ml": return round(cents * 1000 / q), "l"
    return round(cents / q), "piece"

offers = []
for iid, packs in BASE.items():
    v = ING[iid]; assert v["kind"] == "item", iid
    for st in STORES:
        s = st["id"]; r = rng(s, iid)
        miss_niche, miss_other = MISSING[s]
        if r.random() < (miss_niche if iid in NICHE else miss_other): continue
        chosen = [p for p in packs if r.random() < EXTRA_PACK[s]] or [packs[r.randrange(len(packs))]]
        mean = TENDENCY[s].get(v["category"], TENDENCY[s]["*"])
        factor = mean * math.exp(r.gauss(0, SPREAD[s]))          # one factor per product, shared by its packs
        name = v["name"].split(" (")[0]
        for q, base in chosen:
            price = shop_price(base * factor * rng(s, iid, q).uniform(0.97, 1.03))
            up, uu = unit_price(iid, q, price)
            row = {"storeId": s, "ingredientId": iid, "productName": f"{BRAND[s]} {name} {pack_text(iid, q, v['unit'])}".strip(),
                   "brand": BRAND[s], "packQuantity": q, "priceCents": price, "regularPriceCents": None,
                   "unitPriceCents": up, "unitPriceUnit": uu, "isOffer": False, "offerText": None,
                   "validFrom": None, "validTo": None, "sourceUrl": None, "collectedOn": None, "example": True}
            offers.append(row)
            for w in range(WEEKS):
                ro = rng(s, iid, q, "week", w)
                if ro.random() < OFFER_CHANCE:
                    d = ro.choice(DISCOUNTS); start = FIRST_MONDAY + datetime.timedelta(weeks=w)
                    op = shop_price(price * (100 - d) / 100)
                    if op >= price: continue
                    up2, _ = unit_price(iid, q, op)
                    offers.append({**row, "priceCents": op, "regularPriceCents": price, "unitPriceCents": up2,
                                   "isOffer": True, "offerText": f"{d}% korting",
                                   "validFrom": start.isoformat(), "validTo": (start + datetime.timedelta(days=6)).isoformat()})

# Families ("any pasta"): the app matches exact ids, so each kind's rows are copied under the family id,
# with variantId naming the kind. Then a recipe asking for "pasta" gets the cheapest pasta of any shape.
for o in list(offers):
    fam = ING[o["ingredientId"]]["parent"]
    if fam:
        offers.append({**o, "ingredientId": fam, "variantId": o["ingredientId"]})
for o in offers:
    o.setdefault("variantId", None)

# ---------- checks ----------
err = []
items = set(ING)
regular = collections.defaultdict(set)
for o in offers:
    if not o["isOffer"]: regular[o["ingredientId"]].add(o["storeId"])
for i in items - set(regular): err.append(f"no price anywhere: {i}")
for i in set(BASE) - {k for k, v in ING.items() if v["kind"] == "item"}: err.append(f"price for unknown/family id {i}")
print("\n".join(err) or "NO ERRORS")
print("rows:", len(offers), "| regular:", sum(not o["isOffer"] for o in offers), "| weekly offers:", sum(o["isOffer"] for o in offers))
print("products per store:", {s["id"]: len({o["ingredientId"] for o in offers if o["storeId"] == s["id"]}) for s in STORES})

# price index vs AH on the same ingredient + pack, and how often each store is cheapest
idx = collections.defaultdict(list); cheapest = collections.Counter()
reg = {(o["storeId"], o["ingredientId"], o["packQuantity"]): o["priceCents"] for o in offers if not o["isOffer"]}
for (s, i, q), p in reg.items():
    if s != "ah" and ("ah", i, q) in reg: idx[s].append(p / reg[("ah", i, q)])
for i in items:
    best = {}
    for (s, ii, q), p in reg.items():
        if ii == i: best[s] = min(best.get(s, 1e9), p / q)
    if len(best) > 1: cheapest[min(best, key=best.get)] += 1
print("avg price vs AH:", {s: round(sum(v) / len(v), 2) for s, v in idx.items()})
print("cheapest per unit (ingredients sold in 2+ stores):", dict(cheapest))
lidl_dearer = sum(1 for (s, i, q), p in reg.items() if s == "lidl" and ("ah", i, q) in reg and p > reg[("ah", i, q)])
print("Lidl dearer than AH on", lidl_dearer, "products (the pattern isn't a fixed multiplier)")

json.dump(offers, open(ROOT / "data" / "offers.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)
json.dump(STORES, open(ROOT / "data" / "stores.json", "w", encoding="utf-8"), indent=2)
