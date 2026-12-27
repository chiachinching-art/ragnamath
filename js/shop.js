/* ============================================================================
   js/shop.js — Kid-Friendly Coin Shop (Visible Cosmetics, Hats, Pets & Helpers)
   Capes, Elemental Swords, Hats & Crowns, 5 Companion Pets, Pet Auras,
   Collectible Stickers & 50/50 Star Wand
   ============================================================================ */
window.StarlightShop = (function () {
  'use strict';

  const EQUIP_CATEGORIES = ['cape', 'wing', 'sword', 'hat', 'pet', 'sparky'];
  const DEFAULT_EQUIPPED = {
    cape: 'default',
    wing: 'default',
    sword: 'default',
    hat: 'default',
    pet: 'pet_dragon',
    sparky: 'default',
  };

  const SHOP_ITEMS = [
    // ---- Hero Capes ----
    {
      id: 'default',
      category: 'cape',
      name: 'Woodland Cloak',
      icon: '🧥',
      price: 0,
      desc: 'Your classic Star Knight tunic.',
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
      visual: {
        slashColor: '#fff8c7',
        coreColor: '#ffffff',
        sparkle: '#fff099',
        element: 'classic',
      },
    },
    {
      id: 'sword_frost',
      category: 'sword',
      name: 'Glacius Frostblade',
      icon: '🧊',
      price: 40,
      desc: 'Wields an icy crystal blade with freezing snow-slash waves!',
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
      desc: 'Your classic Star Knight winged circlet.',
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

    // ---- Purchasable Companion Pets (8 Adorable Fantasy Buddies with Battle Moves!) ----
    {
      id: 'pet_dragon',
      category: 'pet',
      name: 'Sparky Sky-Dragon',
      shortName: 'Sparky',
      icon: '🐉',
      sprite: 'pet_dragon',
      price: 0,
      desc: 'Fires crackling Starfire Bolts alongside you in battle!',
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
      desc: 'Tosses bouncy Aqua Bubble Bombs at critters during combos!',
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
      desc: 'Casts Golden Wisdom Stars during your battle strikes!',
      visual: {
        sprite: 'pet_owl_chick',
        trailColor: '#ffd875',
        motion: 'flutter',
        scale: 0.98,
        battleMove: 'Wisdom Star',
        attackKind: 'magic',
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
      desc: 'Playful baby T-Rex who unleashes a Mini Dino Stomp shockwave!',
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
      desc: 'Launches swirling Fox-Fire Star Orbs in every encounter!',
      visual: {
        sprite: 'pet_kitsune',
        trailColor: '#e6b8ff',
        motion: 'glide',
        scale: 1.04,
        battleMove: 'Fox-Fire Orbs',
        attackKind: 'magic',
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
      desc: 'Shoots a Rainbow Horn Beam and gently heals you +5 HP per strike!',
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
      desc: 'Swoops in a blazing Sunfire Dive alongside your sword strikes!',
      visual: {
        sprite: 'pet_phoenix',
        trailColor: '#ff9f43',
        motion: 'hover',
        scale: 1.05,
        battleMove: 'Sunfire Dive',
        attackKind: 'fire',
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
      desc: 'Royal crimson flame dragon launching blazing Solar Fireballs!',
      visual: {
        sprite: 'pet_solar_dragon',
        trailColor: '#ff6e40',
        motion: 'hover',
        scale: 1.08,
        battleMove: 'Solar Fireball',
        attackKind: 'fire',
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
      price: 20,
      desc: 'Tap during a math question to gently hide 1 wrong choice!',
    },
  ];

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
      stickers: Array.isArray(stickers) ? stickers.slice() : [],
      coins,
    };
  }

  function isOwned(itemId, category) {
    if (itemId === 'default') return true;
    if (category === 'pet' && itemId === 'pet_dragon') return true;
    const st = getShopState();
    if (category === 'sticker') return st.stickers.includes(itemId);
    if (category === 'consumable') return false; // always buyable again!
    return st.owned.includes(itemId);
  }

  function isEquipped(category, itemId) {
    if (!EQUIP_CATEGORIES.includes(category)) return false;
    const st = getShopState();
    const fallback = category === 'pet' ? 'pet_dragon' : 'default';
    return (st.equipped[category] || fallback) === itemId;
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
      window.StarlightAssets.loadKeys([petItem.sprite]);
    }
  }

  function buyItem(itemId, category, gameState) {
    const item = getItemById(itemId, category);
    if (!item) return { ok: false, error: 'Item not found.' };

    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };

    if (item.category !== 'consumable' && isOwned(item.id, item.category)) {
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
      store.updateSection('collection', (draft) => {
        if (!Array.isArray(draft.stickers)) draft.stickers = [];
        if (!draft.stickers.includes(item.id)) draft.stickers.push(item.id);
      });
    } else if (item.category === 'consumable') {
      store.updateSection('shop', (draft) => {
        if (!draft.consumables) draft.consumables = { fiftyFifty: 0 };
        draft.consumables.fiftyFifty = (draft.consumables.fiftyFifty || 0) + 1;
      });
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

  function getEquippedVisuals() {
    const st = getShopState();
    const capeItem = getItem('cape', st.equipped.cape) || getItem('cape', 'default');
    const wingItem = getItem('wing', st.equipped.wing) || getItem('wing', 'default');
    const swordItem = getItem('sword', st.equipped.sword) || getItem('sword', 'default');
    const hatItem = getItem('hat', st.equipped.hat) || getItem('hat', 'default');
    const petItem = getItem('pet', st.equipped.pet) || getItem('pet', 'pet_dragon');
    const sparkyItem = getItem('sparky', st.equipped.sparky) || getItem('sparky', 'default');
    return {
      cape: capeItem ? capeItem.visual : null,
      wing: wingItem ? wingItem.visual : null,
      sword: swordItem ? swordItem.visual : null,
      hat: hatItem ? hatItem.visual : null,
      pet: petItem ? Object.assign({ id: petItem.id, name: petItem.name, shortName: petItem.shortName || petItem.name }, petItem.visual) : null,
      sparky: sparkyItem ? sparkyItem.visual : null,
      equipped: st.equipped,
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

  function resetShopItems() {
    const store = getStorage();
    if (!store) return false;
    store.updateSection('shop', {
      owned: [],
      equipped: Object.assign({}, DEFAULT_EQUIPPED),
      consumables: { fiftyFifty: 0 },
    });
    store.updateSection('collection', (draft) => {
      draft.stickers = [];
    });
    return true;
  }

  function preloadAllPets() {
    if (typeof window !== 'undefined' && window.StarlightAssets && window.StarlightAssets.loadKeys) {
      return window.StarlightAssets.loadKeys([
        'pet_slime_pup',
        'pet_owl_chick',
        'pet_kitsune',
        'pet_phoenix',
        'pet_dino',
        'pet_unicorn',
        'pet_solar_dragon',
      ]);
    }
    return Promise.resolve([]);
  }

  return {
    SHOP_ITEMS,
    EQUIP_CATEGORIES,
    getItem,
    getCatalog,
    getShopState,
    isOwned,
    isEquipped,
    buyItem,
    equipItem,
    getFiftyFiftyCount,
    useFiftyFifty,
    getEquippedVisuals,
    unlockAllItems,
    resetShopItems,
    preloadAllPets,
  };
})();
