/* ============================================================================
   js/shop.js — Kid-Friendly Coin Shop (Visible Cosmetics, Hats, Pets & Helpers)
   Capes, Elemental Swords, Hats & Crowns, 5 Companion Pets, Pet Auras,
   Collectible Stickers & 50/50 Star Wand
   ============================================================================ */
window.StarlightShop = (function () {
  'use strict';

  const EQUIP_CATEGORIES = ['cape', 'wing', 'sword', 'hat', 'pet', 'sparky', 'shield', 'boots', 'armour'];
  const GEAR_CATEGORIES = ['sword', 'shield', 'boots', 'armour'];
  const MAX_PET_FRIENDSHIP = 5;
  const DEFAULT_EQUIPPED = {
    cape: 'default',
    wing: 'default',
    sword: 'default',
    hat: 'default',
    pet: 'pet_dragon',
    sparky: 'default',
    shield: 'default',
    boots: 'default',
    armour: 'default',
  };

  const SHOP_ITEMS = [
    // ---- Hero Capes ----
    {
      id: 'default',
      category: 'cape',
      name: 'Woodland Cloak',
      icon: '🧥',
      price: 0,
      desc: 'Your classic adventurer cloak.',
      visual: { color: null, trim: null, rainbow: false },
    },
    {
      id: 'cape_starlight',
      category: 'cape',
      name: 'Starlight Cape',
      icon: '💙',
      price: 35,
      desc: 'Shimmering sky-blue cloak dotted with glowing golden stars!',
      visual: {
        color: '#38b6ff',
        innerColor: '#8cdbff',
        trim: '#fff080',
        clasp: '#ffe45c',
        rainbow: false,
        sparkle: '#8ae9ff',
        pattern: 'stars',
      },
    },
    {
      id: 'cape_aurora',
      category: 'cape',
      name: 'Aurora Frost Cape',
      icon: '❄️',
      price: 55,
      desc: 'Flowing northern-lights cape leaving sparkling icy crystals!',
      visual: {
        color: '#22d4b0',
        innerColor: '#87fff0',
        trim: '#e0fbff',
        clasp: '#70e8ff',
        rainbow: false,
        sparkle: '#9effef',
        pattern: 'snow',
      },
    },
    {
      id: 'cape_royal',
      category: 'cape',
      name: 'Sunburst Royal Cape',
      icon: '🧡',
      price: 80,
      desc: 'Majestic crimson-gold monarch cape with blazing ember trails!',
      visual: {
        color: '#ff6e24',
        innerColor: '#ffb84d',
        trim: '#ffe97a',
        clasp: '#ff3b5c',
        rainbow: false,
        sparkle: '#ffd257',
        pattern: 'royal',
      },
    },
    {
      id: 'cape_rainbow',
      category: 'cape',
      name: 'Rainbow Hero Cape',
      icon: '🌈',
      price: 110,
      desc: 'Dazzling rainbow cloak that leaves prismatic stardust everywhere!',
      visual: {
        color: '#ff7be5',
        innerColor: '#7be8ff',
        trim: '#ffffff',
        clasp: '#ffe86b',
        rainbow: true,
        sparkle: '#ffe86b',
        pattern: 'stars',
      },
    },

    // ---- Elemental Sword Skins (Full Custom Drawn Blade + Slash VFX!) ----
    {
      id: 'default',
      category: 'sword',
      name: 'Classic Starblade',
      icon: '⚔️',
      price: 0,
      desc: 'Trusted silver-gold knight blade.',
      tier: 0,
      stats: { power: 0 },
      visual: {
        slashColor: '#fff8c7',
        coreColor: '#ffffff',
        sparkle: '#fff099',
        element: 'classic',
      },
    },
    {
      id: 'sword_meadow',
      category: 'sword',
      name: 'Meadow Star Sword',
      icon: '🗡️',
      price: 20,
      desc: 'First hero upgrade! Stronger hits, longer stun & +1 bonus coin on finishers.',
      tier: 1,
      mapId: 'windmill_meadow',
      stats: { power: 1 },
      visual: { bladeColor: '#ffe9a8', edgeColor: '#ffffff', guardColor: '#7ac74f', gemColor: '#ffd84d', slashColor: '#ffe98a', coreColor: '#ffffff', sparkle: '#ffe866', element: 'meadow' },
    },
    {
      id: 'sword_frost',
      category: 'sword',
      name: 'Glacius Frostblade',
      icon: '🧊',
      price: 40,
      desc: 'Wields an icy crystal blade with freezing snow-slash waves!',
      tier: 2,
      mapId: 'arctic_pairs',
      stats: { power: 2 },
      visual: {
        bladeColor: '#4fd8ff',
        edgeColor: '#e6fdff',
        guardColor: '#70a8ff',
        gemColor: '#ffffff',
        slashColor: '#66e4ff',
        coreColor: '#ebfeff',
        sparkle: '#8cf2ff',
        element: 'frost',
      },
    },
    {
      id: 'sword_sunfire',
      category: 'sword',
      name: 'Sunfire Blade',
      icon: '🔥',
      price: 65,
      desc: 'Blazing magma-gold greatsword trailing fiery embers on every HIT!',
      tier: 3,
      mapId: 'mushroom_forest',
      stats: { power: 3 },
      visual: {
        bladeColor: '#ff7722',
        edgeColor: '#fff094',
        guardColor: '#ffd045',
        gemColor: '#ff3b30',
        slashColor: '#ff962e',
        coreColor: '#fff6c2',
        sparkle: '#ffbe4d',
        element: 'fire',
      },
    },
    {
      id: 'sword_crystal',
      category: 'sword',
      name: 'Amethyst Crystal Blade',
      icon: '💎',
      price: 90,
      desc: 'Dazzling violet prism crystal blade with radiant star slashes!',
      tier: 4,
      mapId: 'crystal_cave',
      stats: { power: 4 },
      visual: {
        bladeColor: '#b55cff',
        edgeColor: '#fae8ff',
        guardColor: '#58d8ff',
        gemColor: '#ff78e8',
        slashColor: '#d98aff',
        coreColor: '#fcebff',
        sparkle: '#e5a8ff',
        element: 'crystal',
      },
    },
    {
      id: 'sword_rainbow',
      category: 'sword',
      name: 'Rainbow Starblade',
      icon: '🌟',
      price: 115,
      desc: 'Legendary rainbow prism blade with swirling starlight arcs!',
      tier: 5,
      mapId: 'dragon_castle',
      stats: { power: 5 },
      visual: {
        bladeColor: '#ff6ec7',
        edgeColor: '#ffffff',
        guardColor: '#ffe45c',
        gemColor: '#63f0ff',
        slashColor: '#ff82eb',
        coreColor: '#ffffff',
        sparkle: '#ffe86b',
        element: 'rainbow',
        rainbow: true,
      },
    },

    // ---- Hero Hats & Crowns (Unmistakable Headgear Right On Your Hero!) ----
    {
      id: 'default',
      category: 'hat',
      name: 'Winged Headband',
      icon: '🪽',
      price: 0,
      desc: 'Your classic winged hero circlet.',
      visual: { style: 'none' },
    },
    {
      id: 'hat_wizard',
      category: 'hat',
      name: 'Starlight Wizard Hat',
      icon: '🧙',
      price: 40,
      desc: 'Tall starry midnight-blue wizard hat with a golden crescent star!',
      visual: { style: 'wizard', color: '#3949ab', trim: '#ffd84d', sparkle: '#ffe86b' },
    },
    {
      id: 'hat_frost_tiara',
      category: 'hat',
      name: 'Aurora Crystal Tiara',
      icon: '❄️',
      price: 55,
      desc: 'Gleaming ice-crystal circlet sparkling with Arctic snowflakes!',
      visual: { style: 'tiara', color: '#5ce6ff', trim: '#e6fdff', sparkle: '#9cf5ff' },
    },
    {
      id: 'hat_royal_crown',
      category: 'hat',
      name: 'Monarch Gold Crown',
      icon: '👑',
      price: 75,
      desc: 'Shiny royal golden crown studded with ruby & sapphire gems!',
      visual: { style: 'crown', color: '#ffd53d', trim: '#ff4f6e', sparkle: '#ffe866' },
    },
    {
      id: 'hat_dragon_helm',
      category: 'hat',
      name: 'Dragon Knight Horns',
      icon: '🐉',
      price: 95,
      desc: 'Heroic golden-crimson dragon horns with a glowing starlight gem!',
      visual: { style: 'dragon', color: '#ff5d38', trim: '#ffe066', sparkle: '#ffae42' },
    },

    // ---- Animated Split-Layer Wings (Flap Faster When Running & Dashing!) ----
    {
      id: 'default',
      category: 'wing',
      name: 'No Wings',
      icon: '✨',
      price: 0,
      desc: 'Classic ground knight look.',
      visual: { style: 'none' },
    },
    {
      id: 'wing_angel',
      category: 'wing',
      name: 'Starlight Angel Wings',
      icon: '🪽',
      price: 65,
      desc: 'Soft feathery golden-ivory wings that flap and shed starlight feathers!',
      visual: {
        style: 'angel',
        primary: '#fffdf5',
        secondary: '#ffe699',
        outline: '#6e492b',
        sparkle: '#fff2a6',
      },
    },
    {
      id: 'wing_fairy',
      category: 'wing',
      name: 'Crystal Fairy Wings',
      icon: '🦋',
      price: 80,
      desc: 'Iridescent translucent cyan-violet butterfly wings that shimmer in motion!',
      visual: {
        style: 'fairy',
        primary: '#8ef5ff',
        secondary: '#d7a8ff',
        outline: '#4a3278',
        sparkle: '#a6f9ff',
      },
    },
    {
      id: 'wing_dragon',
      category: 'wing',
      name: 'Ember Dragon Wings',
      icon: '🐉',
      price: 95,
      desc: 'Heroic crimson-gold dragon wings that beat powerfully as you explore!',
      visual: {
        style: 'dragon',
        primary: '#ff6e3a',
        secondary: '#ffd866',
        outline: '#542014',
        sparkle: '#ffae42',
      },
    },
    {
      id: 'wing_rainbow',
      category: 'wing',
      name: 'Pegasus Rainbow Wings',
      icon: '🌈',
      price: 125,
      desc: 'Luminous pastel-rainbow feathered wings trailing stardust across every map!',
      visual: {
        style: 'angel',
        primary: '#ff9ce0',
        secondary: '#82ecff',
        outline: '#5a3269',
        sparkle: '#ffe86b',
        rainbow: true,
      },
    },

    // ---- Purchasable Companion Pets (8 Adorable Fantasy Buddies with Battle Moves & Friendship Perks!) ----
    {
      id: 'pet_dragon',
      category: 'pet',
      name: 'Sparky Sky-Dragon',
      shortName: 'Sparky',
      icon: '🐉',
      sprite: 'pet_dragon',
      price: 0,
      desc: 'Zaps foes with Starfire Bolts and trims your skill cooldowns!',
      stats: { petPower: 1 },
      visual: {
        sprite: 'pet_dragon',
        trailColor: '#8cf2ff',
        motion: 'hover',
        scale: 1.0,
        battleMove: 'Starfire Bolt',
        attackKind: 'bolt',
        attackColor: '#78eaff',
        cheer: 'ROAR! ✨',
      },
    },
    {
      id: 'pet_slime_pup',
      category: 'pet',
      name: 'Bloop Crown Slime',
      shortName: 'Bloop',
      icon: '🫧',
      sprite: 'pet_slime_pup',
      price: 45,
      desc: 'Pops Aqua Bubble Bombs that slow down the monster Block bar!',
      stats: { petPower: 1 },
      visual: {
        sprite: 'pet_slime_pup',
        trailColor: '#6df5e6',
        motion: 'bounce',
        scale: 0.96,
        battleMove: 'Bubble Bomb',
        attackKind: 'bubble',
        attackColor: '#6df5e6',
        cheer: 'Bloop! 🫧',
      },
    },
    {
      id: 'pet_owl_chick',
      category: 'pet',
      name: 'Mocha Owlet',
      shortName: 'Mocha',
      icon: '🦉',
      sprite: 'pet_owl_chick',
      price: 60,
      desc: 'Casts spinning Golden Wisdom Stars that widen the gold Block zone!',
      stats: { petPower: 2 },
      visual: {
        sprite: 'pet_owl_chick',
        trailColor: '#ffd875',
        motion: 'flutter',
        scale: 0.98,
        battleMove: 'Wisdom Star',
        attackKind: 'star',
        attackColor: '#ffe070',
        cheer: 'Hoo-hoo! ⭐',
      },
    },
    {
      id: 'pet_dino',
      category: 'pet',
      name: 'Rexy Baby Dino',
      shortName: 'Rexy',
      icon: '🦖',
      sprite: 'pet_dino',
      price: 70,
      desc: 'Dino Stomp widens the gold Block zone and adds bonus Golden Block coins!',
      stats: { petPower: 2 },
      visual: {
        sprite: 'pet_dino',
        trailColor: '#7cf272',
        motion: 'bounce',
        scale: 1.04,
        battleMove: 'Dino Stomp',
        attackKind: 'stomp',
        attackColor: '#7cf272',
        cheer: 'RAWR! 🦖',
      },
    },
    {
      id: 'pet_kitsune',
      category: 'pet',
      name: 'Starlight Kitsune',
      shortName: 'Kitsune',
      icon: '🦊',
      sprite: 'pet_kitsune',
      price: 85,
      desc: 'Swirling Fox-Fire pops bonus coins on the field and trims skill cooldowns!',
      stats: { petPower: 3 },
      visual: {
        sprite: 'pet_kitsune',
        trailColor: '#e6b8ff',
        motion: 'glide',
        scale: 1.04,
        battleMove: 'Fox-Fire Orbs',
        attackKind: 'foxfire',
        attackColor: '#e2a3ff',
        cheer: 'Yip! ✨',
      },
    },
    {
      id: 'pet_unicorn',
      category: 'pet',
      name: 'Stardust Unicorn',
      shortName: 'Stardust',
      icon: '🦄',
      sprite: 'pet_unicorn',
      price: 95,
      desc: 'Fires a Rainbow Horn Beam that heals your hero during battle!',
      stats: { petPower: 3 },
      visual: {
        sprite: 'pet_unicorn',
        trailColor: '#ff9ce6',
        motion: 'glide',
        scale: 1.06,
        battleMove: 'Rainbow Heal Beam',
        attackKind: 'heal',
        attackColor: '#ff94eb',
        healHero: 5,
        cheer: 'Sparkle! 🌈',
      },
    },
    {
      id: 'pet_phoenix',
      category: 'pet',
      name: 'Ember Phoenix',
      shortName: 'Ember',
      icon: '🔥',
      sprite: 'pet_phoenix',
      price: 115,
      desc: 'Blazing Sunfire Dive wraps you in Ember Guard to soften the next hit!',
      stats: { petPower: 4 },
      visual: {
        sprite: 'pet_phoenix',
        trailColor: '#ff9f43',
        motion: 'hover',
        scale: 1.05,
        battleMove: 'Sunfire Dive',
        attackKind: 'fire_dive',
        attackColor: '#ff9633',
        cheer: 'Flame On! 🔥',
      },
    },
    {
      id: 'pet_solar_dragon',
      category: 'pet',
      name: 'Ignis Solar Dragon',
      shortName: 'Ignis',
      icon: '🐲',
      sprite: 'pet_solar_dragon',
      price: 130,
      desc: 'Blazing Solar Fireball widens the gold Block zone and speeds up skills!',
      stats: { petPower: 5 },
      visual: {
        sprite: 'pet_solar_dragon',
        trailColor: '#ff6e40',
        motion: 'hover',
        scale: 1.08,
        battleMove: 'Solar Fireball',
        attackKind: 'solar_fireball',
        attackColor: '#ff6e38',
        cheer: 'SOLAR ROAR! 🐲',
      },
    },

    // ---- Pet Auras & Accessories (Works on ANY Equipped Pet!) ----
    {
      id: 'default',
      category: 'sparky',
      name: 'Natural Pet Glow',
      icon: '✨',
      price: 0,
      desc: 'Your pet’s natural friendly stardust sparkle.',
      visual: { auraColor: null, sparkleColor: '#8cf2ff', badge: '' },
    },
    {
      id: 'sparky_snow',
      category: 'sparky',
      name: 'Frosty Scarf Aura',
      icon: '🧣',
      price: 45,
      desc: 'Gives your pet a cozy Arctic scarf & swirling snowflake halo!',
      visual: { auraColor: 'rgba(138, 240, 255, 0.72)', sparkleColor: '#ccf8ff', badge: '❄️' },
    },
    {
      id: 'sparky_golden',
      category: 'sparky',
      name: 'Golden Star Halo',
      icon: '🌟',
      price: 75,
      desc: 'Crowns your pet with a floating royal crown & warm starlight!',
      visual: { auraColor: 'rgba(255, 224, 92, 0.78)', sparkleColor: '#ffe76e', badge: '⭐' },
    },
    {
      id: 'sparky_cosmic',
      category: 'sparky',
      name: 'Cosmic Nebula Ring',
      icon: '🪐',
      price: 100,
      desc: 'Surrounds your pet with a glowing tilted purple galaxy ring!',
      visual: { auraColor: 'rgba(210, 130, 255, 0.78)', sparkleColor: '#e5a8ff', badge: '🪐' },
    },


    // ---- Battle Gear: Shields (less damage + a brave heart) ----
    { id:'default', category:'shield', name:'Wooden Practice Shield', icon:'🛡️', price:0, tier:0, stats:{guard:0}, desc:'A friendly starter shield.', visual:{color:'#b57a45'} },
    { id:'shield_meadow', category:'shield', name:'Meadow Leaf Shield', icon:'🍃', price:20, tier:1, mapId:'windmill_meadow', stats:{guard:1}, desc:'Take 10% less damage. Great for Arctic Pairs!', visual:{color:'#58b368'} },
    { id:'shield_arctic', category:'shield', name:'Aurora Ice Shield', icon:'❄️', price:45, tier:2, mapId:'arctic_pairs', stats:{guard:2}, desc:'Take 18% less damage in Mushroom Forest.', visual:{color:'#63d8f2'} },
    { id:'shield_forest', category:'shield', name:'Firefly Bark Shield', icon:'🍄', price:70, tier:3, mapId:'mushroom_forest', stats:{guard:3}, desc:'Take 26% less damage in Crystal Cave.', visual:{color:'#9c5fd6'} },
    { id:'shield_crystal', category:'shield', name:'Prism Crystal Shield', icon:'💎', price:95, tier:4, mapId:'crystal_cave', stats:{guard:4}, desc:'Take 34% less damage in Dragon Castle.', visual:{color:'#b55cff'} },
    { id:'shield_castle', category:'shield', name:'Dragon Royal Shield', icon:'🐉', price:120, tier:5, mapId:'dragon_castle', stats:{guard:5}, desc:'Take 42% less damage. A true hero shield!', visual:{color:'#ff7a38'} },

    // ---- Battle Gear: Boots (walk faster, explore more) ----
    { id:'default', category:'boots', name:'Comfy Shoes', icon:'👟', price:0, tier:0, stats:{speedPct:0}, desc:'Your comfy exploring shoes.', visual:{color:'#8a6a4a'} },
    { id:'boots_meadow', category:'boots', name:'Meadow Bounce Boots', icon:'🌻', price:20, tier:1, mapId:'windmill_meadow', stats:{speedPct:12}, desc:'Walk 12% faster between monsters!', visual:{color:'#58b368'} },
    { id:'boots_arctic', category:'boots', name:'Snow Slide Boots', icon:'⛸️', price:45, tier:2, mapId:'arctic_pairs', stats:{speedPct:20}, desc:'Walk 20% faster on every map!', visual:{color:'#63d8f2'} },
    { id:'boots_forest', category:'boots', name:'Firefly Hop Boots', icon:'🍄', price:70, tier:3, mapId:'mushroom_forest', stats:{speedPct:28}, desc:'Walk 28% faster on every map!', visual:{color:'#9c5fd6'} },
    { id:'boots_crystal', category:'boots', name:'Crystal Dash Boots', icon:'💎', price:95, tier:4, mapId:'crystal_cave', stats:{speedPct:36}, desc:'Walk 36% faster on every map!', visual:{color:'#b55cff'} },
    { id:'boots_castle', category:'boots', name:'Dragon Wing Boots', icon:'🐉', price:120, tier:5, mapId:'dragon_castle', stats:{speedPct:45}, desc:'Walk 45% faster. Zoom, hero!', visual:{color:'#ff7a38'} },

    // ---- Battle Gear: Armour (more hearts / HP) ----
    { id:'default', category:'armour', name:'Adventurer Tunic', icon:'🧥', price:0, tier:0, stats:{maxHpBonus:0}, desc:'Your classic brave tunic.', visual:{color:'#3b82d6'} },
    { id:'armour_meadow', category:'armour', name:'Meadow Leaf Armour', icon:'🍃', price:20, tier:1, mapId:'windmill_meadow', stats:{maxHpBonus:20}, desc:'+20 max HP. Ready for colder maps!', visual:{color:'#58b368'} },
    { id:'armour_arctic', category:'armour', name:'Aurora Frost Armour', icon:'❄️', price:45, tier:2, mapId:'arctic_pairs', stats:{maxHpBonus:40}, desc:'+40 max HP for forest adventures.', visual:{color:'#63d8f2'} },
    { id:'armour_forest', category:'armour', name:'Firefly Bark Armour', icon:'🍄', price:70, tier:3, mapId:'mushroom_forest', stats:{maxHpBonus:65}, desc:'+65 max HP for crystal caverns.', visual:{color:'#9c5fd6'} },
    { id:'armour_crystal', category:'armour', name:'Prism Crystal Armour', icon:'💎', price:95, tier:4, mapId:'crystal_cave', stats:{maxHpBonus:95}, desc:'+95 max HP for Dragon Castle.', visual:{color:'#b55cff'} },
    { id:'armour_castle', category:'armour', name:'Dragon Royal Armour', icon:'🐉', price:120, tier:5, mapId:'dragon_castle', stats:{maxHpBonus:130}, desc:'+130 max HP. Legendary hero armour!', visual:{color:'#ff7a38'} },

    // ---- Collectible Stickers ----
    {
      id: 'sticker_crown',
      category: 'sticker',
      name: 'Math Monarch Sticker',
      icon: '👑',
      price: 25,
      desc: 'Shiny golden crown sticker for your collection!',
    },
    {
      id: 'sticker_penguin',
      category: 'sticker',
      name: 'Penguin Pair Sticker',
      icon: '🐧',
      price: 25,
      desc: 'Two cozy penguins celebrating ×2 doubles!',
    },
    {
      id: 'sticker_owl',
      category: 'sticker',
      name: 'Owl Wizard Sticker',
      icon: '🦉',
      price: 30,
      desc: 'Owl Sage approves your clever math tricks!',
    },
    {
      id: 'sticker_dragon',
      category: 'sticker',
      name: 'Sparky High-Five',
      icon: '🐉',
      price: 30,
      desc: 'High-five from your favourite sky dragon!',
    },
    {
      id: 'sticker_rainbow',
      category: 'sticker',
      name: 'Rainbow Counter',
      icon: '🌈',
      price: 35,
      desc: 'Sparkling rainbow badge for skip-count masters!',
    },
    {
      id: 'sticker_meadow',
      category: 'sticker',
      name: 'Meadow Explorer',
      icon: '🌻',
      price: 20,
      desc: 'Sunny windmill sticker from Windmill Meadow!',
    },
    {
      id: 'sticker_forest',
      category: 'sticker',
      name: 'Firefly Bouncer',
      icon: '🍄',
      price: 25,
      desc: 'Glowing mushroom sticker from Mushroom Forest!',
    },
    {
      id: 'sticker_crystal',
      category: 'sticker',
      name: 'Prism Builder',
      icon: '💎',
      price: 30,
      desc: 'Sparkling amethyst array sticker from Crystal Cave!',
    },
    {
      id: 'sticker_castle',
      category: 'sticker',
      name: 'Castle Knight',
      icon: '🏰',
      price: 35,
      desc: 'Royal dragon-banner sticker from Dragon Castle!',
    },
    {
      id: 'sticker_streak',
      category: 'sticker',
      name: 'Starlight Streak',
      icon: '🔥',
      price: 25,
      desc: 'Celebrates returning for cozy daily math quests!',
    },

    // ---- Kid-Friendly Consumable Helper ----
    {
      id: 'consumable_5050',
      category: 'consumable',
      name: '50/50 Star Wand',
      icon: '🪄',
      price: 100,
      desc: 'Precious emergency lifeline! Tap during a tough question to gently hide 2 wrong choices.',
    },
    {
      id: 'pet_treat_starlight',
      category: 'treat',
      name: 'Starlight Treat',
      icon: '🍪',
      price: 15,
      desc: 'Feed your active pet a yummy star biscuit! 3/5 unlocks Golden Glow · 5/5 unlocks Tiny Crown & Bestie Cheer!',
    },
  ];

  const HERO_WEAPON_THEMES = {
    knight: {
      tabLabel: '⚔️ Swords',
      svgStyle: 'sword',
      items: {
        default: { name: 'Classic Starblade', icon: '⚔️', desc: 'Trusted silver-gold knight blade.' },
        sword_meadow: { name: 'Meadow Star Sword', icon: '🗡️', desc: 'First blade upgrade! Stronger hits, longer stun & +1 bonus coin on finishers.' },
        sword_frost: { name: 'Glacius Frostblade', icon: '🧊', desc: 'Wields an icy crystal blade with freezing snow-slash waves!' },
        sword_sunfire: { name: 'Sunfire Blade', icon: '🔥', desc: 'Blazing magma-gold greatsword trailing fiery embers on every HIT!' },
        sword_crystal: { name: 'Amethyst Crystal Blade', icon: '💎', desc: 'Dazzling violet prism crystal blade with radiant star slashes!' },
        sword_rainbow: { name: 'Rainbow Starblade', icon: '🌟', desc: 'Legendary rainbow prism blade with swirling starlight arcs!' },
      },
    },
    silk_ranger: {
      tabLabel: '🎀 Star-Silk Ribbons',
      svgStyle: 'ribbon',
      items: {
        default: { name: 'Classic Ribbon', icon: '🎀', desc: 'Graceful silver star-silk streamer for swift whip strikes.' },
        sword_meadow: { name: 'Meadow Star Silk', icon: '🌿', desc: 'Sunny meadow silk ribbon! Stronger whips, longer stun & +1 finisher coin.' },
        sword_frost: { name: 'Glacius Frost Ribbon', icon: '❄️', desc: 'Shimmering icy silk ribbon leaving sparkling snow trails on every HIT!' },
        sword_sunfire: { name: 'Sunfire Weaver', icon: '🔥', desc: 'Radiant flame-gold silk ribbon weaving fiery star arcs!' },
        sword_crystal: { name: 'Amethyst Prism Ribbon', icon: '💎', desc: 'Dazzling violet crystal silk trailing luminous prism ribbons!' },
        sword_rainbow: { name: 'Rainbow Star Silk', icon: '🌈', desc: 'Legendary rainbow star-silk ribbon swirling with prismatic light!' },
      },
    },
    astral_mystic: {
      tabLabel: '✨ Astral Rings',
      svgStyle: 'ring',
      items: {
        default: { name: 'Acolyte Ring', icon: '✨', desc: 'Warm golden apprentice halo for casting star runes.' },
        sword_meadow: { name: 'Meadow Star Orb', icon: '🌟', desc: 'Luminous meadow orb! Stronger runes, longer stun & +1 finisher coin.' },
        sword_frost: { name: 'Glacius Rune Ring', icon: '❄️', desc: 'Crystalline frost rune halo casting shimmering ice-star bolts!' },
        sword_sunfire: { name: 'Sunfire Astral Ring', icon: '🔥', desc: 'Blazing solar rune ring pulsing with golden ember magic!' },
        sword_crystal: { name: 'Amethyst Prism Halo', icon: '💎', desc: 'Radiant violet crystal halo channeling dazzling prism runes!' },
        sword_rainbow: { name: 'Rainbow Starlight Ring', icon: '🌈', desc: 'Legendary prismatic astral ring bursting with rainbow starlight!' },
      },
    },
    sunstone_artificer: {
      tabLabel: '☀️ Solar Gauntlets',
      svgStyle: 'gauntlet',
      items: {
        default: { name: 'Starter Gauntlet', icon: '☀️', desc: 'Sturdy brass sunstone gauntlet firing warm star beams.' },
        sword_meadow: { name: 'Meadow Beam Gauntlet', icon: '🌻', desc: 'Upgraded solar gauntlet! Stronger beams, longer stun & +1 finisher coin.' },
        sword_frost: { name: 'Glacius Pulse Gauntlet', icon: '🧊', desc: 'Cryo-core gauntlet firing crisp icy blue pulse lasers!' },
        sword_sunfire: { name: 'Sunfire Laser Gauntlet', icon: '🔥', desc: 'Blazing magma-gold gauntlet unleashing fiery solar beams!' },
        sword_crystal: { name: 'Amethyst Prism Gauntlet', icon: '💎', desc: 'Violet crystal-core gauntlet focusing radiant prism lasers!' },
        sword_rainbow: { name: 'Rainbow Solar Gauntlet', icon: '🌈', desc: 'Legendary rainbow-core gauntlet blasting prismatic starlight beams!' },
      },
    },
    jade_brawler: {
      tabLabel: '💚 Crystal Fists',
      svgStyle: 'fist',
      items: {
        default: { name: 'Stone Knuckles', icon: '🪨', desc: 'Sturdy meadow stone knuckles ready to smash crates & critters.' },
        sword_meadow: { name: 'Meadow Jade Fists', icon: '💚', desc: 'Gleaming emerald jade fists! Stronger slams, longer stun & +1 finisher coin.' },
        sword_frost: { name: 'Glacius Frost Fists', icon: '🧊', desc: 'Frozen glacier crystal fists sending icy shockwaves on impact!' },
        sword_sunfire: { name: 'Sunfire Magma Fists', icon: '🔥', desc: 'Blazing volcanic magma fists bursting with fiery embers!' },
        sword_crystal: { name: 'Amethyst Geode Fists', icon: '💎', desc: 'Faceted violet geode fists shattering foes with prism shockwaves!' },
        sword_rainbow: { name: 'Rainbow Titan Fists', icon: '🌈', desc: 'Legendary rainbow crystal gauntlets unleashing dazzling titan shockwaves!' },
      },
    },
  };

  function getActiveHeroClassId(overrideClassId) {
    if (overrideClassId && HERO_WEAPON_THEMES[overrideClassId]) return overrideClassId;
    const store = getStorage();
    const save = store && store.getSave ? store.getSave() : null;
    const saved = save && save.profile && save.profile.heroClass;
    return HERO_WEAPON_THEMES[saved] ? saved : 'knight';
  }

  function getHeroWeaponTheme(classId) {
    const id = getActiveHeroClassId(classId);
    return Object.assign({ heroClassId: id }, HERO_WEAPON_THEMES[id] || HERO_WEAPON_THEMES.knight);
  }

  function getWeaponDisplay(item, classId) {
    if (!item || item.category !== 'sword') return item;
    const theme = getHeroWeaponTheme(classId);
    const custom = theme.items && theme.items[item.id];
    if (!custom) return Object.assign({}, item, { weaponStyle: theme.svgStyle });
    return Object.assign({}, item, {
      name: custom.name,
      icon: custom.icon,
      desc: custom.desc,
      weaponStyle: theme.svgStyle,
    });
  }

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
  }

  function getItem(category, id) {
    return SHOP_ITEMS.find((it) => it.category === category && it.id === id) || null;
  }

  function getItemById(itemId, category) {
    if (category) return getItem(category, itemId);
    return SHOP_ITEMS.find((it) => it.id === itemId) || null;
  }

  function getCatalog(category) {
    if (!category || category === 'all') return SHOP_ITEMS.slice();
    return SHOP_ITEMS.filter((it) => it.category === category);
  }

  function getShopState(gameState) {
    const store = getStorage();
    const save = store ? store.getSave() : null;
    const shop = (save && save.shop) || {
      owned: [],
      equipped: Object.assign({}, DEFAULT_EQUIPPED),
      consumables: { fiftyFifty: 0 },
    };
    const stickers = (save && save.collection && save.collection.stickers) || [];
    const coins =
      gameState && gameState.hero
        ? gameState.hero.coins
        : save && save.hero
        ? save.hero.coins
        : 0;
    return {
      owned: Array.isArray(shop.owned) ? shop.owned.slice() : [],
      equipped: Object.assign({}, DEFAULT_EQUIPPED, shop.equipped || {}),
      consumables: Object.assign({ fiftyFifty: 0 }, shop.consumables || {}),
      petFriendship: Object.assign({}, shop.petFriendship || {}),
      stickers: Array.isArray(stickers) ? stickers.slice() : [],
      coins,
    };
  }

  function getPetFriendship(petId) {
    const st = getShopState();
    const id = petId || (st.equipped && st.equipped.pet) || 'pet_dragon';
    const treats = Math.max(0, Number(st.petFriendship && st.petFriendship[id]) || 0);
    const meter = Math.min(MAX_PET_FRIENDSHIP, treats);
    const tier = treats >= 5 ? 3 : treats >= 3 ? 2 : treats >= 1 ? 1 : 0;
    const titles = ['New Pal', 'Happy Pal', 'Golden Buddy', 'Crowned Bestie'];
    return {
      petId: id,
      treats,
      meter,
      maxMeter: MAX_PET_FRIENDSHIP,
      tier,
      title: titles[tier],
      hasGoldenGlow: treats >= 3,
      hasCrown: treats >= 5,
      hasSpecialCheer: treats >= 5,
    };
  }

  function isOwned(itemId, category) {
    if (itemId === 'default') return true;
    if (category === 'pet' && itemId === 'pet_dragon') return true;
    const st = getShopState();
    if (category === 'sticker') return st.stickers.includes(itemId);
    if (category === 'consumable' || category === 'treat') return false; // always buyable again!
    return st.owned.includes(itemId);
  }

  function isEquipped(category, itemId) {
    if (!EQUIP_CATEGORIES.includes(category)) return false;
    const st = getShopState();
    const fallback = category === 'pet' ? 'pet_dragon' : 'default';
    return (st.equipped[category] || fallback) === itemId;
  }

  function getPetCombatPerk(petId, friendshipOverride) {
    const st = getShopState();
    const id = petId || (st.equipped && st.equipped.pet) || 'pet_dragon';
    const petItem = getItem('pet', id) || getItem('pet', 'pet_dragon');
    const vis = (petItem && petItem.visual) || {};
    const bond = friendshipOverride && typeof friendshipOverride === 'object'
      ? friendshipOverride
      : getPetFriendship(id);
    const treats = Math.max(0, Number(bond.treats != null ? bond.treats : bond.meter) || 0);
    const isCrowned = treats >= 5;
    const isGolden = treats >= 3;
    const rank = isCrowned ? 2 : isGolden ? 1 : 0;

    const base = {
      petId: id,
      moveName: vis.battleMove || 'Starfire Bolt',
      kind: vis.attackKind || 'bolt',
      color: vis.attackColor || '#78eaff',
      tier: rank,
      isGolden,
      isCrowned,
      cooldownTrimSec: 0,
      slowSec: 0,
      wideSec: 0,
      goldenBlockBonusCoins: 0,
      bonusCoins: 0,
      healHp: 0,
      emberGuardPct: 0,
      summary: '',
      nextUpgradeText: '',
    };

    if (id === 'pet_dragon') {
      base.cooldownTrimSec = [1.5, 2.5, 3.5][rank];
      base.summary = `⚡ -${base.cooldownTrimSec}s skill cooldowns`;
      base.nextUpgradeText = isCrowned ? '👑 MAX BESTIE POWER!' : isGolden ? '👑 5/5: -3.5s cooldowns' : '✨ 3/5: -2.5s cooldowns';
    } else if (id === 'pet_slime_pup') {
      base.slowSec = [4.5, 6.0, 7.5][rank];
      base.summary = `🫧 Slows Block bar (${base.slowSec}s)`;
      base.nextUpgradeText = isCrowned ? '👑 MAX BESTIE POWER!' : isGolden ? '👑 5/5: 7.5s Slow Bar' : '✨ 3/5: 6.0s Slow Bar';
    } else if (id === 'pet_owl_chick') {
      base.wideSec = [4.5, 6.0, 7.5][rank];
      base.summary = `⭐ Wider gold Block (${base.wideSec}s)`;
      base.nextUpgradeText = isCrowned ? '👑 MAX BESTIE POWER!' : isGolden ? '👑 5/5: 7.5s Wide Gold' : '✨ 3/5: 6.0s Wide Gold';
    } else if (id === 'pet_dino') {
      base.wideSec = [4.0, 5.5, 7.0][rank];
      base.goldenBlockBonusCoins = [1, 2, 3][rank];
      base.summary = `🦖 Wide Block + +${base.goldenBlockBonusCoins}🪙 Gold Block`;
      base.nextUpgradeText = isCrowned ? '👑 MAX BESTIE POWER!' : isGolden ? '👑 5/5: +3🪙 & 7.0s Wide' : '✨ 3/5: +2🪙 & 5.5s Wide';
    } else if (id === 'pet_kitsune') {
      base.bonusCoins = [1, 2, 3][rank];
      base.cooldownTrimSec = [1.0, 1.5, 2.0][rank];
      base.summary = `🦊 +${base.bonusCoins}🪙 battle coin & -${base.cooldownTrimSec}s CD`;
      base.nextUpgradeText = isCrowned ? '👑 MAX BESTIE POWER!' : isGolden ? '👑 5/5: +3🪙 & -2.0s CD' : '✨ 3/5: +2🪙 & -1.5s CD';
    } else if (id === 'pet_unicorn') {
      base.healHp = [5, 8, 12][rank];
      base.summary = `🦄 Heals hero +${base.healHp} HP`;
      base.nextUpgradeText = isCrowned ? '👑 MAX BESTIE POWER!' : isGolden ? '👑 5/5: +12 HP Heal' : '✨ 3/5: +8 HP Heal';
    } else if (id === 'pet_phoenix') {
      base.emberGuardPct = [50, 60, 70][rank];
      base.cooldownTrimSec = [0, 0, 1.5][rank];
      base.summary = base.cooldownTrimSec > 0
        ? `🔥 ${base.emberGuardPct}% Ember Guard & -${base.cooldownTrimSec}s CD`
        : `🔥 ${base.emberGuardPct}% Ember Guard (next hit)`;
      base.nextUpgradeText = isCrowned ? '👑 MAX BESTIE POWER!' : isGolden ? '👑 5/5: 70% Guard + -1.5s CD' : '✨ 3/5: 60% Ember Guard';
    } else if (id === 'pet_solar_dragon') {
      base.wideSec = [4.5, 6.0, 7.5][rank];
      base.cooldownTrimSec = [2.0, 3.0, 4.0][rank];
      base.emberGuardPct = [0, 0, 50][rank];
      base.summary = base.emberGuardPct > 0
        ? `🐲 Wide Block, -${base.cooldownTrimSec}s CD & 50% Guard`
        : `🐲 Wide Block & -${base.cooldownTrimSec}s skills`;
      base.nextUpgradeText = isCrowned ? '👑 MAX BESTIE POWER!' : isGolden ? '👑 5/5: -4.0s CD + 50% Guard' : '✨ 3/5: 6.0s Wide & -3.0s CD';
    }
    return base;
  }

  function preloadPetAsset(itemId) {
    const petItem = getItem('pet', itemId);
    if (
      petItem &&
      petItem.sprite &&
      typeof window !== 'undefined' &&
      window.StarlightAssets &&
      window.StarlightAssets.loadKeys
    ) {
      window.StarlightAssets.loadKeys([petItem.sprite, `${petItem.sprite}_atk`]);
    }
  }


  function getEquippedItem(category) {
    const st = getShopState();
    return getItem(category, st.equipped[category]) || getItem(category, category === 'pet' ? 'pet_dragon' : 'default');
  }

  // Gameplay stats from equipped gear. Sword power never skips skip-count taps:
  // it adds knockback/stun and bonus finisher coins, so math stays the action.
  function getGearStats() {
    const sword = getEquippedItem('sword');
    const shield = getEquippedItem('shield');
    const boots = getEquippedItem('boots');
    const armour = getEquippedItem('armour');
    const pet = getEquippedItem('pet');
    const guard = (shield && shield.stats && shield.stats.guard) || 0;
    const tiers = [sword, shield, boots, armour].map((it) => (it && it.tier) || 0);
    const tierSum = tiers.reduce((a, b) => a + b, 0);
    const upgradedSlots = tiers.filter((t) => t > 0).length;
    const avgTier = Number((tierSum / tiers.length).toFixed(1));
    return {
      swordPower: (sword && sword.stats && sword.stats.power) || 0,
      guard,
      damageReductionPct: [0, 10, 18, 26, 34, 42][Math.min(5, guard)] || 0,
      speedPct: (boots && boots.stats && boots.stats.speedPct) || 0,
      maxHpBonus: (armour && armour.stats && armour.stats.maxHpBonus) || 0,
      petPower: (pet && pet.stats && pet.stats.petPower) || 1,
      gearTier: Math.round(tierSum / tiers.length),
      avgTier,
      upgradedSlots,
      minTier: Math.min.apply(null, tiers),
      bestTier: Math.max.apply(null, tiers),
      tiers: { sword: tiers[0], shield: tiers[1], boots: tiers[2], armour: tiers[3] },
    };
  }

  // Recommended (never required) gear tier for a map: Map 2 wants Tier 1, etc.
  function getRecommendedGear(biomeOrId) {
    let order = 1;
    let name = 'Windmill Meadow';
    if (typeof window !== 'undefined' && window.StarlightBiomes) {
      const b = typeof biomeOrId === 'string' ? window.StarlightBiomes.getBiome(biomeOrId) : biomeOrId;
      if (b) { order = b.order || 1; name = b.name || name; }
    } else if (biomeOrId && typeof biomeOrId === 'object') {
      order = biomeOrId.order || 1; name = biomeOrId.name || name;
    }
    const recommendedTier = Math.max(0, Math.min(5, order - 1));
    const stats = getGearStats();
    return {
      biomeName: name,
      recommendedTier,
      gearTier: stats.gearTier,
      ready: stats.gearTier >= recommendedTier,
      label: recommendedTier === 0
        ? 'Starter gear is perfect here!'
        : stats.gearTier >= recommendedTier
        ? `⭐ Gear ready for ${name} (Tier ${stats.gearTier})!`
        : `💡 Tip: Tier ${recommendedTier} gear helps in ${name} — you can still try now!`,
    };
  }

  function isItemMapUnlocked(item) {
    if (!item || !item.mapId || item.tier <= 1) return true;
    if (typeof window !== 'undefined' && window.StarlightMath && window.StarlightMath.isBiomeUnlocked) {
      return window.StarlightMath.isBiomeUnlocked(item.mapId);
    }
    return true;
  }

  // The one clear next equipment goal: lowest unowned, map-unlocked gear tier.
  // Recommended only, never a hard gate for trying the next map.
  function getNextEquipment(gameState) {
    const st = getShopState(gameState);
    const categoryOrder = { sword: 0, shield: 1, boots: 2, armour: 3 };
    const candidates = SHOP_ITEMS
      .filter((it) => GEAR_CATEGORIES.includes(it.category) && (it.tier || 0) > 0)
      .filter((it) => !st.owned.includes(it.id))
      .filter((it) => isItemMapUnlocked(it))
      .sort((a, b) =>
        (a.tier - b.tier) ||
        (a.price - b.price) ||
        ((categoryOrder[a.category] ?? 9) - (categoryOrder[b.category] ?? 9))
      );
    const item = candidates[0] ? getWeaponDisplay(candidates[0]) : null;
    if (!item) {
      return {
        item: null,
        coins: st.coins,
        price: 0,
        affordable: false,
        shortfall: 0,
        progressPct: 100,
        complete: true,
      };
    }
    const shortfall = Math.max(0, item.price - st.coins);
    return {
      item,
      coins: st.coins,
      price: item.price,
      affordable: shortfall === 0,
      shortfall,
      progressPct: item.price > 0
        ? Math.max(0, Math.min(100, Math.round((st.coins / item.price) * 100)))
        : 100,
      complete: false,
    };
  }

  function buyItem(itemId, category, gameState) {
    const item = getItemById(itemId, category);
    if (!item) return { ok: false, error: 'Item not found.' };

    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };

    if (!isItemMapUnlocked(item)) {
      return { ok: false, error: 'Explore that map first to unlock this gear!' };
    }
    if (item.category !== 'consumable' && item.category !== 'treat' && isOwned(item.id, item.category)) {
      return { ok: false, error: 'You already own this item!' };
    }

    const currentCoins =
      gameState && gameState.hero ? gameState.hero.coins : store.getSave().hero.coins || 0;
    if (currentCoins < item.price) {
      const need = item.price - currentCoins;
      return { ok: false, error: `Need ${need} more 🪙 coins!` };
    }

    const nextCoins = currentCoins - item.price;
    if (gameState && gameState.hero) {
      gameState.hero.coins = nextCoins;
    }
    store.updateHero({ coins: nextCoins });

    if (item.category === 'sticker') {
      let prevCount = 0;
      let nextCount = 0;
      store.updateSection('collection', (draft) => {
        if (!Array.isArray(draft.stickers)) draft.stickers = [];
        prevCount = draft.stickers.length;
        if (!draft.stickers.includes(item.id)) draft.stickers.push(item.id);
        nextCount = draft.stickers.length;
      });
      const milestone = [3, 6, 10].find((m) => prevCount < m && nextCount >= m) || null;
      return { ok: true, item, coinsLeft: nextCoins, stickerCount: nextCount, stickerMilestone: milestone };
    } else if (item.category === 'consumable') {
      store.updateSection('shop', (draft) => {
        if (!draft.consumables) draft.consumables = { fiftyFifty: 0 };
        draft.consumables.fiftyFifty = (draft.consumables.fiftyFifty || 0) + 1;
      });
    } else if (item.category === 'treat') {
      const activePetId = getShopState(gameState).equipped.pet || 'pet_dragon';
      let prevTreats = 0;
      let nextTreats = 1;
      store.updateSection('shop', (draft) => {
        if (!draft.petFriendship || typeof draft.petFriendship !== 'object') draft.petFriendship = {};
        prevTreats = Math.max(0, Number(draft.petFriendship[activePetId]) || 0);
        nextTreats = prevTreats + 1;
        draft.petFriendship[activePetId] = nextTreats;
      });
      const petItem = getItem('pet', activePetId) || getItem('pet', 'pet_dragon');
      const friendship = getPetFriendship(activePetId);
      return {
        ok: true,
        item,
        coinsLeft: nextCoins,
        petId: activePetId,
        petName: (petItem && (petItem.shortName || petItem.name)) || 'Sparky',
        friendship,
        justUnlockedGlow: prevTreats < 3 && nextTreats >= 3,
        justUnlockedCrown: prevTreats < 5 && nextTreats >= 5,
      };
    } else {
      store.updateSection('shop', (draft) => {
        if (!Array.isArray(draft.owned)) draft.owned = [];
        if (!draft.owned.includes(item.id)) draft.owned.push(item.id);
        if (!draft.equipped) draft.equipped = Object.assign({}, DEFAULT_EQUIPPED);
        draft.equipped[item.category] = item.id;
      });
      if (item.category === 'pet') preloadPetAsset(item.id);
    }

    return { ok: true, item, coinsLeft: nextCoins };
  }

  function equipItem(category, itemId) {
    if (!EQUIP_CATEGORIES.includes(category)) {
      return { ok: false, error: 'Not an equippable cosmetic.' };
    }
    if (!isOwned(itemId, category)) {
      return { ok: false, error: 'Unlock this item first!' };
    }
    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };
    store.updateSection('shop', (draft) => {
      if (!draft.equipped) draft.equipped = Object.assign({}, DEFAULT_EQUIPPED);
      draft.equipped[category] = itemId;
    });
    if (category === 'pet') preloadPetAsset(itemId);
    return { ok: true, category, itemId };
  }

  function getFiftyFiftyCount() {
    const st = getShopState();
    return (st.consumables && st.consumables.fiftyFifty) || 0;
  }

  function useFiftyFifty() {
    const store = getStorage();
    if (!store) return false;
    const count = getFiftyFiftyCount();
    if (count <= 0) return false;
    store.updateSection('shop', (draft) => {
      if (!draft.consumables) draft.consumables = { fiftyFifty: 0 };
      draft.consumables.fiftyFifty = Math.max(0, (draft.consumables.fiftyFifty || 0) - 1);
    });
    return true;
  }

  function feedActivePet(gameState) {
    return buyItem('pet_treat_starlight', 'treat', gameState);
  }

  function getEquippedVisuals(equippedOverride) {
    const eq = (equippedOverride && typeof equippedOverride === 'object') ? equippedOverride : getShopState().equipped;
    const capeItem = getItem('cape', eq.cape) || getItem('cape', 'default');
    const wingItem = getItem('wing', eq.wing) || getItem('wing', 'default');
    const swordItem = getItem('sword', eq.sword) || getItem('sword', 'default');
    const hatItem = getItem('hat', eq.hat) || getItem('hat', 'default');
    const petItem = getItem('pet', eq.pet) || getItem('pet', 'pet_dragon');
    const sparkyItem = getItem('sparky', eq.sparky) || getItem('sparky', 'default');
    const shieldItem = getItem('shield', eq.shield) || getItem('shield', 'default');
    const bootsItem = getItem('boots', eq.boots) || getItem('boots', 'default');
    const armourItem = getItem('armour', eq.armour) || getItem('armour', 'default');
    return {
      cape: capeItem ? capeItem.visual : null,
      wing: wingItem ? wingItem.visual : null,
      sword: swordItem ? swordItem.visual : null,
      hat: hatItem ? hatItem.visual : null,
      pet: petItem ? Object.assign({ id: petItem.id, name: petItem.name, shortName: petItem.shortName || petItem.name }, petItem.visual) : null,
      petFriendship: equippedOverride ? null : getPetFriendship(eq.pet || 'pet_dragon'),
      sparky: sparkyItem ? sparkyItem.visual : null,
      shield: shieldItem ? Object.assign({ id: shieldItem.id, name: shieldItem.name, tier: shieldItem.tier || 0 }, shieldItem.visual) : null,
      boots: bootsItem ? Object.assign({ id: bootsItem.id, name: bootsItem.name, tier: bootsItem.tier || 0 }, bootsItem.visual) : null,
      armour: armourItem ? Object.assign({ id: armourItem.id, name: armourItem.name, tier: armourItem.tier || 0 }, armourItem.visual) : null,
      gear: equippedOverride ? null : getGearStats(),
      equipped: eq,
    };
  }

  function unlockAllItems() {
    const store = getStorage();
    if (!store) return false;
    const equipIds = SHOP_ITEMS.filter(
      (it) => EQUIP_CATEGORIES.includes(it.category) && it.id !== 'default' && it.id !== 'pet_dragon'
    ).map((it) => it.id);
    const stickerIds = SHOP_ITEMS.filter((it) => it.category === 'sticker').map((it) => it.id);

    store.updateSection('shop', (draft) => {
      draft.owned = Array.from(new Set([...(draft.owned || []), ...equipIds]));
      if (!draft.consumables) draft.consumables = { fiftyFifty: 0 };
      draft.consumables.fiftyFifty = Math.max(5, draft.consumables.fiftyFifty || 0);
    });
    store.updateSection('collection', (draft) => {
      draft.stickers = Array.from(new Set([...(draft.stickers || []), ...stickerIds]));
    });
    if (typeof window !== 'undefined' && window.StarlightAssets && window.StarlightAssets.loadKeys) {
      window.StarlightAssets.loadKeys([
        'pet_slime_pup',
        'pet_owl_chick',
        'pet_kitsune',
        'pet_phoenix',
        'pet_dino',
        'pet_unicorn',
        'pet_solar_dragon',
      ]);
    }
    return true;
  }

  function getPinnedStickers() {
    const store = getStorage();
    const save = store ? store.getSave() : null;
    const col = (save && save.collection) || {};
    const owned = Array.isArray(col.stickers) ? col.stickers : [];
    const pinned = Array.isArray(col.pinnedStickers) ? col.pinnedStickers.filter((id) => owned.includes(id)) : [];
    return pinned.slice(0, 3);
  }

  function togglePinSticker(stickerId) {
    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };
    const save = store.getSave();
    const owned = (save.collection && Array.isArray(save.collection.stickers)) ? save.collection.stickers : [];
    if (!owned.includes(stickerId)) {
      return { ok: false, error: 'Collect this sticker in the Coin Shop first!' };
    }
    const existingPinned = getPinnedStickers();
    if (!existingPinned.includes(stickerId) && existingPinned.length >= 3) {
      return { ok: false, error: '3 stickers max — unpin one first!' };
    }
    let isPinned = false;
    let nextPinned = [];
    store.updateSection('collection', (draft) => {
      const cur = Array.isArray(draft.pinnedStickers) ? draft.pinnedStickers.filter((id) => owned.includes(id)) : [];
      const idx = cur.indexOf(stickerId);
      if (idx >= 0) {
        cur.splice(idx, 1);
        isPinned = false;
      } else {
        cur.push(stickerId);
        isPinned = true;
      }
      draft.pinnedStickers = cur.slice(0, 3);
      nextPinned = draft.pinnedStickers.slice();
    });
    return { ok: true, stickerId, isPinned, pinned: nextPinned };
  }

  function getActiveSticker() {
    const store = getStorage();
    const save = store ? store.getSave() : null;
    const col = (save && save.collection) || {};
    const owned = Array.isArray(col.stickers) ? col.stickers : [];
    const pinned = getPinnedStickers();
    const activeId = pinned[0] || owned[0] || null;
    if (!activeId) return null;
    return getItem('sticker', activeId);
  }

  function resetShopItems() {
    const store = getStorage();
    if (!store) return false;
    store.updateSection('shop', {
      owned: [],
      equipped: Object.assign({}, DEFAULT_EQUIPPED),
      consumables: { fiftyFifty: 0 },
      petFriendship: {},
    });
    store.updateSection('collection', (draft) => {
      draft.stickers = [];
      draft.pinnedStickers = [];
    });
    return true;
  }

  function preloadAllPets() {
    if (typeof window !== 'undefined' && window.StarlightAssets && window.StarlightAssets.loadKeys) {
      return window.StarlightAssets.loadKeys([
        'pet_dragon_atk',
        'pet_slime_pup',
        'pet_slime_pup_atk',
        'pet_owl_chick',
        'pet_owl_chick_atk',
        'pet_kitsune',
        'pet_kitsune_atk',
        'pet_phoenix',
        'pet_phoenix_atk',
        'pet_dino',
        'pet_dino_atk',
        'pet_unicorn',
        'pet_unicorn_atk',
        'pet_solar_dragon',
        'pet_solar_dragon_atk',
      ]);
    }
    return Promise.resolve([]);
  }

  const STAR_BOOTH_ITEMS = [
    { id: 'trail_butterflies', kind: 'trail', name: 'Meadow Butterflies', icon: '🦋', starCost: 3, color: '#ffe066', desc: 'Fluttering golden butterflies follow your footsteps!' },
    { id: 'trail_snowflakes', kind: 'trail', name: 'Frost Snowflakes', icon: '❄️', starCost: 3, color: '#8ef5ff', desc: 'Sparkling ice-blue snowflakes drift behind you!' },
    { id: 'trail_music', kind: 'trail', name: 'Musical Notes', icon: '🎵', starCost: 4, color: '#ff8ee0', desc: 'Cheerful storybook music notes dance as you walk!' },
    { id: 'trail_starlight', kind: 'trail', name: 'Golden Starlight', icon: '✨', starCost: 5, color: '#ffd94a', desc: 'Twinkling golden 4-point stars shimmer in your wake!' },
    { id: 'title_meadow_guardian', kind: 'title', name: 'Meadow Guardian', icon: '🌿', starCost: 2, desc: 'Display "🌿 Meadow Guardian" on your Hero Profile!' },
    { id: 'title_spell_whiz', kind: 'title', name: 'Spell Whiz', icon: '🪄', starCost: 2, desc: 'Display "🪄 Spell Whiz" on your Hero Profile!' },
    { id: 'title_card_hunter', kind: 'title', name: 'Card Hunter', icon: '🃏', starCost: 3, desc: 'Display "🃏 Card Hunter" on your Hero Profile!' },
    { id: 'title_bestie_champion', kind: 'title', name: 'Bestie Champion', icon: '🐾', starCost: 4, desc: 'Display "🐾 Bestie Champion" on your Hero Profile!' },
    { id: 'title_dragon_tamer', kind: 'title', name: 'Dragon Tamer', icon: '🐉', starCost: 5, desc: 'Display "🐉 Dragon Tamer" on your Hero Profile!' },
    { id: 'wand_pack_2', kind: 'wand_pack', name: 'Star Wand Pack (+2 Wands)', icon: '🪄', starCost: 5, wands: 2, desc: 'Refill +2 precious 50/50 Star Wands for tough boss spells!' },
  ];

  function getStarBoothItems() {
    return STAR_BOOTH_ITEMS.map((item) => Object.assign({}, item));
  }

  function getStarBoothItem(itemId) {
    return STAR_BOOTH_ITEMS.find((x) => x.id === itemId) || null;
  }

  function getEquippedTitleInfo() {
    const store = getStorage();
    if (!store) return null;
    const h = store.getSave().hero || {};
    if (!h.equippedTitle) return null;
    return getStarBoothItem(h.equippedTitle);
  }

  function buyStarBoothItem(itemId, gameState) {
    const item = getStarBoothItem(itemId);
    if (!item) return { ok: false, reason: 'not_found', error: 'Star Booth item not found.' };
    const store = getStorage();
    if (!store) return { ok: false, reason: 'unavailable', error: 'Storage unavailable.' };
    const save = store.getSave();
    const heroSave = save.hero || {};
    const unlockedTrails = Array.isArray(heroSave.unlockedTrails) ? heroSave.unlockedTrails.slice() : [];
    const unlockedTitles = Array.isArray(heroSave.unlockedTitles) ? heroSave.unlockedTitles.slice() : [];

    if (item.kind === 'trail' && unlockedTrails.includes(item.id)) {
      return { ok: false, reason: 'already_owned', error: 'You already own this footstep trail!' };
    }
    if (item.kind === 'title' && unlockedTitles.includes(item.id)) {
      return { ok: false, reason: 'already_owned', error: 'You already own this Hero Title!' };
    }

    const curStars =
      gameState && gameState.hero && Number.isFinite(Number(gameState.hero.starCards))
        ? Math.max(0, Math.round(Number(gameState.hero.starCards)))
        : Math.max(0, Number(heroSave.starCards) || 0);
    if (curStars < item.starCost) {
      return { ok: false, reason: 'insufficient_stars', needed: item.starCost - curStars, error: `Need ${item.starCost - curStars} more ⭐ Star Cards!` };
    }

    const remainingStars = curStars - item.starCost;
    if (gameState && gameState.hero) {
      gameState.hero.starCards = remainingStars;
    }

    if (item.kind === 'trail') {
      unlockedTrails.push(item.id);
      store.updateHero({ starCards: remainingStars, unlockedTrails, equippedTrail: item.id });
    } else if (item.kind === 'title') {
      unlockedTitles.push(item.id);
      store.updateHero({ starCards: remainingStars, unlockedTitles, equippedTitle: item.id });
    } else if (item.kind === 'wand_pack') {
      store.updateHero({ starCards: remainingStars });
      const addWands = Math.max(1, Number(item.wands) || 2);
      store.updateSection('shop', (draft) => {
        if (!draft.consumables) draft.consumables = { fiftyFifty: 0 };
        draft.consumables.fiftyFifty = Math.min(99, (Number(draft.consumables.fiftyFifty) || 0) + addWands);
      });
    }
    return { ok: true, item: Object.assign({}, item), remainingStars };
  }

  function equipStarBoothItem(itemId, gameState, kindOverride) {
    const store = getStorage();
    if (!store) return { ok: false, reason: 'unavailable' };
    const heroSave = store.getSave().hero || {};
    if (itemId == null || itemId === '') {
      if (kindOverride === 'title') {
        store.updateHero({ equippedTitle: null });
      } else {
        store.updateHero({ equippedTrail: null });
      }
      return { ok: true, equipped: null };
    }
    const item = getStarBoothItem(itemId);
    if (!item || (item.kind !== 'trail' && item.kind !== 'title')) {
      return { ok: false, reason: 'not_equippable' };
    }
    if (item.kind === 'trail') {
      const owned = Array.isArray(heroSave.unlockedTrails) && heroSave.unlockedTrails.includes(item.id);
      if (!owned) return { ok: false, reason: 'not_owned' };
      const next = heroSave.equippedTrail === item.id ? null : item.id;
      store.updateHero({ equippedTrail: next });
      return { ok: true, equipped: next, item };
    }
    const owned = Array.isArray(heroSave.unlockedTitles) && heroSave.unlockedTitles.includes(item.id);
    if (!owned) return { ok: false, reason: 'not_owned' };
    const next = heroSave.equippedTitle === item.id ? null : item.id;
    store.updateHero({ equippedTitle: next });
    return { ok: true, equipped: next, item };
  }

  const COMPANION_EVO_PREFIXES = [
    { stage: 0, minStars: 0, prefix: 'Baby', scale: 1.0, hasSparkleAura: false, hasCrown: false },
    { stage: 1, minStars: 3, prefix: 'Starlit', scale: 1.06, hasSparkleAura: false, hasCrown: false },
    { stage: 2, minStars: 9, prefix: 'Sky Dancer', scale: 1.12, hasSparkleAura: true, hasCrown: false },
    { stage: 3, minStars: 18, prefix: 'Royal Crown', scale: 1.18, hasSparkleAura: true, hasCrown: true },
  ];

  function getCompanionEvolution(petId, masteryStarsOverride) {
    const id = petId || 'pet_dragon';
    const pet = getItem('pet', id) || getItem('pet', 'pet_dragon');
    const shortName = (pet && (pet.shortName || pet.name)) || 'Sparky';
    const stars =
      typeof masteryStarsOverride === 'number'
        ? Math.max(0, masteryStarsOverride)
        : typeof window !== 'undefined' && window.StarlightMath && window.StarlightMath.getTotalMasteryStars
        ? window.StarlightMath.getTotalMasteryStars()
        : 0;
    let tier = COMPANION_EVO_PREFIXES[0];
    COMPANION_EVO_PREFIXES.forEach((t) => {
      if (stars >= t.minStars) tier = t;
    });
    return {
      petId: id,
      stage: tier.stage,
      stars,
      title: `${tier.prefix} ${shortName}`,
      icon: (pet && pet.icon) || '🐾',
      scale: tier.scale,
      hasSparkleAura: tier.hasSparkleAura,
      hasCrown: tier.hasCrown,
    };
  }

  function getLocalDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function claimDailyPetCuddle(petId, gameState, todayOverride) {
    const store = getStorage();
    if (!store) return { ok: false, reason: 'unavailable' };
    if (gameState && gameState.devSandboxBoss) return { ok: false, reason: 'dev_sandbox' };
    const today =
      typeof todayOverride === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todayOverride)
        ? todayOverride
        : getLocalDateKey();
    const save = store.getSave();
    const camp = (save.profile && save.profile.camp) || {};
    if (camp.lastPetCuddleDay === today) {
      return { ok: false, reason: 'already_cuddled', today };
    }
    const activePetId = petId || (save.shop && save.shop.equipped && save.shop.equipped.pet) || 'pet_dragon';
    store.updateSection('profile', (draft) => {
      if (!draft.camp || typeof draft.camp !== 'object') draft.camp = { trophies: [], lastPetCuddleDay: null };
      draft.camp.lastPetCuddleDay = today;
    });
    store.updateSection('shop', (draft) => {
      if (!draft.petFriendship || typeof draft.petFriendship !== 'object') draft.petFriendship = {};
      const cur = Math.max(0, Number(draft.petFriendship[activePetId]) || 0);
      draft.petFriendship[activePetId] = Math.min(MAX_PET_FRIENDSHIP, cur + 1);
    });
    const curCoins = gameState && gameState.hero ? (gameState.hero.coins || 0) : ((save.hero && save.hero.coins) || 0);
    const nextCoins = curCoins + 5;
    if (gameState && gameState.hero) gameState.hero.coins = nextCoins;
    store.updateHero({ coins: nextCoins });
    return {
      ok: true,
      petId: activePetId,
      coins: 5,
      coinsTotal: nextCoins,
      friendship: getPetFriendship(activePetId),
      today,
    };
  }

  return {
    SHOP_ITEMS,
    STAR_BOOTH_ITEMS,
    getStarBoothItems,
    getStarBoothItem,
    getEquippedTitleInfo,
    buyStarBoothItem,
    equipStarBoothItem,
    getCompanionEvolution,
    claimDailyPetCuddle,
    EQUIP_CATEGORIES,
    GEAR_CATEGORIES,
    DEFAULT_EQUIPPED,
    MAX_PET_FRIENDSHIP,
    getEquippedItem,
    getHeroWeaponTheme,
    getWeaponDisplay,
    getGearStats,
    getRecommendedGear,
    getNextEquipment,
    isItemMapUnlocked,
    getItem,
    getCatalog,
    getShopState,
    getPetFriendship,
    getPetCombatPerk,
    feedActivePet,
    isOwned,
    isEquipped,
    buyItem,
    equipItem,
    getFiftyFiftyCount,
    useFiftyFifty,
    getPinnedStickers,
    togglePinSticker,
    getActiveSticker,
    getEquippedVisuals,
    unlockAllItems,
    resetShopItems,
    preloadAllPets,
  };
})();
