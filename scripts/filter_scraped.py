"""Keeps only the scraped products that match an ingredient in data/ingredients.json.

Run from the repository root:
    python3 scripts/filter_scraped.py path/to/jumbo.jsonl path/to/dirk_prices.csv
Writes, unchanged line for line, only the relevant products:
    data/scraped/jumbo_filtered.jsonl, data/scraped/dirk_prices_filtered.csv
plus data/scraped/product-ingredient-map.csv (store, sku, name, price, ingredient_id) for review.
Matching is by rules on the Dutch product name (below); first matching rule wins.
"""
import csv, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
ING = {v["id"]: v for v in json.load(open(ROOT / "data" / "ingredients.json", encoding="utf-8"))}

# ---------- Matching rules: product name (lower-case) -> Cooly ingredient id ----------
# Each rule: (ingredient_id, include regex, exclude regex or None). First match wins, so specific rules go first.
FOODS_EX = (r"soep|\bsoup\b|salade|chips|snack|koek|cake|(?<!s)taart|\bgebak\b|\bijs\b|ijsje|drank|limonade|smoothie|"
            r"\bthee\b|koffie|capsule|\bbier\b|likeur|pizza|maaltijd|kant[- ]en[- ]klaar|baby|peuter|knijpfruit|"
            r"\bvla\b|pudding|toetje|dessert|\bsnoep\b|snoepgoed|bonbon|tapenade|kroket|burger|nugget|schnitzel|gepaneerd|"
            r"ovenschotel|quiche|spread|\bdip\b|tosti|broodje|sandwich|kruidenmix|\bmix voor|maaltijdpakket|"
            r"\bhonden?\b|\bkat(ten)?\b|kitten|vogel|cadeau|geschenk|"
            r"pringles|cheetos|\blay'?s\b|doritos|\bchio\b|\btuc\b|wokkels|nibb-?it|croky|bugles|crackers?|toastjes|borrel|zoutjes|"
            r"nootjes|knabbel|stengels|kaasvlinder|speculaas|marsepein|nougat|poffertjes|focaccia|breekbrood|tortellini|"
            r"ravioli|fajita|taco ?mix|nasi ?mix|bami ?mix|\bcups?\b|roerbak|verspakket|daily chef|yummy|chicken tonight|"
            r"\bbites\b|\bbar\b|repen|\breep\b|chocoladeletter|letter|kransjes|sterren|pepernoten|kruidnoten|sticks|"
            r"\bsaus\b|saus\b|marinade|dressing|ketchup|gyoza|dumpling|loempia|sushi|wafel|biscuit|beschuit|"
            r"\bkids\b|knijp|ontbijtkoek|shampoo|zeep|douche|lipbalsem|thee|parfum|geur|"
            r"\bmet\b(?! huid)|smaak|drink|\bsap\b|diksap|dixap|afwasmiddel|protein|whey|maanden|olvarit|infusion|flavour|"
            r"croissant|muffin|cookie|sprits|krakeling|kano'?s|pasteibak|bollen|tongen|kletsmajoor|rondjes|amandelstaaf|"
            r"bladerdeeg|kleine keuken|fruitmix|fruitschaal|fruitbox|hoemoes|gourmet|grillworst|leverworst|boterhamworst|knakworst|braadworst|kipworst|cervelaat|snijworst|rolletje|wraphapje|knorr|"
            r"trattoria|muscle meat|high protein|meals|traybake|ovengroente|bakplaat|maggi|dipmix|zuurkool|"
            r"jachtschotel|vers aan tafel|schepijs|truffel|\bchoco\b|chocomel|choco ?(melk|drink|pasta)|flap|soesje|schuim|luchtig|brinta|tintelfris|fruitdrink|"
            r"1fruit|van de boom|grissini|heks'?nkaas|piccalilly|atjar|lijnzaad|crispies|pingui|kinder|bistro|vlaai|"
            r"advocaat|almhof|klop-?fix|kant ?& ?klare|stamppot|soepgroente|wokgroente|roerbakgroente|vriesverse ?\w+ ?mix|"
            r"vaatwas|reiniger|schuurmiddel|toiletblok|wasverzachter|verfrisser|\bspray\b|doekjes|tabletten|wasmiddel|afwas|\bwc\b|"
            r"ajax|glorix|dreft|\bcif\b|\bfinish\b|robijn|marcel'?s|sprite|pepsi|\bcola\b|radler|seltzer|spritz|siroop|ice ?tea|"
            r"iced tea|monster|energy|vitamin|\bspa\b|sourcy|crystal clear|fristi|coolbest|juice|fruity|\bwijn\b|bavaria|grolsch|"
            r"gallo|slimpie|karvan|cévitam|fuze|lipton|sisi|charlie'?s|fruitwater|electrolyte|\btea\b|rooibos|pickwick|clipper|"
            r"\bshot\b|kombucha|fruittella|napoleon|kogels|hagelslag|praliné|brioche|rotsjes|barebells|\brings\b|cruesli|"
            r"overnight oats|baked oats|nature valley|upfront|foodmaker|\bbowl\b|pok[eé]|bolognese|carbonara|tikka|"
            r"filet americain|glitter|hutspot|opbak|aardappelschotel|toefjes|aardappel anders|pangasius|pangalicious|sardine|"
            r"sfoglie|rosbief|\bfuet\b|girasoli|verse pasta|\bnaan\b|scrocchi|friteslijn|grillgehakt|vleesbrood|gehaktbal|"
            r"smeerkaas|goudkuipje|balans 15|augurk|rooibos|pomelo|menthol|groentetopping|schotel|truffle|peijnenburg|"
            r"crunchers|tartellette|horsmakreel|paté|pate\b|kappertjes|mosselen|scones|granola|figuren|decoratie|lemonade|"
            r"cranberry|zoete herinneringen|san francisco|staafjes|stoofperen|herfstmix|sous-vide|gegrilde groente|fruitfunk|"
            r"skyr|sorbet|venco|zwartwitjes|jubes|petit beurre|\bverit\b|optimel|breaker|limited|caramel|"
            r"slofjes|\bgranen\b|basis voor|mesje|\bhema\b|vruchtenwijn|\bsoja\b|franui|bavarois|confitu|"
            r"appelsientje|fenegriek|rauwkost radijs|"
            r"pompoen\b|adult|houmous|koolhydraat|proteïne|eiwit|picos|crostini|croma|mousline|blue band|cordon|kluif")

