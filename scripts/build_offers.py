"""Turns the filtered scraped products into data/offers.json and data/stores.json.

Run from the repository root:  python3 scripts/build_offers.py
Input:  data/scraped/jumbo_filtered.jsonl, data/scraped/dirk_prices_filtered.csv,
        data/scraped/product-ingredient-map.csv (product -> ingredient id), data/ingredients.json
Output: data/offers.json, data/stores.json, data/scraped/skipped.csv (products that couldn't be used, with the reason)
"""
import csv, json, math, pathlib, re, statistics, collections

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCR = ROOT / "data" / "scraped"
ING = {v["id"]: v for v in json.load(open(ROOT / "data" / "ingredients.json", encoding="utf-8"))}
STORES = [{"id": "jumbo", "name": "Jumbo"}, {"id": "dirk", "name": "Dirk"}]
# Produce usually sold per piece: a name without a size means one piece (garlic: one bulb = 10 cloves; spring onion: a bunch of 6).
PER_PIECE = {"cucumber": 1, "avocado": 1, "bell-pepper": 1, "zucchini": 1, "baguette": 1, "garlic": 10, "spring-onion": 6,
             "cauliflower": 800, "eggplant": 1, "leek": 1}
# Typical weight of one piece for ingredients counted in grams or ml ("Witte kool 1 Stuk", "Houdbare melk 6 stuks").
PIECE_AMOUNT = {"cabbage": 1000, "lettuce": 400, "celery": 400, "frozen-mango": 300, "chicken-breast": 120, "milk": 1000,
                "broccoli": 500, "kale": 400}

UNIT = {"kg": ("g", 1000), "g": ("g", 1), "gr": ("g", 1), "gram": ("g", 1), "l": ("ml", 1000), "liter": ("ml", 1000),
        "ml": ("ml", 1), "cl": ("ml", 10), "stuks": ("pcs", 1), "stuk": ("pcs", 1), "st": ("pcs", 1)}
NUM = r"(\d+(?:[.,]\d+)?)"
SIZE = re.compile(NUM + r"\s*(kg|gram|gr|g|liter|ml|cl|l|stuks|stuk|st)\b", re.I)
MULTI = re.compile(r"(\d+)\s*[x×]\s*" + NUM + r"\s*(kg|gram|gr|g|liter|ml|cl|l|stuks|stuk|st)\b", re.I)

def parse_size(name):
    """Returns (amount, 'g'|'ml'|'pcs') for the whole pack, or None."""
    n = name.replace("\xa0", " ")
    m = MULTI.search(n)
    if m:
        cnt, val, u = int(m.group(1)), float(m.group(2).replace(",", ".")), m.group(3).lower()
        kind, f = UNIT[u]; return cnt * val * f, kind
    sizes = [(float(v.replace(",", ".")), u.lower()) for v, u in SIZE.findall(n)]
    if not sizes: return None
    val, u = sizes[-1]                       # "… 2 Stuks 260 g": the last size is usually the net weight
    kind, f = UNIT[u]
    if kind == "pcs" and any(UNIT[x][0] != "pcs" for _, x in sizes):
        val, u = next((v, x) for v, x in reversed(sizes) if UNIT[x][0] != "pcs"); kind, f = UNIT[u]
    return val * f, kind

def to_ingredient_unit(iid, name, size):
    """Pack quantity in the ingredient's canonical unit, or (None, reason)."""
    v = ING[iid]; unit = v["unit"]; low = name.lower()
    if iid == "vegetable-stock":                              # cubes: 1 cube = 500 ml of stock
        m = re.search(r"(\d+)\s*x\s*(\d+)\s*stuks|(\d+)\s*stuks|(\d+)\s*x\s*\d+\s*g", low)
        if m:
            cubes = int(m.group(1)) * int(m.group(2)) if m.group(1) else int(m.group(3) or m.group(4))
            return cubes * 500, None
        return None, "stock without a cube count"
    if iid == "sliced-bread" and size is None:
        return (11 if "half" in low else 22), None             # a Dutch loaf has about 22 slices
    if size is None:
        if iid in PER_PIECE and not re.search(r"\b(mix|melange|duo)\b", low):
            return PER_PIECE[iid], None                       # loose produce sold per piece ("Jumbo Komkommer")
        return None, "no pack size in the name"
    amount, kind = size
    if iid == "garlic" and kind == "pcs": amount, kind = amount * 10, "pcs"   # "2 Stuks" = 2 bulbs
    if unit == kind: q = amount
    elif unit == "g" and kind == "ml": q = amount * (v["gramsPerMl"] or 1.0)
    elif unit == "ml" and kind == "g": q = amount / (v["gramsPerMl"] or 1.0)
    elif unit == "pcs" and kind in ("g", "ml") and v["gramsPerPiece"]:
        q = max(1, round(amount / v["gramsPerPiece"]))
    elif unit in ("g", "ml") and kind == "pcs" and (iid in PIECE_AMOUNT or v["gramsPerPiece"]):
        q = amount * PIECE_AMOUNT.get(iid, v["gramsPerPiece"])
    else:
        return None, f"pack in {kind}, ingredient in {unit}"
    q = round(q) if unit != "pcs" else int(q)
    return (q, None) if q > 0 else (None, "zero pack size")

def unit_price(unit, q, cents):
    return (round(cents * 1000 / q), "kg") if unit == "g" else (round(cents * 1000 / q), "l") if unit == "ml" else (round(cents / q), "piece")

# --- load products ---
products = {}
for line in open(SCR / "jumbo_filtered.jsonl", encoding="utf-8"):
    if line.strip():
        r = json.loads(line); products[("jumbo", r["sku"])] = r
