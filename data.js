// Curated example data for the prototype. Costs are rough per-serving estimates
// based on Dutch supermarket prices, not live offers.
//
// Ingredient flags drive the diet filters, so a recipe's diet is derived from
// what's in it instead of being typed by hand:
//   meat, fish, dairy, egg, honey -> not vegan;  meat, fish -> not vegetarian
//   gluten -> not gluten-free;                   dairy -> not dairy-free
//
// Salt, pepper, oil and water are assumed to be in every kitchen and are not listed.

window.COOLY = {
  INGREDIENTS: [
    { id: 'pasta', name: 'Pasta', emoji: '🍝', flags: ['gluten'], aliases: ['spaghetti', 'penne', 'macaroni'] },
    { id: 'rice', name: 'Rice', emoji: '🍚' },
    { id: 'noodles', name: 'Noodles', emoji: '🍜', flags: ['gluten'], aliases: ['ramen', 'mie'] },
    { id: 'bread', name: 'Bread', emoji: '🍞', flags: ['gluten'], aliases: ['toast', 'brood'] },
    { id: 'tortilla', name: 'Tortillas', emoji: '🫓', flags: ['gluten'], aliases: ['wraps'] },
    { id: 'oats', name: 'Oats', emoji: '🥣', flags: ['gluten'], aliases: ['oatmeal', 'havermout'] },
    { id: 'egg', name: 'Eggs', emoji: '🥚', flags: ['egg'], aliases: ['egg'] },
    { id: 'onion', name: 'Onion', emoji: '🧅', aliases: ['onions', 'ui'] },
    { id: 'garlic', name: 'Garlic', emoji: '🧄', aliases: ['knoflook'] },
    { id: 'tomato', name: 'Tomatoes', emoji: '🍅', aliases: ['tomato', 'cherry tomatoes'] },
    { id: 'canned-tomatoes', name: 'Canned tomatoes', emoji: '🥫', aliases: ['tinned tomatoes', 'passata', 'tomato sauce'] },
    { id: 'potato', name: 'Potatoes', emoji: '🥔', aliases: ['potato', 'aardappel'] },
    { id: 'carrot', name: 'Carrots', emoji: '🥕', aliases: ['carrot', 'wortel'] },
    { id: 'bell-pepper', name: 'Bell pepper', emoji: '🫑', aliases: ['paprika', 'capsicum'] },
    { id: 'spinach', name: 'Spinach', emoji: '🥬', aliases: ['spinazie'] },
    { id: 'broccoli', name: 'Broccoli', emoji: '🥦' },
    { id: 'mushroom', name: 'Mushrooms', emoji: '🍄', aliases: ['mushroom', 'champignons'] },
    { id: 'cucumber', name: 'Cucumber', emoji: '🥒', aliases: ['komkommer'] },
    { id: 'avocado', name: 'Avocado', emoji: '🥑' },
    { id: 'corn', name: 'Sweetcorn', emoji: '🌽', aliases: ['corn', 'mais'] },
    { id: 'peas', name: 'Frozen peas', emoji: '🫛', aliases: ['peas', 'doperwten'] },
    { id: 'lemon', name: 'Lemon', emoji: '🍋', aliases: ['lime', 'citroen'] },
    { id: 'banana', name: 'Bananas', emoji: '🍌', aliases: ['banana'] },
    { id: 'ginger', name: 'Ginger', emoji: '🫚', aliases: ['gember'] },
    { id: 'chili', name: 'Chili', emoji: '🌶️', aliases: ['chilli', 'chili flakes', 'sambal'] },
    { id: 'chickpeas', name: 'Chickpeas', emoji: '🫘', aliases: ['garbanzo', 'kikkererwten'] },
    { id: 'lentils', name: 'Lentils', emoji: '🫘', aliases: ['red lentils', 'linzen'] },
    { id: 'black-beans', name: 'Black beans', emoji: '🫘', aliases: ['beans', 'kidney beans'] },
    { id: 'tofu', name: 'Tofu', emoji: '🍢' },
    { id: 'chicken', name: 'Chicken', emoji: '🍗', flags: ['meat'], aliases: ['kip', 'chicken breast'] },
    { id: 'bacon', name: 'Bacon', emoji: '🥓', flags: ['meat'], aliases: ['spekjes', 'pancetta'] },
    { id: 'tuna', name: 'Canned tuna', emoji: '🐟', flags: ['fish'], aliases: ['tuna', 'tonijn'] },
    { id: 'cheese', name: 'Grated cheese', emoji: '🧀', flags: ['dairy'], aliases: ['cheese', 'kaas', 'gouda'] },
    { id: 'parmesan', name: 'Parmesan', emoji: '🧀', flags: ['dairy'], aliases: ['parmigiano'] },
    { id: 'feta', name: 'Feta', emoji: '🧀', flags: ['dairy'] },
    { id: 'milk', name: 'Milk', emoji: '🥛', flags: ['dairy'], aliases: ['melk'] },
    { id: 'butter', name: 'Butter', emoji: '🧈', flags: ['dairy'], aliases: ['boter'] },
    { id: 'coconut-milk', name: 'Coconut milk', emoji: '🥥', aliases: ['kokosmelk'] },
    { id: 'peanut-butter', name: 'Peanut butter', emoji: '🥜', aliases: ['pindakaas'] },
    { id: 'soy-sauce', name: 'Soy sauce', emoji: '🍶', flags: ['gluten'], aliases: ['ketjap', 'soya'] },
    { id: 'curry-paste', name: 'Curry paste', emoji: '🍛', aliases: ['curry'] },
    { id: 'honey', name: 'Honey', emoji: '🍯', flags: ['honey'], aliases: ['honing'] },
  ],

  // Shown when the search bar is focused but empty, so people can pick instead of recall.
  COMMON: ['egg', 'pasta', 'rice', 'onion', 'garlic', 'canned-tomatoes', 'potato', 'cheese'],

  RECIPES: [
    {
      id: 'pomodoro', name: 'Pasta al pomodoro', emoji: '🍝', hue: 8,
      time: 20, cost: 1.1, popularity: 98,
      ingredients: ['pasta', 'canned-tomatoes', 'garlic', 'onion'],
      steps: [
        'Bring a big pot of salted water to the boil and cook the pasta.',
        'Meanwhile, soften the chopped onion and garlic in oil for 5 minutes.',
        'Add the canned tomatoes, season and simmer for 10 minutes.',
        'Drain the pasta, keeping a splash of the water, and toss it through the sauce.',
      ],
    },
    {
      id: 'fried-rice', name: 'Egg fried rice', emoji: '🍚', hue: 42,
      time: 15, cost: 1.0, popularity: 95,
      ingredients: ['rice', 'egg', 'peas', 'carrot', 'soy-sauce', 'garlic'],
      steps: [
        'Use cold, cooked rice (yesterday\'s is perfect).',
        'Fry the garlic and diced carrot in a hot pan for 2 minutes.',
        'Push everything aside, scramble the eggs, then mix in.',
        'Add the rice and peas, stir-fry for 4 minutes and finish with soy sauce.',
      ],
    },
    {
      id: 'shakshuka', name: 'Shakshuka', emoji: '🍳', hue: 18,
      time: 25, cost: 1.6, popularity: 92,
      ingredients: ['egg', 'canned-tomatoes', 'onion', 'bell-pepper', 'garlic', 'chili'],
      steps: [
        'Soften the onion and sliced pepper in a wide pan for 8 minutes.',
        'Add garlic and chili, then the canned tomatoes. Simmer for 10 minutes.',
        'Make small wells and crack the eggs into them.',
        'Cover and cook gently until the whites are set. Eat with bread if you have it.',
      ],
    },
    {
      id: 'chickpea-curry', name: 'Chickpea & spinach curry', emoji: '🍛', hue: 36,
      time: 30, cost: 1.9, popularity: 90,
      ingredients: ['chickpeas', 'coconut-milk', 'curry-paste', 'onion', 'garlic', 'spinach', 'rice'],
      steps: [
        'Start the rice.',
        'Fry the onion and garlic, then stir in the curry paste for 1 minute.',
        'Add the drained chickpeas and coconut milk. Simmer for 15 minutes.',
        'Stir in the spinach until it wilts. Serve over the rice.',
      ],
    },
    {
      id: 'peanut-noodles', name: 'Peanut noodles', emoji: '🍜', hue: 28,
      time: 15, cost: 1.3, popularity: 88,
      ingredients: ['noodles', 'peanut-butter', 'soy-sauce', 'garlic', 'carrot', 'cucumber'],
      steps: [
        'Cook the noodles and rinse them under cold water.',
        'Whisk peanut butter, soy sauce, grated garlic and a splash of hot water.',
        'Cut the carrot and cucumber into thin sticks.',
        'Toss everything together. Works warm or cold.',
      ],
    },
    {
      id: 'lentil-soup', name: 'Red lentil soup', emoji: '🥣', hue: 22,
      time: 35, cost: 0.9, popularity: 84,
      ingredients: ['lentils', 'carrot', 'onion', 'canned-tomatoes', 'garlic'],
      steps: [
        'Chop the onion and carrot and soften them in oil for 5 minutes.',
        'Add garlic, the rinsed lentils, the tomatoes and 1 litre of water.',
        'Simmer for 25 minutes until the lentils fall apart.',
        'Blend roughly or leave chunky. Season well.',
      ],
    },
    {
      id: 'tortilla-espanola', name: 'Spanish omelette', emoji: '🥔', hue: 48,
      time: 30, cost: 0.8, popularity: 82,
      ingredients: ['egg', 'potato', 'onion'],
      steps: [
        'Slice the potatoes and onion thinly.',
        'Cook them slowly in plenty of oil for 15 minutes until soft, then drain.',
        'Beat the eggs, mix in the potatoes and pour back into the pan.',
        'Cook on low heat, flip with a plate, and cook the other side for 3 minutes.',
      ],
    },
    {
      id: 'carbonara', name: 'Pasta carbonara', emoji: '🥓', hue: 38,
      time: 20, cost: 1.8, popularity: 80,
      ingredients: ['pasta', 'egg', 'bacon', 'parmesan', 'garlic'],
      steps: [
        'Cook the pasta in salted water.',
        'Fry the bacon with the garlic until crisp.',
        'Whisk the eggs with the grated parmesan and lots of pepper.',
        'Off the heat, toss the pasta with the bacon, then the egg mix and a splash of pasta water.',
      ],
    },
    {
      id: 'bean-tacos', name: 'Black bean tacos', emoji: '🌮', hue: 90,
      time: 15, cost: 1.7, popularity: 78,
      ingredients: ['tortilla', 'black-beans', 'corn', 'avocado', 'lemon', 'onion'],
      steps: [
        'Warm the beans and corn in a pan with a pinch of salt.',
        'Mash the avocado with lemon juice.',
        'Finely chop the onion.',
        'Warm the tortillas and fill them with everything.',
      ],
    },
    {
      id: 'overnight-oats', name: 'Overnight oats', emoji: '🫙', hue: 32,
      time: 5, cost: 0.6, popularity: 76,
      ingredients: ['oats', 'milk', 'banana', 'peanut-butter', 'honey'],
      steps: [
        'Mix the oats and milk in a jar.',
        'Stir in a spoon of peanut butter and some honey.',
        'Leave in the fridge overnight.',
        'Top with sliced banana in the morning.',
      ],
    },
    {
      id: 'tuna-pasta', name: 'Tuna tomato pasta', emoji: '🐟', hue: 200,
      time: 20, cost: 1.5, popularity: 74,
      ingredients: ['pasta', 'tuna', 'canned-tomatoes', 'onion', 'cheese'],
      steps: [
        'Cook the pasta.',
        'Soften the onion, add the tomatoes and simmer for 8 minutes.',
        'Flake in the drained tuna and warm through.',
        'Mix with the pasta and top with cheese.',
      ],
    },
    {
      id: 'veggie-stirfry', name: 'Tofu veggie stir-fry', emoji: '🥦', hue: 120,
      time: 20, cost: 2.2, popularity: 72,
      ingredients: ['tofu', 'broccoli', 'bell-pepper', 'carrot', 'soy-sauce', 'ginger', 'garlic', 'rice'],
      steps: [
        'Start the rice. Press the tofu dry and cut it into cubes.',
        'Fry the tofu until golden, then set it aside.',
        'Stir-fry the vegetables with ginger and garlic for 5 minutes.',
        'Return the tofu, add soy sauce and serve over rice.',
      ],
    },
    {
      id: 'chili-sin-carne', name: 'Chili sin carne', emoji: '🌶️', hue: 2,
      time: 35, cost: 1.6, popularity: 70,
      ingredients: ['black-beans', 'canned-tomatoes', 'onion', 'garlic', 'bell-pepper', 'corn', 'chili', 'rice'],
      steps: [
        'Start the rice.',
        'Soften the onion, pepper, garlic and chili for 8 minutes.',
        'Add the beans, corn and tomatoes and simmer for 20 minutes.',
        'Serve over rice. Freezes well, so make a big batch.',
      ],
    },
    {
      id: 'quesadilla', name: 'Chicken quesadilla', emoji: '🫓', hue: 30,
      time: 20, cost: 2.4, popularity: 68,
      ingredients: ['tortilla', 'chicken', 'cheese', 'bell-pepper', 'onion'],
      steps: [
        'Cut the chicken into strips and fry it until cooked through.',
        'Add the sliced pepper and onion and cook for 4 minutes.',
        'Fill half of each tortilla with the mix and cheese, then fold.',
        'Toast in a dry pan for 2 minutes per side.',
      ],
    },
    {
      id: 'avocado-toast', name: 'Avocado toast & egg', emoji: '🥑', hue: 95,
      time: 10, cost: 1.4, popularity: 66,
      ingredients: ['bread', 'avocado', 'lemon', 'egg', 'chili'],
      steps: [
        'Toast the bread.',
        'Mash the avocado with lemon juice and salt.',
        'Fry or poach the egg.',
        'Spread, top with the egg and a pinch of chili.',
      ],
    },
    {
      id: 'mushroom-risotto', name: 'Mushroom risotto', emoji: '🍄', hue: 34,
      time: 40, cost: 2.1, popularity: 62,
      ingredients: ['rice', 'mushroom', 'onion', 'garlic', 'parmesan', 'butter'],
      steps: [
        'Fry the sliced mushrooms in butter until golden, then set them aside.',
        'Soften the onion and garlic, add the rice and stir for 1 minute.',
        'Add hot water a ladle at a time, stirring, for about 20 minutes.',
        'Stir in the mushrooms, parmesan and a knob of butter.',
      ],
    },
    {
      id: 'greek-salad', name: 'Greek salad', emoji: '🥗', hue: 140,
      time: 10, cost: 1.9, popularity: 58,
      ingredients: ['tomato', 'cucumber', 'feta', 'onion', 'lemon'],
      steps: [
        'Cut the tomatoes and cucumber into chunks.',
        'Slice the onion very thinly.',
        'Dress with lemon juice, oil and salt.',
        'Crumble the feta on top.',
      ],
    },
    {
      id: 'banana-pancakes', name: '3-ingredient pancakes', emoji: '🥞', hue: 44,
      time: 10, cost: 0.5, popularity: 55,
      ingredients: ['banana', 'egg', 'oats'],
      steps: [
        'Mash one banana with two eggs.',
        'Stir in a handful of oats.',
        'Fry small spoonfuls in a lightly oiled pan for 2 minutes per side.',
      ],
    },
  ],
};
