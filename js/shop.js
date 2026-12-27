/* ============================================================================
   js/shop.js — Kid-Friendly Coin Shop (Cosmetics Only + 50/50 Helper Wand)
   Capes, Sword Skins, Sparky Skins, Collectible Stickers & 50/50 Star Wand
   ============================================================================ */
window.StarlightShop = (function () {
  'use strict';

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
      desc: 'A shimmering sky-blue cape with starlight sparkles.',
      visual: { color: '#38b6ff', trim: '#fff394', rainbow: false, sparkle: '#8ae9ff' },
    },
    {
      id: 'cape_aurora',
      category: 'cape',
      name: 'Aurora Frost Cape',
      icon: '❄️',
      price: 55,
      desc: 'Woven from Arctic northern lights in icy mint.',
      visual: { color: '#42e3b8', trim: '#d6fbff', rainbow: false, sparkle: '#a6fff0' },
    },
    {
      id: 'cape_royal',
      category: 'cape',
      name: 'Sunburst Royal Cape',
      icon: '🧡',
      price: 80,
      desc: 'A cozy golden-orange cape fit for a Math Monarch.',
      visual: { color: '#ff8a2b', trim: '#ffe97a', rainbow: false, sparkle: '#ffd257' },
    },
    {
      id: 'cape_rainbow',
      category: 'cape',
      name: 'Rainbow Hero Cape',
      icon: '🌈',
      price: 110,
      desc: 'Flows in cheerful rainbow colours as you explore!',
      visual: { color: '#ff7be5', trim: '#ffffff', rainbow: true, sparkle: '#ffe86b' },
    },

    // ---- Sword Skins ----
    {
      id: 'default',
      category: 'sword',
      name: 'Classic Starblade',
      icon: '⚔️',
      price: 0,
      desc: 'Trusted golden-cream sword arcs.',
      visual: { slashColor: '#fff8c7', coreColor: '#ffffff', sparkle: '#fff099' },
    },
    {
      id: 'sword_frost',
      category: 'sword',
      name: 'Glacius Frostblade',
      icon: '🧊',
      price: 40,
      desc: 'Carves sparkling ice-blue crescent slashes!',
      visual: { slashColor: '#78e8ff', coreColor: '#e8fdff', sparkle: '#8cf2ff' },
    },
    {
      id: 'sword_sunfire',
      category: 'sword',
      name: 'Sunfire Blade',
      icon: '🔥',
      price: 65,
      desc: 'Blazing amber-gold slash waves on every HIT!',
      visual: { slashColor: '#ff9c38', coreColor: '#fff4bd', sparkle: '#ffbe4d' },
    },
    {
      id: 'sword_crystal',
      category: 'sword',
      name: 'Amethyst Crystal Blade',
      icon: '💎',
      price: 90,
      desc: 'Dazzling violet star-crystal sword trails!',
      visual: { slashColor: '#d98aff', coreColor: '#fcebff', sparkle: '#e5a8ff' },
    },

    // ---- Sparky Skins ----
    {
      id: 'default',
      category: 'sparky',
      name: 'Classic Sparky',
      icon: '🐉',
      price: 0,
      desc: 'Your lovable baby sky dragon.',
      visual: { auraColor: null, sparkleColor: '#8cf2ff', badge: '' },
    },
    {
      id: 'sparky_snow',
      category: 'sparky',
      name: 'Frosty Scarf Sparky',
      icon: '🧣',
      price: 45,
      desc: 'Gives Sparky a sparkling Arctic snowflake aura!',
      visual: { auraColor: 'rgba(138, 240, 255, 0.72)', sparkleColor: '#ccf8ff', badge: '❄️' },
    },
    {
      id: 'sparky_golden',
      category: 'sparky',
      name: 'Golden Star Sparky',
      icon: '🌟',
      price: 75,
      desc: 'Surrounds Sparky with a warm golden star halo!',
      visual: { auraColor: 'rgba(255, 224, 92, 0.78)', sparkleColor: '#ffe76e', badge: '⭐' },
    },
    {
      id: 'sparky_cosmic',
      category: 'sparky',
      name: 'Cosmic Nebula Sparky',
      icon: '🪐',
      price: 100,
      desc: 'Dresses Sparky in a dreamy purple galaxy glow!',
      visual: { auraColor: 'rgba(210, 130, 255, 0.78)', sparkleColor: '#e5a8ff', badge: '✨' },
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
      equipped: { cape: 'default', sword: 'default', sparky: 'default' },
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
      equipped: Object.assign({ cape: 'default', sword: 'default', sparky: 'default' }, shop.equipped || {}),
      consumables: Object.assign({ fiftyFifty: 0 }, shop.consumables || {}),
      stickers: Array.isArray(stickers) ? stickers.slice() : [],
      coins,
    };
  }

  function isOwned(itemId, category) {
    if (itemId === 'default') return true;
    const st = getShopState();
    if (category === 'sticker') return st.stickers.includes(itemId);
    if (category === 'consumable') return false; // always buyable again!
    return st.owned.includes(itemId);
  }

  function isEquipped(category, itemId) {
    if (!['cape', 'sword', 'sparky'].includes(category)) return false;
    const st = getShopState();
    return (st.equipped[category] || 'default') === itemId;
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
        if (!draft.equipped) draft.equipped = { cape: 'default', sword: 'default', sparky: 'default' };
        draft.equipped[item.category] = item.id;
      });
    }

    return { ok: true, item, coinsLeft: nextCoins };
  }

  function equipItem(category, itemId) {
    if (!['cape', 'sword', 'sparky'].includes(category)) {
      return { ok: false, error: 'Not an equippable cosmetic.' };
    }
    if (!isOwned(itemId, category)) {
      return { ok: false, error: 'Unlock this item first!' };
    }
    const store = getStorage();
    if (!store) return { ok: false, error: 'Storage unavailable.' };
    store.updateSection('shop', (draft) => {
      if (!draft.equipped) draft.equipped = { cape: 'default', sword: 'default', sparky: 'default' };
      draft.equipped[category] = itemId;
    });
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
    const swordItem = getItem('sword', st.equipped.sword) || getItem('sword', 'default');
    const sparkyItem = getItem('sparky', st.equipped.sparky) || getItem('sparky', 'default');
    return {
      cape: capeItem ? capeItem.visual : null,
      sword: swordItem ? swordItem.visual : null,
      sparky: sparkyItem ? sparkyItem.visual : null,
      equipped: st.equipped,
    };
  }

  return {
    SHOP_ITEMS,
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
  };
})();