RULES = [
    # ---- pasta, rice, grains, bread ----
    ("lasagne-sheets", r"lasagne ?bladen|lasagnebladen|lasagne ?vellen|\blasagne\b.*\b\d+ ?g\b", r"saus|bolognese|kip|groente|spinazie|schotel|vega|zalm|verse|mix|besciamella|bechamel"),
    ("spaghetti", r"\bspaghett(i|ini)\b", r"pompoen|fruit|aardbei|saus|bolognese|carbonara|courgette|groente|kit|vega"),
    ("penne", r"\bpenne\b", r"saus|kit"),
    ("macaroni", r"\bmac+aroni\b|elleboogjes|\bmaccheroni\b", r"saus|kaas|kit|cheese|mix|groente|vlinder"),
    ("fusilli", r"\bfusilli\b|spirelli", r"saus|kit"),
    ("short-grain-rice", r"sushi ?rijst|sushirijst|rijst voor rijstebrij|pudding ?rijst|rondkorrel|rijstebrij ?rijst", r"azijn|kit"),
    ("risotto-rice", r"risotto ?rijst|risottorijst|arborio|carnaroli", r"kit|funghi|paddenstoel|kaas"),
    ("basmati-rice", r"basmati", r"kit|curry|biryani"),
    ("jasmine-rice", r"jasmijn ?rijst|jasmine (rijst|rice)|fragrant jasmine|pandan ?rijst|pandanrijst", r"kit"),
    ("precooked-rice", r"magnetron ?rijst|express ?rijst|rijst.*\b(2 ?min|minuten)\b|voorgekookte rijst|gekookte rijst|rijst.*(zakje|pouch)|\bready ?to ?eat\b.*rijst", r"kit"),
    ("long-grain-rice", r"\b(witte |zilvervlies|langkorrel|surinaamse |parboiled )?rijst\b", r"basmati|jasmijn|jasmine|pandan|risotto|sushi|pudding|wafel|cracker|melk|drink|nasi|bami|azijn|papier|noedel|kit|mix|meel|bloem|rijstebrij|wilde|gele|zoetzure|kokos|noten|fragrant|kip"),
    ("instant-noodles", r"instant ?noodles|\bnissin\b|\bindomie\b|\bkoka\b|\bmama\b.*noodle|instant ramen|\bbuldak\b|\bnongshim\b|samyang|ramyun", r"kip|chicken|rund|beef|garnaal|shrimp|varken|pork|vis\b|seafood|krab|kimchi|tonkotsu|eend|duck|yakatori|yakitori"),
    ("ramen-noodles", r"\bramen\b", r"cup|instant|kit|bowl|bouillon|chicken|kip|buldak|samyang|spicy"),
    ("egg-noodles", r"\bmie\b|mie ?nestjes|mienestjes|eiermie|egg noodles|eiernoedels", r"goreng|kruiden|saus|bami|kit"),
    ("rice-noodles", r"rijst ?noedels|rice noodles|rijstvermicelli|rice vermicelli|pad thai noodles|rijstlinten|\bmihoen\b", r"kit|saus|goreng"),
    ("glass-noodles", r"glas ?noedels|glass noodles|mung ?bean|taugé ?noedels", r"kit"),
    ("couscous", r"\bcouscous\b", r"kit"),
    ("bulgur", r"bulgur|boelgoer|bulghur", None),
    ("instant-polenta", r"polenta|maismeel", r"friet|snack|kit"),
    ("precooked-cornmeal", r"harina ?p\.?a\.?n|\bp\.a\.n\.?(?=\s)|masarepa|\barepa|voorgekookte.*ma[iï]s ?meel", None),
    ("oats", r"havermout|\boats\b|havervlokken|haver ?vlokken|porridge", r"melk|drink|reep|cruesli|muesli|granola|\bbar\b|repen|cup|pap\b|kwark|barista|kaneel|blueberry|express"),
    ("flour", r"\b(tarwe)?bloem\b|patentbloem|zelfrijzend|plain flour|tarwemeel", r"mais|rijst|kokos|amandel|bak ?mix|\bmix\b|pannenkoek|brood ?mix|wafel|kruidnoten|zonnebloem"),
    ("rye-crispbread", r"knäckebröd|knackebrod|knäcke|crispbread|\bwasa\b", None),
    ("bagel", r"\bbagels?\b", None),
    ("rice-paper", r"rijstpapier|rice paper|spring roll wrappers", None),
    ("pita", r"\bpita", r"kip|gyros|shoarma|kruiden"),
    ("baguette", r"stokbrood|baguette", r"kruiden|knoflook|tapenade|stokbroodjes|salami|hawaii|bolognai|champignon|glutenvrij"),
    ("tortilla", r"tortilla|\bwraps?\b", r"nacho|kit|kruiden|saus|kip|chicken|caesar|schotel|garlic|herbs|paprika|chili|salsa|bieten|wortel|proteïne|protein|mini"),
    ("sliced-bread", r"\b(volkoren|tarwe|bruin|wit|witte|meergranen|tijger|casino|vloer|fijn volkoren|grof volkoren|spelt)? ?brood\b", r"stokbrood|pita|naan|rozijn|krenten|ontbijtkoek|knäcke|beschuit|bak ?mix|\bmix\b|broodmix|kruiden|broodjes|bollen|afbak|suiker|mais|banaan|kerst|paas|brood ?beleg|roggebrood|zuurdesem ?(starter)?|pain|focaccia|tortilla|flatbread|flat ?brood|vloerbrood|turks|libanees|chinois|cream|glutenvrij|gluten"),
    # ---- dairy & eggs ----
    ("mayonnaise", r"mayonaise|mayonnaise|\bmayo\b", r"sate|& |vega|vegan|plantaardig|knoflook|truffel|sriracha|chili|kerrie|curry|wasabi|frites|saus|zonder ei"),
    ("egg", r"\beieren\b|\bei\b|scharreleieren|vrije ?uitloop", r"slaatje|gevulde|pittig|noedel|\bmie\b|pasta|chocolade|paas|gekookte|gepelde|salade|spek|kaas|chips|shampoo"),
    ("plant-milk", r"haver ?drink|havermelk|oat ?drink|\boatly\b|haverdrink", r"yoghurt|\bijs\b|room|kwark|chocolade|choco|vanille"),
    ("coconut-milk", r"kokosmelk|kokosnootmelk|coconut milk|kokos ?melk", r"drink|yoghurt|\bijs\b|alpro|chocolade"),
    ("milk", r"\b(halfvolle|volle|magere|houdbare|verse|lactosevrije)? ?melk\b", r"vlokken|c[oô]te d'or|chocolade|choco|kokos|haver|soja|amandel|rijst|karnemelk|koffiemelk|gecondenseerd|poeder|drink|yoghurt|\bijs\b|vla|kaas|geiten|melkmeisje|koffie|zwanenhals"),
    ("butter", r"\b(room)?boter\b|roomboter", r"pinda|kruiden|knoflook|cacao|koek|appel|vloeibaar|margarine|halvarine|melange|croissant|ham|olijf|plantaardig"),
    ("greek-yogurt", r"griekse ?(stijl )?yoghurt|grieks(e)? ?yog|turkse yoghurt|greek ?(style )?yog", r"honing|aardbei|vanille|perzik|framboos|kers|bosvrucht|mango|granola|muesli|kwark|0%|drink|fruit|citroen|kokos"),
    ("yogurt", r"\byoghurt\b|\byogurt\b", r"griekse|grieks|turkse|drink|fruit|aardbei|vanille|perzik|kers|framboos|muesli|granola|\bijs\b|saus|dressing|kwark|skyr|soja|kokos|plantaardig|alpro|honing|mango|banaan|bosvrucht|citroen|limoen|chocola|stracciatella|appel|abrikoos|ananas|kiwi|pruim|perzik|biscuit|cruesli|\bkids\b|knijp|bulgaarse|monchou"),
    ("sour-cream", r"zure room|crème fra[iî]che|creme fraiche|sour cream", r"plantaardig|te gebruiken|saus|dressing|bieslook|kruiden|knoflook|\bui\b"),
    ("cream-cheese", r"roomkaas|philadelphia|cream cheese", r"kruiden|knoflook|garlic|herbs|bieslook|zalm|peper|honing|honey|vijg|komkommer|chocolade|bagel|taart|feta|paprika|chili|ananas|cranberry|ricotta|ham|kip|spek|boursin"),
    ("cooking-cream", r"kookroom|koksroom|culinaire room|crème culinaire|cooking cream|\bslagroom\b", r"spuitbus|taart|\bijs\b|vla|vegan|plantaardig|toef|luxe|royale"),
    ("cheddar", r"cheddar", r"saus|burger|kroket|spread|sticks|bites|chips|sambal|jalape|gehakt"),
    ("mozzarella", r"mozzarella", r"sticks|tomaat|panini|pizza|bites"),
    ("feta", r"\bfeta\b|fetakaas|salakis|witte kaas|feta-stijl", r"halloumi|plantaardig|roomkaas|olij|pasta|gemarineerd|olie|spinazie|tomaat|kruiden|crackers"),
    ("parmesan", r"parmigiano|parmezaan|parmesan", r"crackers|saus|pesto|kruiden|chips|olie"),
    ("gouda", r"\bgouda\b|goudse|\b(jong|oud|extra)? ?belegen\b|jonge kaas|geraspte kaas|kaasplakken|\bkaas\b.*\b(plakken|geraspt|blok)\b", r"smeer|kruiden|komijn|crackers|stengels|soufflé|cheddar|mozzarella|feta|parm|geiten|brie|camembert|zwitser|emmentaler|leerdammer|maasdammer|truffel|pesto|mosterd|brandnetel|chili|light|vega|vegan|plantaardig|kids|smeltkaas|vla|worst|ham|tosti|toast|cracker|soep|olijf"),
    # ---- cans & jars ----
    ("chopped-tomatoes", r"tomaten ?blokjes|tomatenblokjes|gehakte tomaten|gepelde tomaten|tomaten in blik|chopped tomatoes|tomaten ?stukjes|tomatenstukjes|tomates? concass", None),
    ("passata", r"passata|gezeefde tomaten", None),
    ("tomato-paste", r"tomaten ?puree|tomatenpuree|tomaten ?concentraat|geconcentreerde tomaten", None),
    ("chickpeas", r"kikkererwt|chickpeas|garbanzo", r"meel|hummus|humus|geroosterd|curry|falafel|pasta|crackers"),
    ("black-beans", r"zwarte bonen|black beans", r"saus"),
    ("baked-beans", r"baked beans|bonen in tomatensaus|witte bonen in tomaten", None),
    ("kidney-beans", r"kidney ?bonen|kidneybonen|rode bonen", r"chili|saus|mix"),
    ("white-beans", r"witte bonen|cannellini|boterbonen", r"tomatensaus|saus|spek"),
    ("precooked-lentils", r"linzen.*\b(blik|pot|gekookt|\d{3} ?ml|in water)\b|\b(hak|bonduelle)\b.*\blinzen\b|\bbruine linzen\b", r"gedroogd|pasta|curry|\bdal\b|crackers|chips"),
    ("red-lentils", r"rode linzen|linzen rood|red lentils|linzen.*\brood\b", r"pasta|curry|\bdal\b|crackers|chips|blik|\bpot\b|gekookt"),
    ("green-lentils", r"groene linzen|bruine linzen|beluga|\bpuy\b|linzen.*\bgroen\b|\blinzen\b", r"pasta|curry|\bdal\b|crackers|chips|blik|\bpot\b|gekookt|rood|rode"),
    ("tuna", r"tonijn", r"spread|pasta|sushi|saus|steak|filet|tartaar|wrap|crackers|vers"),
    ("olives", r"olijven", r"olie|brood|crackers|kaas|feta|tapenade|basilicum|knoflook|zoet|witte|pekel"),
    ("kimchi-vegan", r"kimchi.*(vegan|plantaardig)|(vegan|plantaardig).*kimchi", r"noedels|ramen|saus|soep"),
    ("kimchi", r"kimchi", r"noodle|noedels|ramen|saus|soep|mayo|vegan|plantaardig"),
    ("hummus", r"hummus|humus", r"crackers|wrap|bowl|pitabroodjes"),
    ("salsa", r"salsa", r"nacho|tortilla chips|kit|verde|mix|guacamole|cheese"),
    # ---- vegetables ----
    ("sweet-potato", r"zoete aardappel|\bbataat|aardappelen zoet", r"friet|frites|chips|puree|wedges"),
    ("potato", r"aardappel|\bkriel", r"puree|kroket|schijfjes|partjes|frites|friet|rösti|rosti|chips|gratin|zoet|zetmeel|\bmeel\b|wedges|gebakken|poffer|rozemarijn|kruiden|gekruid|roomboter|blokjes|smaak|stamppot|nest|bolletjes|roosjes|marsepein"),
    ("red-onion", r"rode ui(en)?\b", r"chutney|confit|gebakken|ingelegd|kruiden"),
    ("spring-onion", r"lente-?ui|bosui|\bbos ui", None),
    ("onion", r"\b(gele )?uien\b|\bui\b|\bgele ui", r"rode|lente|bosui|sjalot|gebakken|gefrituurd|gefruit|krokant|ringen|poeder|gedroogd|saus|chutney|kruiden|zilver|stoof|soep|room|bieslook"),
    ("garlic", r"knoflook", r"poeder|saus|boter|stokbrood|olie|olij|granulaat|pasta|gedroogd|zout|kruiden|mayo|zwarte|crème|tapenade|pers|stokbroodjes|garnalen|scampi|gember|champignon|boursin|paprika|tomat|molen|basilicum|worst"),
    ("cherry-tomatoes", r"cherry ?toma|snoep ?toma|cocktail ?toma|mini ?roma\b|mini ?roma tros|tomaatjes\b|kers ?tomaat", r"gedroogd|zongedroogd|saus|ingelegd|blik|gepeld|mozzarella|mutti|romaine"),
    ("tomato", r"\b(tros|vlees|roma|ronde|pruim)?tomat(en)?\b|\btomaat\b|trostomaten|vleestomaten|romatomaten", r"cherry|snoep|mini|cocktail|saus|blokjes|gepeld|passata|puree|gezeefd|gedroogd|ketchup|\bsap\b|pesto|olijf|mozzarella|frito|ingelegd|blik|pasta|basilicum|kruiden|paprika|gehakt|stukjes|concentraat|chutney|salsa|mix"),
    ("carrot", r"\bwortel(s|en|tjes)?\b|\bpeen\b|winterpeen|bospeen|waspeen|worteltjes|winterwortel", r"\bsap\b|erwt|julienne|rode biet|selderij|knol|pastinaak|tortilla|bloemkool"),
    ("paprika", r"paprikapoeder|paprika ?poeder|gerookte paprika|paprika ?gerookt|edelzoet|paprika ?gemalen|smoked paprika", r"chips|saus"),
    ("bell-pepper", r"\bpaprika'?s?\b|puntpaprika", r"poeder|gerookt|edelzoet|chips|saus|ketchup|kruiden|gedroogd|gegrild|geroosterd|ingelegd|gevuld|spread|chorizo|kip|tapenade|hummus|strips|puree|hete|milde paprika|\bkaas\b|\b\d{1,2} ?g\b|jalape|tortilla|roomkaas"),
    ("cucumber", r"komkommer", r"ingelegd|zuur|augurk|tzatziki|zoetzuur|roomkaas"),
    ("chili-flakes", r"chili ?vlokken|chilivlokken|chili flakes|peperoncino|cayenne|chili ?poeder|chilipoeder|chili powder|gedroogde chili", None),
    ("chili", r"rode peper|spaanse peper|chili ?peper|\bchili'?s\b|jalape[nñ]o|madame jeanette|\bpepers\b", r"plakjes|schijfjes|santa maria|banderos|special edition|kip|" r"saus|poeder|vlokken|flakes|olie|con carne|zwarte|witte|korrels|gemalen|molen|ingelegd|sambal|crackers|nootjes|kaas|ketchup|mayo|jam|chocolade|bonen"),
    ("spinach", r"spinazie", r"crème|creme|pasta|ravioli|quiche|lasagne|pesto|tortellini|feta|cannelloni|room|kaas|wrap|ham|smoothie"),
    ("kale", r"boerenkool", r"stamppot|worst|rookworst|met\b"),
    ("mushroom", r"champignon", r"knoflook|paté|saus|crème|ingelegd|gemarineerd|blik|\bpot\b|risotto|cup|room|ragout|tapenade|gevuld"),
    ("ginger", r"\bgember\b|gemberwortel|verse gember", r"poeder|gemalen|shot|bolus|ale|ingelegd|siroop|bolletjes|chocolade|kandij|confituur|jam|sushi|citroen|limoen|kurkuma|knoflook|honing|gedroogd|kombucha"),
    ("green-beans", r"sperzie ?bon|haricots? verts|sperzieboontjes|prinsessenbon|kousenband", r"zuur|ingelegd|salade|spek"),
    ("broccoli", r"broccoli", r"kaas|room|pasta|rijst|bloemkool"),
    ("cabbage", r"witte ?kool|wittekool|spitskool|savooie ?kool", r"koolsla|rauwkost|stamppot|zuurkool"),
    ("lettuce", r"\bsla\b|ijsbergsla|kropsla|romaine|little gem|bladsla|slamelange|eikenblad|veldsla|rucola|sla ?mix|slamix|snijsla|krulsla", r"dressing|saus|kip|tonijn|\bei\b|pasta|ham|kaas|olie"),
    ("celery", r"bleekselderij|stengel ?selderij|bleek ?selderij", r"zout|knol|\bsap\b|gedroogd"),
    ("zucchini", r"courgette", r"spaghetti|noedels|linten|spirali|pasta|gevuld|soep"),
    ("avocado", r"avocado", r"olie|guacamole|kruiden"),
    ("peas", r"doperwt|tuinerwt|\berwten\b|erwtjes", r"soep|wortel|peultjes|kikker|split|capucijn|grauwe|gedroogd|snack"),
    ("corn", r"\bma[iï]s(korrels)?\b|suikerma[iï]s|\bsweet ?corn", r"meel|wafel|tortilla|zetmeel|maizena|kolf|kolven|popcorn|flakes|polenta|olie|bloem|kip|brood|tarwe|\bwit\b|pasta|geroosterd|gezouten|bonen|\bmix\b|chili|glutenvrij"),
    # ---- fruit ----
    ("lemon-juice", r"citroensap", r"limonade"),
    ("lemon", r"\bcitroen(en)?\b", r"sap|rasp|melisse|gras|peper|olie|curd|marmelade|\bwater\b|yoghurt|tijm|azijn|thee|gember|honing|munt|siroop|frisdrank|tonic|kombucha|zeep|limoen|kwark|ice tea|vruchten"),
    ("lime", r"\blimoen(en)?\b|\blimes?\b", r"blik|zero|lemon|sap|blad|\bwater\b|pickle|frisdrank|gember|mojito|citroen|tonic|kombucha"),
    ("banana", r"\bbananen?\b|\bbanaan\b", r"brood|yoghurt|melk|chocolade|gedroogd|pannenkoek|bakbanaan|plantain|muesli|kwark|aardbei"),
    ("apple", r"\bappels?\b|\bappelen\b|elstar|jonagold|granny smith|pink lady|kanzi|goudrenet|braeburn|\bjazz\b|evelina|rode boskoop|golden delicious|royal gala|\bfuji\b|\btessa\b", r"\bsap\b|moes|stroop|flap|beignet|gedroogd|azijn|crumble|compote|ringen|cider|pencee|pastei|strudel|appeltaart|yoghurt|kwark|kaneel|rozijn|peer|wortel|gember|frisdrank|bol\b|kaas|tulband|knijp|siroop|perssap|cranberry"),
    ("frozen-mango", r"mango", r"\bsap\b|chutney|lassi|yoghurt|gedroogd|saus|curry|nectar|sorbet|kwark|passievrucht|ananas|smoothie|siroop|kombucha"),
    ("frozen-berries", r"bosvruchten|frambozen|blauwe bessen|rood fruit|zomerfruit|\bberries\b|bessen ?mix", r"jam|\bsap\b|yoghurt|siroop|kwark|muesli|granola|gedroogd|saus|confituur|cranberr|vruchtenhagel|skyr"),
    ("raisins", r"rozijnen|sultana", r"brood|bollen|krenten|muesli|cruesli|chocolade|studentenhaver|noten|rum|yoghurt"),
    # ---- dry goods ----
    ("split-peas", r"spliterwt|split ?peas", None),
    ("chia-seeds", r"\bchia", r"lijnzaad|pudding|repen|brood|crackers|muesli|granola|yoghurt"),
    ("walnuts", r"walnoten|walnoot|walnut", r"brood|olie|mix|studentenhaver|muesli|chocolade|kaas|honing|rozijn"),
    ("peanut-butter", r"pindakaas|peanut butter|pindapasta|pindacr[eè]me", r"reep|chocolade|cups|crackers|wafel|repen|cruesli|granola"),
    ("peanuts", r"\bpinda'?s\b|\bpinda\b|\bpeanuts?\b", r"kaas|saus|sate|saté|boter|chocolade|m&m|olie|reep|cocktail|borrel|japanse|gecoat|knabbel|honing|honey|rotsjes|krokant|mix|studentenhaver|cruesli|repen|pepsels|notenpasta|amandel|kruiden|salty"),
    ("sesame-seeds", r"sesamzaad|sesam ?zaad|sesame seeds", r"olie|crackers|brood|reep|pasta"),
    # ---- meat, fish & tofu ----
    ("silken-tofu", r"zijde ?tofu|zijdetofu|zijden tofu|silken|zachte tofu", None),
    ("tofu", r"\btofu\b", r"reepjes|asian|nuggets|bites|crispy|spread|sat[eé]|curry|loempia|wok|mix|gemarineerd|blokjes ?(gekruid|gemarineerd)|teriyaki|bbq|kruiden|smaak"),
    ("roast-chicken", r"gebraden kip|kip aan het spit|pulled chicken|kip ?gegaard|gegaarde kip|kipreepjes gegaard|kipstukjes gegaard|gegrilde kipstukjes|gegrilde kipreepjes", r"beleg|plakjes|wrap|broodje|mexicaanse|kluif"),
    ("chicken-thigh", r"kippendij|kipdij|dijfilet|dijvlees|kip ?dijen", r"plakjes|beleg|gerookt|gegrild|gebraden|tandoori|shoarma|gyros|sat[eé]|teriyaki|piri|bbq|kebab|gemarineerd|kruiden|honing|spies|spiesjes|pesto|ketjap|cajun|tikka"),
    ("chicken-breast", r"kip ?filetreepjes|kipfilet|kippenfilet|kippenborst|kipborst|chicken breast", r"wahid|marhaba|aldelis|flinterdun|roasted|minder vet|\b(1\d\d|[1-9]\d) ?g\b|plakjes|beleg|vleeswaren|gerookt|gegrild|gebraden|salade|cordon|krokant|sat[eé]|sticks|shoarma|tandoori|pesto|honing|teriyaki|bbq|tikka|kebab|gyros|kerrie|piri|smaak|spies|spiesjes|gemarineerd|kruiden|cajun|pulled|ketjap|mini|knabbel|gegaard|filetlapjes ?(gekruid)?|stukjes ?gegaard|reepjes ?gegaard|beenham|achterham|wrap|vega"),
    ("minced-beef", r"rundergehakt|runder ?gehakt|gehakt.*\brund|ground beef", r"ballen|balletjes|\bbal\b|saus|kruiden|\bmix\b|lasagne|schotel|halfom|half om half|vega|plantaardig|taco|varken|kip|gekruid|chili|spies|cevapcici|kebab"),
    ("beef-strips", r"rund ?reepjes|runderreepjes|biefstukreepjes|rundvleesreepjes|runder ?reepjes|wokreepjes.*rund|rund.*wokreepjes|biefstukpuntjes|biefstuk ?puntjes|rundvlees ?reepjes", r"gemarineerd|saus|kruiden|teriyaki|bbq|shoarma|gyros|ketjap"),
    ("smoked-sausage", r"rookworst|smoked sausage", r"vega|vegetarisch|plantaardig|broodje|stamppot|erwtensoep|mini|knak|\bhema\b|kip"),
    ("pancetta", r"pancetta", r"pizza|chips"),
    ("bacon", r"spekjes|spekblokjes|ontbijtspek|\bbacon\b|spekreepjes|baconreepjes|gerookte spek|spek ?reepjes", r"vivera|vega|crispy|chips|saus|kaas|vega|plantaardig|pizza|smaak|wrap|knabbel|crisps|bits|kip|kalkoen|buikspek|katenspek|kruiden"),
    ("smoked-salmon", r"gerookte zalm|zalm.*gerookt|smoked salmon|zalmsnippers", r"plantaardig|warmgerookt|flakes|pasta|wrap|kaas|roomkaas|crackers|sushi|beleg ?salade"),
    ("salmon-fillet", r"zalmfilet|zalm ?filet|zalmmoot|zalmmoten|salmon fillet|\bzalm\b.*\b(filet|moot|portie|porties)\b", r"gerookt|sushi|pasta|wrap|tartaar|blik|saus|stick|gravad|beleg|snippers|kruiden|teriyaki|honing|pesto|spies|gemarineerd|roomsaus|ovenschotel|plantaardig|vivera"),
    ("cod-fillet", r"kabeljauw", r"kibbeling|lekkerbek|stick|krokant|saus|roomsaus|kruiden|ovenschotel|bites|vissticks|lever"),
    ("prawns", r"garnalen|scampi|gamba|prawns|shrimps?", r"chips|kroepoek|cocktail|saus|dumpling|gyoza|pasta|sushi|loempia|tempura|noodles|spies|spiesjes|knoflook|grijze|hollandse|noordzee|pittig|kruiden|chili|wok|kerrie|curry|mix|vissticks|cracker"),
    ("herring", r"\bharing\b|\bmaatjes|hollandse nieuwe", r"in tomatensaus|rolmops|zure|bokking|gerookt|\bzuur\b|room|kerrie|mosterd|wijn|filets in|sardine"),
    # ---- sauces ----
    ("ketjap-manis", r"ketjap|kecap", r"\bmix\b|bami|babi|kip|marinade|sat[eé]|asin|chicken"),
    ("soy-sauce", r"soja ?saus|sojasaus|soy ?sauce|\bshoyu\b|\btamari\b|kikkoman", r"ketjap|teriyaki|marinade|wok|zoet|kip|dressing|oester|vis|knoflook|gember|sushi ?(set|box)|honing|sesam"),
    ("miso-paste", r"\bmiso\b", r"ramen|dressing|instant|cup|noodles|marinade|mayo|boter|caramel"),
    ("sambal", r"sambal", r"cheddar|eru|manis|brandal|javaanse|kip|mayo|vlees|ikan|goreng|udang|ayam|badjak|bajak|ketchup|saus|chips|pinda|katjang|terasi|trassi"),
    ("harissa", r"harissa", r"mayo|kip|hummus|saus|olie"),
    ("green-curry-paste", r"groene curry ?pasta|green curry paste|groene currypasta|curry ?pasta groen|thai green curry paste", r"kit|saus|kokos"),
    ("peanut-butter-dupe-guard", r"^$", None),
    ("tahini", r"tahin|tahini|sesampasta", r"halva|dressing|saus|hummus|pistache"),
    ("vegetable-stock", r"groentebouillon|groente ?bouillon|bouillon.*groente|groente ?fond|groentefond|vegetarische bouillon|bouillon.*vegetari|plantaardige bouillon", r"kip|rund|vis|vlees|kalf|ossenstaart|pho|ramen"),
    ("rice-vinegar", r"rijst ?azijn|rijstazijn|rice vinegar|sushi ?azijn", None),
    ("vinegar", r"wijnazijn|witte wijn ?azijn|witte azijn|natuurazijn|\bazijn\b", r"balsamico|appel|rijst|frambo|crème|creme|dressing|kruiden|schoonmaak|reinig|ontkalk|dragon|sherry|rode wijn|wijnazijn rood|sushi|augurk|zilver|tafelzuur|chips|spray|glans|geel|kappertjes|mosselen|\bin\b"),
    ("honey", r"\bhoning\b|\bhoney\b", r"peanut|pinda|mosterd|drop|yoghurt|graan|cruesli|muesli|granola|cornflakes|nootjes|pinda|kip|saus|dressing|marinade|bbq|ham|melk|kaas|cereal|loops|pops|grieks|kwark|reep|sesam|citroen|gember|siroop|tijm|vlees|zalm|cashew|amandel|walnoot|walnoten|noten|wafel|ontbijtkoek|crackers|bonbon|keelpastille|zeep|lip|shampoo|thee|mustard|bear|beer|knots|ijs"),
    # ---- basics & baking ----
    ("salt", r"\bzout\b|zeezout|keukenzout|tafelzout|jodiumzout|zeezoutvlokken|himalaya ?zout|grof zout", r"ongezouten|gezouten|kruiden|knoflook|selderij|\bui\b|peper|vaatwas|strooi|pekel|pinda|cashew|chips|drop|haring|boter|caramel|karamel|truffel|chocolade|crackers|noten|vlees|zoutarm|vervanger|dropjes|amandel|pistache|wafel|popcorn|bagels?|pretzel|kaas|soep|bouillon|olijf|zoutjes|stengels|knots"),
    ("pepper", r"zwarte peper|peper ?gemalen|gemalen peper|peperkorrels|peper ?molen|pepermolen|black pepper|peper zwart|\bpeper\b(?!.*(rode|spaanse|chili))", r"saus|chips|kaas|sla|biefstuk|steak|crackers|salami|makreel|\bmix\b|kruiden|citroen|roze|witte|\bwit\b|bonte|rode|spaanse|chili|sambal|munt|pepermunt|koek|noten|pinda|ham|worst|zalm|cayenne|cashew|filet|kip|jalape|chipotle|groene"),
    ("olive-oil", r"olijfolie|olive oil", r"spray|chips|tonijn|sardine|in olijfolie|tomat|olijven|knoflook|basilicum|truffel|chili|citroen|kruiden|zeep|crackers|pesto|tapenade|feta|ansjovis|artisjok|zongedroogd|mozzarella|makreel|paprika|champignon|haring|bonen|kikkererwt|mosselen|inktvis|zalm|bakken ?en ?braden"),
    ("sunflower-oil", r"zonnebloemolie|zonnebloem ?olie|sunflower oil|koolzaadolie|raapzaadolie|plantaardige olie", r"spray|chips|tonijn|in zonnebloemolie|sardine|vis\b|makreel|margarine|halvarine|mayo|zalm|kip|paprika|champignon"),
    ("sugar", r"kristalsuiker|basterdsuiker|witte suiker|fijne (kristal)?suiker|\bsuiker\b", r"poeder|vanille|kandij|klont|parel|gelei|zonder|suikervrij|vrij|brood|stroop|koek|wafel|snoep|spek|mais|spin|werk|kaneel|cane|riet|kokos|bloesem|0%|minder|zoetstof|stevia|biet|gember|kristallen|lollie|hagel|ijs|bonbon|drop|nougat|kauwgom|fudge|karamel|caramel|toffee|room|chocolade|cola|limonade|siroop|frisdrank"),
    ("baking-powder", r"bakpoeder|baking powder", None),
    ("dark-chocolate", r"\b(puur|pure)\b.*chocolade|chocolade.*\b(puur|pure)\b|\b(70|72|74|85|90)%|dark chocolate|bakchocolade|cooking chocolate", r"flakes|koek|biscuit|hagel|vlokken|pasta|cruesli|muesli|granola|rijstwafel|bonbon|mousse|vla|\bijs\b|melk|\bwit\b|witte|hazelnoot|noten|amandel|karamel|zeezout|mint|sinaasappel|framboos|chili|kokos|croissant|wafel|stick|reepjes|pinda|letters|eitjes|kerst|paas|beertjes|drops|\bbars?\b|crispy|rozijn|cranberry|gember|cacao|repen|mini|kruidnoten|pepernoten|staaf|bladerdeeg|kersen|banaan|appel|druiven|sinterklaas|figuur|kikker|truffels|amandelen|cacaonibs|knijp|zand|meel|rijst|rice|krokant|tablet|melkchocolade|koffie|espresso|vanille|praline|bonbons|aardbei|stracciatella|ijsjes|yoghurt|toffee|nougat|hazelnoten|cashew|gezouten"),
    ("cocoa-powder", r"cacao ?poeder|cacaopoeder|cocoa powder|\bcacao ?poeder\b", r"drink|chocomel|choco|reep|nibs|boter|bonen|melk|instant|chocolademelk|koek|repen|hagel|vlokken|pasta|cruesli|muesli|granola|pinda|noten|kokos|koffie|zeep|lip|thee|ijs|fudge|bonbon|drop|chocolade|puur|pure|70%|85%|bites|balls|snack|eiwit|protein|shake"),
    # ---- spices ----
    ("cumin", r"komijn|\bcumin\b|\bjeera\b", r"kaas|leidse|gouda|brood|nagel|belegen|\d\d\+"),
    ("cinnamon", r"kaneel|cinnamon", r"havermout|koek|broodje|\brol\b|rollen|thee|suiker|appel|ontbijtkoek|cruesli|muesli|granola|wafel|beschuit|speculaas|kraker|krakeling|drop|kauwgom|bolletjes|cereal|melk|stroop|siroop|bun|knots|chocolade|rozijn|noten|amandel|pinda|kruidnoten|pepernoten|hagel|vlokken|cracker|reep|bar|repen|yoghurt|kwark|latte|koffie|chai"),
    ("turmeric", r"kurkuma|geelwortel|turmeric", r"thee|shot|latte|drank|capsule|supplement|gember|zwarte peper"),
    ("dried-oregano", r"oregano", r"pizza|olie|saus|chips|crackers|\bmix\b"),
    ("curry-powder", r"kerrie ?poeder|kerriepoeder|curry ?poeder|currypoeder|curry powder|\bkerrie\b", r"saus|ketchup|worst|kip|ketjap|pasta|paste|mix voor|mayo|ragout|rijst|groene|rode|gele|thai|soep|vis|haring|madras ?saus|bouillon|eieren"),
    ("garam-masala", r"garam masala", None),
    ("jerk-seasoning", r"\bjerk\b", r"saus|kip|marinade"),
    # ---- herbs ----
    ("parsley", r"peterselie", r"gedroogd|knoflook"),
    ("mint", r"\bmunt\b|verse munt|muntblad", r"pepermunt|kauwgom|chocolade|mentos|thee"),
    ("basil", r"basilicum", r"gedroogd|pesto|saus|tomat|olie|olij|mozzarella"),
    ("coriander", r"koriander", r"gemalen|zaad|poeder|gedroogd"),
]
RULES = [r for r in RULES if r[0] != "peanut-butter-dupe-guard"]