for r in csv.DictReader(open(SCR / "dirk_prices_filtered.csv", encoding="utf-8")):
    products[("dirk", r["sku"])] = r
mapping = list(csv.DictReader(open(SCR / "product-ingredient-map.csv", encoding="utf-8")))

# --- Dirk names rarely include the pack size, so it is estimated from Jumbo (marked packQuantityEstimated) ---
def strip_size(name):
    n = MULTI.sub(" ", name.replace("\xa0", " ")); n = SIZE.sub(" ", n)
    n = re.sub(r"\b(ca\.?|voordeelverpakking|voordeelpak)\b", " ", n.lower())
    return " ".join(re.sub(r"[^a-z0-9àâäéèêëïîôöüûç&' ]", " ", n).split())

jumbo_packs = collections.defaultdict(list)      # ingredient -> [(pack quantity, price cents, name without size)]
for m in mapping:
    if m["store"] != "jumbo": continue
    p = products[("jumbo", m["sku"])]
    q, why = to_ingredient_unit(m["ingredient_id"], p["name"], parse_size(p["name"]))
    if not why: jumbo_packs[m["ingredient_id"]].append((q, round(float(p["price"]) * 100), strip_size(p["name"])))

def estimate_pack(iid, name, cents):
    """(pack quantity, how) for a Dirk product without a size, or (None, reason)."""
    packs = jumbo_packs.get(iid)
    if not packs: return None, "no pack size, and no Jumbo product to estimate it from"
    if re.search(r"\blos\b", name.lower()) and ING[iid]["unit"] in ("g", "pcs"):     # loose produce is priced per kg
        g = 1000; q = g if ING[iid]["unit"] == "g" else max(1, round(g / (ING[iid]["gramsPerPiece"] or 100)))
        return q, "loose, priced per kg"
    key = strip_size(name)
    same = [p for p in packs if p[2] == key or (len(key) > 6 and (p[2].startswith(key) or key.startswith(p[2])))]
    pool, how = (same, "same product at Jumbo") if same else (packs, "typical Jumbo pack size")
    if not same:                                   # sizes Jumbo actually sells for this ingredient, weighted to the usual one
        unit_prices = sorted(c / q for q, c, _ in packs); med = unit_prices[len(unit_prices) // 2]
        best = min({q for q, _, _ in packs}, key=lambda q: abs(math.log(cents / (med * q))))
        return best, how
    return min(pool, key=lambda p: abs(math.log(cents / p[1])))[0], how

offers, skipped = [], []
for m in mapping:
    p = products[(m["store"], m["sku"])]; iid = m["ingredient_id"]
    size = parse_size(p["name"]); estimated = None
    q, why = to_ingredient_unit(iid, p["name"], size)
    if why and m["store"] == "dirk" and size is None:
        q, how = estimate_pack(iid, p["name"], round(float(p["price"]) * 100))
        if q: why, estimated = None, how
        else: why = how
    if why: skipped.append((m["store"], m["sku"], p["name"], iid, why)); continue
    cents = round(float(p["price"]) * 100)
    up, uu = unit_price(ING[iid]["unit"], q, cents)
    offers.append({"storeId": m["store"], "ingredientId": iid, "productName": p["name"], "brand": p.get("brand") or None,
                   "packQuantity": q, "priceCents": cents, "regularPriceCents": None, "unitPriceCents": up, "unitPriceUnit": uu,
                   "isOffer": False, "offerText": None, "validFrom": None, "validTo": None,
                   "sourceUrl": p["url"], "collectedOn": p["scraped_at"][:10], "example": False,
                   "sku": p["sku"], "gtin": p.get("gtin") or None, "variantId": None,
                   "packQuantityEstimated": estimated is not None, "packQuantityNote": estimated})

# --- drop unit-price outliers (usually a size read wrongly from the name) ---
by = collections.defaultdict(list)
for o in offers: by[o["ingredientId"]].append(o["unitPriceCents"])
med = {k: statistics.median(v) for k, v in by.items()}
kept = []
for o in offers:
    r = o["unitPriceCents"] / med[o["ingredientId"]] if med[o["ingredientId"]] else 1
    if len(by[o["ingredientId"]]) >= 4 and (r > 4 or r < 0.25):
        skipped.append((o["storeId"], o["sku"], o["productName"], o["ingredientId"], f"unit price {r:.1f}x the median"))
    else: kept.append(o)
offers = kept

# --- families ("any pasta"): copy each kind's rows under the family id, as the app matches exact ids ---
for o in list(offers):
    fam = ING[o["ingredientId"]]["parent"]
    if fam: offers.append({**o, "ingredientId": fam, "variantId": o["ingredientId"]})

offers.sort(key=lambda o: (o["ingredientId"], o["storeId"], o["unitPriceCents"]))
json.dump(offers, open(ROOT / "data" / "offers.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)
json.dump(STORES, open(ROOT / "data" / "stores.json", "w", encoding="utf-8"), indent=2)
with open(SCR / "skipped.csv", "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f); w.writerow(["store", "sku", "name", "ingredient_id", "reason"]); w.writerows(sorted(skipped))

items = {k for k, v in ING.items() if v["kind"] == "item"}
priced = collections.defaultdict(set)
for o in offers: priced[o["storeId"]].add(o["ingredientId"])
print("offers:", len(offers), "| skipped:", len(skipped), collections.Counter(s[4].split(" ")[0] + (" " + s[4].split(" ")[1] if len(s[4].split()) > 1 else "") for s in skipped).most_common(6))
print("products per store:", {s: sum(1 for o in offers if o["storeId"] == s and not o["variantId"]) for s in ("jumbo", "dirk")})
print("ingredients priced:", {s: len(priced[s] & items) for s in priced}, "| none anywhere:", sorted(items - priced["jumbo"] - priced["dirk"]))
