# Typical house-brand prices in Dutch supermarkets (late 2026), per pack.
# id -> [(pack quantity in the ingredient's unit, price in cents), ...]
# The generator varies these per store. Edit here to change prices, then rerun generate_offers.py.
BASE = {
    # Grains, pasta, bread
    "spaghetti": [(500, 119), (1000, 219)], "penne": [(500, 119), (1000, 219)], "macaroni": [(500, 119)],
    "fusilli": [(500, 119)], "lasagne-sheets": [(250, 149), (500, 229)],
    "long-grain-rice": [(500, 139), (1000, 229)], "basmati-rice": [(500, 209), (1000, 349)],
    "jasmine-rice": [(1000, 329)], "risotto-rice": [(500, 249)], "short-grain-rice": [(500, 229)],
    "precooked-rice": [(250, 129)], "egg-noodles": [(250, 149)], "ramen-noodles": [(250, 229)],
    "rice-noodles": [(250, 189)], "glass-noodles": [(100, 169)], "instant-noodles": [(1, 59), (5, 249)],
    "couscous": [(500, 169), (1000, 299)], "bulgur": [(500, 199)], "instant-polenta": [(500, 229)],
    "precooked-cornmeal": [(1000, 449)], "oats": [(500, 109), (1000, 189)], "flour": [(1000, 99)],
    "sliced-bread": [(11, 139), (22, 219)], "pita": [(6, 139)], "baguette": [(1, 119)],
    "tortilla": [(6, 159), (8, 199)], "rye-crispbread": [(20, 199)], "bagel": [(4, 229)], "rice-paper": [(22, 249)],
    # Dairy & eggs
    "egg": [(6, 239), (10, 379), (12, 449)], "milk": [(1000, 119), (1500, 169)], "plant-milk": [(1000, 179)],
    "butter": [(250, 299)], "yogurt": [(500, 99), (1000, 159)], "greek-yogurt": [(500, 229), (1000, 399)],
    "sour-cream": [(125, 99), (200, 139)], "cream-cheese": [(150, 159), (300, 279)], "cooking-cream": [(250, 139)],
    "gouda": [(200, 299), (400, 499)], "cheddar": [(200, 299)], "mozzarella": [(125, 99)], "feta": [(200, 229)],
    "parmesan": [(100, 299), (200, 529)],
    # Vegetables (pcs packs: onions 1 kg ≈ 6, carrots 1 kg ≈ 14)
    "onion": [(6, 129)], "red-onion": [(4, 159)], "spring-onion": [(6, 79)], "garlic": [(10, 69), (30, 149)],
    "tomato": [(4, 169), (6, 229)], "cherry-tomatoes": [(250, 169), (500, 299)], "carrot": [(14, 129)],
    "bell-pepper": [(1, 79), (3, 249)], "cucumber": [(1, 89)], "chili": [(3, 99)],
    "potato": [(1500, 229), (3000, 379)], "sweet-potato": [(500, 199), (1000, 329)],
    "spinach": [(200, 149), (400, 229)], "kale": [(400, 169)], "mushroom": [(250, 129), (400, 189)],
    "ginger": [(100, 99)], "green-beans": [(250, 179), (400, 249)], "broccoli": [(500, 169)],
    "cabbage": [(500, 99), (1000, 149)], "lettuce": [(200, 129)], "celery": [(300, 129)],
    "zucchini": [(1, 89), (2, 169)], "avocado": [(1, 119), (2, 199)], "peas": [(450, 149), (1000, 269)],
    "corn": [(140, 89), (285, 149)],
    # Herbs
    "parsley": [(30, 109)], "mint": [(30, 109)], "basil": [(30, 109)], "coriander": [(30, 109)],
    # Fruit
    "lemon": [(1, 49), (4, 169)], "lime": [(1, 39), (4, 149)], "banana": [(5, 149)], "apple": [(1, 49), (6, 229)],
    "frozen-mango": [(500, 269)], "frozen-berries": [(500, 299)], "raisins": [(250, 199), (500, 349)],
    "lemon-juice": [(200, 99)],
    # Cans & jars (beans and chickpeas: drained weight)
    "chopped-tomatoes": [(400, 69)], "passata": [(500, 99)], "tomato-paste": [(70, 49), (140, 79)],
    "chickpeas": [(240, 79), (480, 129)], "black-beans": [(240, 89)], "kidney-beans": [(240, 79)],
    "white-beans": [(240, 79)], "baked-beans": [(400, 119)], "precooked-lentils": [(265, 99)],
    "coconut-milk": [(200, 99), (400, 169)], "tuna": [(145, 169), (435, 449)], "olives": [(150, 149)],
    "kimchi": [(300, 349)], "kimchi-vegan": [(300, 379)], "hummus": [(200, 179)], "salsa": [(300, 229)],
    # Dry goods
    "red-lentils": [(500, 199)], "green-lentils": [(500, 219)], "split-peas": [(500, 149)],
    "chia-seeds": [(250, 299)], "walnuts": [(200, 349)], "peanuts": [(200, 199), (500, 389)],
    "sesame-seeds": [(100, 149)],
    # Meat, fish & tofu
    "tofu": [(200, 159), (375, 249)], "silken-tofu": [(300, 229)], "chicken-breast": [(300, 449), (500, 699)],
    "chicken-thigh": [(400, 549), (800, 999)], "roast-chicken": [(200, 349)],
    "minced-beef": [(300, 399), (500, 599)], "beef-strips": [(300, 549)], "smoked-sausage": [(275, 269)],
    "bacon": [(150, 199)], "pancetta": [(125, 249)], "salmon-fillet": [(250, 599)], "smoked-salmon": [(100, 349)],
    "cod-fillet": [(300, 649)], "prawns": [(200, 499)], "herring": [(2, 329), (4, 599)],
    # Sauces (vegetable stock: 8 cubes = 4 litres)
    "soy-sauce": [(150, 169), (500, 349)], "ketjap-manis": [(250, 199)], "miso-paste": [(300, 449)],
    "sambal": [(200, 169)], "harissa": [(100, 199)], "green-curry-paste": [(100, 219)],
    "mayonnaise": [(250, 169), (500, 269)], "peanut-butter": [(350, 229), (600, 349)], "tahini": [(300, 379)],
    "vegetable-stock": [(4000, 129)], "vinegar": [(500, 99)], "rice-vinegar": [(250, 229)], "honey": [(350, 329)],
    # Basics & baking
    "salt": [(500, 49), (1000, 79)], "pepper": [(50, 149)], "olive-oil": [(500, 549), (1000, 999)],
    "sunflower-oil": [(1000, 249)], "sugar": [(1000, 149)], "baking-powder": [(50, 99)],
    "cocoa-powder": [(250, 349)], "dark-chocolate": [(100, 149), (200, 269)],
    # Spices
    **{s: [(40, 129)] for s in ["cumin", "paprika", "chili-flakes", "cinnamon", "turmeric", "dried-oregano",
                                "curry-powder", "garam-masala"]},
    "jerk-seasoning": [(40, 199)],
}

# Harder-to-find products: smaller stores often don't sell them.
NICHE = {"miso-paste", "kimchi", "kimchi-vegan", "rice-paper", "glass-noodles", "precooked-cornmeal",
         "jerk-seasoning", "green-curry-paste", "tahini", "rice-vinegar", "harissa", "pancetta", "ramen-noodles",
         "short-grain-rice", "chia-seeds", "instant-polenta", "cod-fillet", "jasmine-rice", "risotto-rice",
         "silken-tofu", "herring", "bulgur", "lasagne-sheets", "beef-strips", "roast-chicken"}