# Dirk URLs carry a category; whole aisles that never hold recipe ingredients are skipped.
# Dirk: only these aisles (path after /boodschappen/) can hold recipe ingredients.
DIRK_AISLES = {"aardappelen-groente-fruit", "brood-beleg-koek/afbakbrood", "brood-beleg-koek/beschuit-crackers",
               "brood-beleg-koek/brood", "brood-beleg-koek/broodbeleg", "diepvries/diepvries-groente",
               "diepvries/diepvries-fruit-deeg", "diepvries/diepvries-vis", "diepvries/diepvries-vlees",
               "dranken-sap-koffie-thee/houdbare-zuivel", "maaltijden-salades-tapas/tapas",
               "maaltijden-salades-tapas/houdbare-maaltijden", "maaltijden-salades-tapas/houdbare-soepen",
               "maaltijden-salades-tapas/salades", "snacks-snoep/noten-pinda-s", "vlees-vis/gehakt-worst",
               "vlees-vis/halal-vlees-kip", "vlees-vis/kip-kalkoen", "vlees-vis/rundvlees", "vlees-vis/varkensvlees",
               "vlees-vis/vegetarisch", "vlees-vis/vis", "vlees-vis/visconserven", "vlees-vis/vleesconserven", "voorraadkast", "zuivel-kaas/biologisch-zuivel-kaas",
               "zuivel-kaas/boter-margarine", "zuivel-kaas/eieren", "zuivel-kaas/kaas-gesneden", "zuivel-kaas/kaas-stuk",
               "zuivel-kaas/lactosevrije-zuivel", "zuivel-kaas/melk-karnemelk", "zuivel-kaas/overige-kazen",
               "zuivel-kaas/slagroom-kookroom", "zuivel-kaas/yoghurt-kwark-pap"}


# ---------- Matching ----------
C = [(i, re.compile(inc), re.compile(ex) if ex else None) for i, inc, ex in RULES]
GEX = re.compile(FOODS_EX)
assert all(i in ING for i, _, _ in C), [i for i, _, _ in C if i not in ING]
# Global words that are fine for a given ingredient (e.g. "Sushi rice" is rice, "Haring met uitjes" is herring).
ALLOW_GLOBAL = {"plant-milk": r"drink", "coconut-milk": r"drink", "vegetable-stock": r"soep", "lettuce": r"salade",
                "hummus": r"dip|spread|crackers", "salsa": r"dip", "short-grain-rice": r"sushi", "rice-vinegar": r"sushi",
                "baked-beans": r"saus", "herring": r"met|uitjes", "green-curry-paste": r"pasta",
                "peanut-butter": r"met", "chopped-tomatoes": r"met", "pepper": r"met", "salt": r"met", "honey": r"met",
                "cherry-tomatoes": r"snack", "cucumber": r"snack", "carrot": r"snack", "bell-pepper": r"snack", "celery": r"snack",
                "mayonnaise": r"knijp", "lettuce": r"baby|salade", "spinach": r"baby", "pita": r"broodje|maaltijd",
                "dark-chocolate": r"reep|\\breep\\b", "greek-yogurt": r"high protein", "cooking-cream": r"soep",
                "prawns": r"roerbak", "egg-noodles": r"roerbak"}

def match(name):
    n = " ".join(name.replace("\xa0", " ").lower().split())
    for iid, inc, ex in C:
        if inc.search(n) and not (ex and ex.search(n)):
            bad = [g.group(0) for g in GEX.finditer(n) if not (iid in ALLOW_GLOBAL and re.fullmatch(ALLOW_GLOBAL[iid], g.group(0).strip()))]
            return (None, f"global:{bad[0]}:{iid}") if bad else (iid, None)
    return None, None

def aisle_ok(url):
    p = url.split("/")
    return p[4] in DIRK_AISLES or "/".join(p[4:6]) in DIRK_AISLES

def main(jumbo_path, dirk_path):
    out = ROOT / "data" / "scraped"; out.mkdir(parents=True, exist_ok=True)
    review = []
    J = [l for l in open(jumbo_path, encoding="utf-8") if l.strip()]
    keep_j = []
    for l in J:
        r = json.loads(l); iid, _ = match(r["name"])
        if iid: keep_j.append(l if l.endswith("\n") else l + "\n"); review.append(("jumbo", r["sku"], r["name"], r["price"], iid))
    raw = open(dirk_path, encoding="utf-8", newline="").read()
    lines = raw.splitlines(keepends=True); rows = list(csv.DictReader(raw.splitlines()))
    keep_d = [lines[0]]
    for k, r in enumerate(rows):
        iid, _ = match(r["name"])
        if iid and aisle_ok(r["url"]):
            keep_d.append(lines[k + 1]); review.append(("dirk", r["sku"], r["name"], r["price"], iid))
    open(out / "jumbo_filtered.jsonl", "w", encoding="utf-8").writelines(keep_j)
    open(out / "dirk_prices_filtered.csv", "w", encoding="utf-8", newline="").writelines(keep_d)
    with open(out / "product-ingredient-map.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f); w.writerow(["store", "sku", "name", "price", "ingredient_id"])
        w.writerows(sorted(review, key=lambda x: (x[4], x[0], x[2])))
    print(f"jumbo {len(keep_j)}/{len(J)} | dirk {len(keep_d) - 1}/{len(rows)} | ingredients covered {len({r[4] for r in review})}")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
