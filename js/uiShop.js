/* ============================================================================
   js/uiShop.js — 5-Tab Coin Shop, Live Dress-Up Preview RAF Loop, Stickers &
   Pinned Stickers, Monster Card Album & Card Drop Flip Modal
   Part of StarlightUI (loaded before js/ui.js)
   ============================================================================ */
(function () {
  'use strict';

  const parts = (window._StarlightUIParts = window._StarlightUIParts || {});

  const SHOP_GROUPS = {
    gear: {
      cats: [
        { id: 'all', label: 'All Gear' },
        { id: 'sword', label: '⚔️ Swords' },
        { id: 'shield', label: '🛡️ Shields' },
        { id: 'boots', label: '👟 Boots' },
        { id: 'armour', label: '🍃 Armour' },
      ],
    },
    style: {
      cats: [
        { id: 'all', label: 'All Style' },
        { id: 'cape', label: '🧥 Capes' },
        { id: 'wing', label: '🪽 Wings' },
        { id: 'hat', label: '👑 Hats' },
      ],
    },
    pets: {
      cats: [
        { id: 'all', label: 'All Pets' },
        { id: 'pet', label: '🐾 Pets' },
        { id: 'sparky', label: '✨ Auras' },
        { id: 'treat', label: '🍪 Treats' },
      ],
    },
    sticker: { cats: [{ id: 'sticker', label: '⭐ Stickers' }] },
    consumable: {
      cats: [
        { id: 'all', label: 'All Helpers' },
        { id: 'consumable', label: '🪄 Wands' },
        { id: 'treat', label: '🍪 Treats' },
      ],
    },
    starbooth: {
      cats: [
        { id: 'all', label: 'All ⭐' },
        { id: 'forge', label: '✨ Shiny Forge' },
        { id: 'trail', label: '🦋 Trails' },
        { id: 'title', label: '🏷️ Titles' },
        { id: 'wand_pack', label: '🪄 Wands' },
      ],
    },
  };

  parts.createShop = function createShop(ctx) {
    const els = ctx.els;
    const Audio = window.StarlightAudio;
    const Assets = window.StarlightAssets;

    let activeAlbumFilter = 'all';
    let activeShopGroup = 'gear';
    let activeShopCategory = 'all';
    let shopPreviewRaf = 0;
    let shopTestSwingTimer = 0;
    let shopEquipBurst = { timer: 0, target: 'hero', color: '#ffe866', cheer: '' };
    let shopPreviewLastTs = 0;
    let activeCardDrop = null;

    function clearActiveCardDrop() {
      if (els.cardDropModal) els.cardDropModal.classList.add('hidden');
      activeCardDrop = null;
    }

    function setShopGroup(group, cat) {
      activeShopGroup = group || 'gear';
      const grp = SHOP_GROUPS[activeShopGroup] || SHOP_GROUPS.gear;
      activeShopCategory = cat || grp.cats[0].id;
    }

    /* ---------- Monster Card Drop Reveal ---------- */
    function openNextCardDrop(state) {
      if (!els.cardDropModal || activeCardDrop) return false;
      const gs = state || ctx.getGameState();
      if (!gs || !Array.isArray(gs.pendingCardDrops) || gs.pendingCardDrops.length === 0) return false;
      if (ctx.isMathActive()) return false;
      // A chest/victory/shop/album modal already on screen goes first; the
      // queued card is shown by updateHud as soon as that modal closes.
      const blocking = [
        els.chestRewardModal, els.stageSummaryModal, els.shopModal, els.albumModal, els.spellbookModal,
        els.sessionsModal, els.settingsModal, els.dailyModal, els.parentModal,
        els.profileModal, els.devModal, els.bigMapModal, els.certificateModal,
      ];
      if (blocking.some((el) => el && !el.classList.contains('hidden'))) return false;
      if (ctx.isStartPageOpen() || ctx.isPortrait()) return false;

      // Collect any just-dropped coin loot immediately so the Coin HUD is settled
      // while the child views their new Monster Card.
      if (window.StarlightEntities && window.StarlightEntities.collectRemainingLoot) {
        window.StarlightEntities.collectRemainingLoot(gs);
      }

      // Never open the full-screen Card Drop modal for duplicate non-shiny cards!
      let nextDrop = null;
      while (gs.pendingCardDrops.length > 0) {
        const cand = gs.pendingCardDrops.shift();
        if (cand && (cand.isNewCard || cand.becameShiny)) {
          nextDrop = cand;
          break;
        }
      }
      if (!nextDrop) return false;
      activeCardDrop = nextDrop;
      const drop = activeCardDrop;
      const Biomes = window.StarlightBiomes;
      const resolvedCfg = (!drop.sprite && Biomes && Biomes.getMonsterConfig && drop.monsterId)
        ? Biomes.getMonsterConfig(drop.monsterId, !!drop.isBoss)
        : null;
      const spriteKey = drop.sprite || (resolvedCfg && resolvedCfg.sprite) || 'monster_acorn';
      const spriteUrl = Assets && Assets.getSpritePreviewUrl
        ? Assets.getSpritePreviewUrl(spriteKey)
        : `./assets/${spriteKey}.webp`;
      if (Assets && Assets.loadKeys && !Assets.get(spriteKey)) {
        Assets.loadKeys([spriteKey]);
      }
      if (els.toastBanner) {
        els.toastBanner.classList.add('hidden');
      }
      if (els.cardDropImg) {
        els.cardDropImg.removeAttribute('src');
        els.cardDropImg.src = spriteUrl;
        els.cardDropImg.alt = `${drop.name} monster card`;
      }
      if (els.cardDropTitle) {
        els.cardDropTitle.textContent = drop.becameShiny
          ? '✨ Shiny Monster Card!'
          : drop.isNewCard
          ? '🎉 New Monster Card!'
          : '🃏 Duplicate Card!';
      }
      if (els.cardDropName) els.cardDropName.textContent = drop.name;
      if (els.cardDropTag) {
        els.cardDropTag.textContent = drop.becameShiny
          ? '✨ SHINY!'
          : drop.isNewCard
          ? 'NEW CARD!'
          : `COPY ×${drop.copies || 2}`;
      }
      if (els.cardDropText) {
        const progress = drop.discovered != null && drop.total != null
          ? ` Album: ${drop.discovered} different cards found of ${drop.total}.`
          : '';
        const pity = drop.pityDrop ? ' Lucky pity drop — your patience paid off!' : '';
        els.cardDropText.textContent = drop.isDuplicate && drop.duplicateReward
          ? `Duplicate converted to +${drop.duplicateReward.coins} 🪙 coins and +${drop.duplicateReward.starCards} ⭐ Star Card.${progress}${pity}`
          : `Added to your Album!${progress}${pity}`;
      }
      if (els.victoryModal) els.victoryModal.classList.add('hidden');
      els.cardDropModal.classList.remove('hidden');
      if (els.cardDropCard) {
        els.cardDropCard.classList.remove('card-drop-flip');
        void els.cardDropCard.offsetWidth;
        els.cardDropCard.classList.add('card-drop-flip');
      }
      if (Audio.starCard) Audio.starCard();
      return true;
    }

    function closeCardDropModal(openAlbum) {
      if (els.cardDropModal) els.cardDropModal.classList.add('hidden');
      activeCardDrop = null;
      ctx.holdEncountersAfterModal();
      const gs = ctx.getGameState();
      if (openAlbum) {
        const shouldReturn = !!ctx.getLastVictory();
        openAlbumModal();
        ctx.setReturnToVictoryAfter(shouldReturn ? 'album' : null);
        return;
      }
      if (gs && Array.isArray(gs.pendingCardDrops) && gs.pendingCardDrops.length > 0) {
        if (openNextCardDrop(gs)) return;
      }
      if (gs && gs.pendingStageSummaryToast) {
        const summaryMsg = gs.pendingStageSummaryToast;
        gs.pendingStageSummaryToast = null;
        ctx.showToast(summaryMsg);
      }
      const pending = ctx.getLastVictory();
      if (pending) {
        ctx.setLastVictory(null);
        ctx.openVictoryModal(pending.res, pending.state, true);
        return;
      }
      if (ctx.flushPendingNextStationBanner) ctx.flushPendingNextStationBanner();
    }

    /* ---------- Monster Card Album Modal ---------- */
    function openAlbumModal() {
      ctx.closeAllOverlays();
      renderAlbumModal();
      if (els.albumModal) els.albumModal.classList.remove('hidden');
      Audio.hintChime();
    }

    function closeAlbumModal() {
      const wasOpen = !!(els.albumModal && !els.albumModal.classList.contains('hidden'));
      ctx.holdEncountersAfterModal();
      if (els.albumModal) els.albumModal.classList.add('hidden');
      if (wasOpen && ctx.notifyGuideEvent) ctx.notifyGuideEvent('album_closed');
      ctx.reopenVictoryIfNeeded('album');
      if (ctx.flushPendingNextStationBanner) ctx.flushPendingNextStationBanner();
    }

    function renderAlbumModal() {
      const Col = window.StarlightCollection;
      const Biomes = window.StarlightBiomes;
      if (!Col || !els.albumGrid) return;

      const summary = Col.getSummary();
      if (els.albumSummaryPill) {
        els.albumSummaryPill.textContent = `${summary.discovered} different cards found of ${summary.total} · ✨ ${summary.shinyCount} Shiny`;
      }

      const eqCard = Col.getEquippedCardInfo ? Col.getEquippedCardInfo() : null;
      if (els.albumEquippedBar) {
        if (eqCard) {
          const eqUrl = Assets.getSpritePreviewUrl
            ? Assets.getSpritePreviewUrl(eqCard.monster.sprite)
            : `./assets/${eqCard.monster.sprite}.webp`;
          els.albumEquippedBar.innerHTML = `
            <div class="album-eq-info">
              <img class="album-eq-thumb" src="${eqUrl}" alt="${eqCard.monster.name}" />
              <div class="album-eq-text">
                <span class="album-eq-title">🍀 Lucky Card: <strong>${eqCard.monster.name}</strong>${eqCard.shiny ? ' <span class="mc-shiny-tag">✨ SHINY TRAIL</span>' : ''}</span>
                <span class="album-eq-perk">${eqCard.perk.icon} Active Perk: ${eqCard.perk.label}</span>
              </div>
            </div>
            <button type="button" class="glossy-btn btn-blue btn-tiny album-unequip-btn">Unequip</button>
          `;
          const unBtn = els.albumEquippedBar.querySelector('.album-unequip-btn');
          if (unBtn) {
            unBtn.addEventListener('click', () => {
              Col.equipCard(null);
              const gs = ctx.getGameState();
              if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) {
                window.StarlightEntities.applyEquipment(gs);
              }
              if (window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
                window.StarlightCoop.refreshLocalProfile();
              }
              Audio.hintChime();
              ctx.showToast('🍀 Lucky Monster Card unequipped.');
              renderAlbumModal();
            });
          }
        } else {
          els.albumEquippedBar.innerHTML = `
            <span class="album-eq-empty">🍀 <strong>Lucky Card Slot:</strong> Tap <em>Equip Lucky Card</em> on any collected card for a gentle perk (and ✨ sparkle trail on Shiny cards)!</span>
          `;
        }
      }

      if (els.albumFilterTabs && Biomes) {
        els.albumFilterTabs.innerHTML = '';
        const tabs = [{ id: 'all', label: `🌟 All (${summary.discovered}/${summary.total})` }];
        Biomes.getBiomeList().forEach((b) => {
          const sub = summary.byBiome[b.id] || { discovered: 0, total: 0 };
          tabs.push({ id: b.id, label: `${b.icon} ${b.shortLabel} (${sub.discovered}/${sub.total})` });
        });
        if (window.StarlightCertificate) {
          const stk = window.StarlightCertificate.getStickerSummary();
          tabs.push({
            id: 'stickers',
            label: `⭐ Stickers (${stk.collected}/${stk.total})`,
          });
        }
        tabs.forEach((t) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `album-tab-btn${activeAlbumFilter === t.id ? ' active' : ''}`;
          btn.dataset.albumTab = t.id;
          btn.textContent = t.label;
          btn.addEventListener('click', () => {
            activeAlbumFilter = t.id;
            renderAlbumModal();
          });
          els.albumFilterTabs.appendChild(btn);
        });
      }

      els.albumGrid.innerHTML = '';
      let markedGuideEquip = false;

      if (activeAlbumFilter === 'stickers' && window.StarlightCertificate) {
        const stk = window.StarlightCertificate.getStickerSummary();
        stk.items.forEach((s) => {
          const card = document.createElement('div');
          card.className = `monster-card sticker-album-card${s.owned ? ' discovered shiny' : ' locked'}`;
          card.dataset.stickerId = s.id;
          card.innerHTML = `
            <div class="mc-top-row">
              <span class="mc-biome-tag">⭐ Sticker</span>
              ${s.owned ? '<span class="mc-shiny-tag">COLLECTED</span>' : '<span class="mc-biome-tag">🛍️ Shop</span>'}
            </div>
            <div class="mc-art-wrap sticker-art-wrap">
              <span class="sticker-big-icon">${s.icon}</span>
            </div>
            <div class="mc-name">${s.owned ? s.name : '???'}</div>
            <div class="mc-bio">${s.owned ? s.desc : `Unlock in the Coin Shop for 🪙 ${s.price}!`}</div>
            <div class="mc-footer">${s.owned ? '★ In Your Complete Set!' : `🪙 ${s.price} in Coin Shop`}</div>
          `;
          els.albumGrid.appendChild(card);
        });
        return;
      }

      const catalog = Col.getCatalog().filter(
        (m) => activeAlbumFilter === 'all' || m.biomeId === activeAlbumFilter
      );

      catalog.forEach((m) => {
        const prog = Col.getMonsterProgress(m.id);
        const isShiny = !!(prog.cardOwned && prog.shiny);
        const biome = Biomes ? Biomes.getBiome(m.biomeId) : null;
        const perk = Col.getCardPerk ? Col.getCardPerk(m) : null;
        const isEquippedCard = !!(eqCard && eqCard.id === m.id);
        const spriteUrl = Assets.getSpritePreviewUrl
          ? Assets.getSpritePreviewUrl(m.sprite)
          : `./assets/${m.sprite}.webp`;

        const card = document.createElement('div');
        card.className = `monster-card${prog.discovered ? ' discovered' : ' locked'}${isShiny ? ' shiny' : ''}${isEquippedCard ? ' lucky-equipped' : ''}`;
        card.dataset.monsterId = m.id;

        const factsHtml =
          prog.discovered && prog.masteredFacts.length > 0
            ? prog.masteredFacts
                .slice(-3)
                .map((f) => `<span class="mc-fact-chip">${f}</span>`)
                .join('')
            : `<span class="mc-fact-empty">${prog.discovered ? 'Battle more to log facts!' : `Explore ${biome ? biome.name : 'the world'}!`}</span>`;

        const perkHtml = perk
          ? `<div class="mc-perk-pill">🍀 ${perk.label}${isShiny ? ' · ✨ Trail' : ''}</div>`
          : '';

        const equipBtnHtml = prog.discovered
          ? `<button type="button" class="glossy-btn ${isEquippedCard ? 'btn-green' : 'btn-orange'} btn-tiny mc-equip-btn" data-equip-card="${m.id}">${isEquippedCard ? '🍀 Equipped ✓' : '🍀 Equip Lucky Card'}</button>`
          : '';

        card.innerHTML = `
          <div class="mc-top-row">
            <span class="mc-biome-tag">${biome ? `${biome.icon} ${biome.shortLabel}` : 'Meadow'}</span>
            ${isShiny ? '<span class="mc-shiny-tag">✨ SHINY</span>' : m.isBoss ? '<span class="mc-boss-tag">👑 BOSS</span>' : ''}
          </div>
          <div class="mc-art-wrap">
            <img class="mc-sprite" src="${spriteUrl}" alt="${prog.discovered ? m.name : 'Mystery Monster'}" loading="lazy" />
          </div>
          <div class="mc-name">${prog.discovered ? m.name : '???'}</div>
          <div class="mc-bio">${prog.discovered ? m.bio : 'Meet & defeat this critter to reveal its card!'}</div>
          ${perkHtml}
          <div class="mc-facts-row">${factsHtml}</div>
          ${equipBtnHtml}
          <div class="mc-footer">${prog.discovered ? `Defeated ×${prog.defeated} · Copies ×${prog.copies || 1}` : prog.defeated > 0 ? '🃏 Card not dropped yet' : '🔒 Silhouette'}</div>
        `;

        const eqBtn = card.querySelector('.mc-equip-btn');
        if (eqBtn && Col.equipCard) {
          if (!markedGuideEquip && prog.discovered && !isEquippedCard) {
            eqBtn.setAttribute('data-guide-target', 'equip-first-card');
            markedGuideEquip = true;
          }
          eqBtn.addEventListener('click', () => {
            const nextId = isEquippedCard ? null : m.id;
            const res = Col.equipCard(nextId);
            if (res.ok) {
              const gs = ctx.getGameState();
              if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) {
                window.StarlightEntities.applyEquipment(gs);
              }
              if (window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
                window.StarlightCoop.refreshLocalProfile();
              }
              Audio.hintChime();
              ctx.showToast(
                nextId
                  ? `🍀 Equipped ${m.name} (${perk ? perk.label : 'Lucky Perk'}${prog.shiny ? ' + ✨ Shiny Trail' : ''})!`
                  : '🍀 Lucky Monster Card unequipped.'
              );
              if (nextId && ctx.notifyGuideEvent) ctx.notifyGuideEvent('card_equipped');
              renderAlbumModal();
            }
          });
        }
        els.albumGrid.appendChild(card);
      });
    }

    /* ---------- Pinned Stickers in Hero Profile ---------- */
    function renderProfilePinnedStickers(save, onAfterChange) {
      if (!els.profilePinnedStickers || !window.StarlightShop) return;
      const Shop = window.StarlightShop;
      const ownedIds = (save.collection && Array.isArray(save.collection.stickers)) ? save.collection.stickers : [];
      const pinnedIds = Shop.getPinnedStickers ? Shop.getPinnedStickers() : [];
      if (ownedIds.length === 0) {
        els.profilePinnedStickers.innerHTML = `
          <div class="profile-stickers-head"><span>⭐ Pinned Stickers (0/3)</span><span style="font-weight:700;opacity:0.8">Buy stickers in Coin Shop!</span></div>
        `;
        return;
      }
      els.profilePinnedStickers.innerHTML = `
        <div class="profile-stickers-head"><span>⭐ Pinned Stickers (${pinnedIds.length}/3)</span><span style="font-weight:700;opacity:0.8">Tap to peel &amp; pin!</span></div>
        <div class="profile-stickers-row"></div>
      `;
      const row = els.profilePinnedStickers.querySelector('.profile-stickers-row');
      ownedIds.forEach((sid) => {
        const stItem = Shop.getItem('sticker', sid);
        if (!stItem) return;
        const isPinned = pinnedIds.includes(sid);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `sticker-pin-btn${isPinned ? ' pinned' : ''}`;
        b.dataset.pinSticker = sid;
        b.innerHTML = `<span>${stItem.icon}</span><span>${stItem.name.replace(' Sticker', '')}</span><span>${isPinned ? '📌' : '+'}</span>`;
        b.addEventListener('click', () => {
          const res = Shop.togglePinSticker(sid);
          if (!res.ok) {
            Audio.wrongBonk();
            ctx.showToast(res.error || '3 stickers max — unpin one first!');
            return;
          }
          Audio.hintChime();
          const gs = ctx.getGameState();
          if (gs && window.StarlightEntities && window.StarlightEntities.spawnSparkles) {
            window.StarlightEntities.spawnSparkles(gs, gs.hero.x, gs.hero.y - 0.02, '#ffe866', 14, 0.09);
          }
          ctx.syncEmoteStickerButton();
          ctx.renderStartPage();
          if (onAfterChange) onAfterChange();
          const newlyRendered = els.profilePinnedStickers.querySelector(`[data-pin-sticker="${sid}"]`);
          if (newlyRendered) {
            newlyRendered.classList.add('sticker-peel-pop');
            setTimeout(() => newlyRendered.classList.remove('sticker-peel-pop'), 440);
          }
          if (ctx.notifyGuideEvent) ctx.notifyGuideEvent('sticker_pinned');
          ctx.showToast(res.isPinned ? `📌 Pinned ${stItem.icon} ${stItem.name}! Buy in Shop · Pin here · Stamp with 😊!` : `Unpinned ${stItem.icon} ${stItem.name}`);
        });
        row.appendChild(b);
      });
    }

    /* ---------- Coin Shop Modal + Live Dress-Up Preview ---------- */
    function buildShopItemVisualHtml(it) {
      if (it.category === 'pet' && it.sprite) {
        const url = Assets && Assets.getSpritePreviewUrl ? Assets.getSpritePreviewUrl(it.sprite) : `./assets/${it.sprite}.webp`;
        return `<div class="shop-item-icon has-pet-img"><img src="${url}" alt="${it.name}" loading="lazy" /></div>`;
      }
      if (it.category === 'cape' && it.visual) {
        const col = it.visual.rainbow ? 'url(#capeRb)' : it.visual.color || '#3b82d6';
        const trim = it.visual.trim || '#ffe880';
        const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
          <defs><linearGradient id="capeRb" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ff5e9c"/><stop offset="50%" stop-color="#ffe04d"/><stop offset="100%" stop-color="#45d8ff"/>
          </linearGradient></defs>
          <path d="M22 12 L42 12 L54 54 Q32 60 10 54 Z" fill="${col}" stroke="#3b1907" stroke-width="4" stroke-linejoin="round"/>
          <path d="M12 50 Q32 56 52 50" fill="none" stroke="${trim}" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="32" cy="14" r="5.5" fill="${it.visual.clasp || '#ffd84d'}" stroke="#3b1907" stroke-width="2.5"/>
          <polygon points="32,26 35,32 41,33 36,37 38,43 32,40 26,43 28,37 23,33 29,32" fill="${trim}" opacity="0.9"/>
        </svg>`;
        return `<div class="shop-item-icon">${svg}</div>`;
      }
      if (it.category === 'sword' && it.visual) {
        const blade = it.visual.rainbow ? 'url(#swRb)' : it.visual.bladeColor || '#cfdce8';
        const edge = it.visual.edgeColor || '#ffffff';
        const guard = it.visual.guardColor || '#ffd859';
        const gem = it.visual.gemColor || '#6ee8ff';
        const style = it.weaponStyle || 'sword';
        let inner = '';
        if (style === 'ribbon') {
          inner = `
            <path d="M12 46 C14 20 34 10 46 22 C56 32 42 52 28 46 C18 42 26 24 52 16" fill="none" stroke="#3b1907" stroke-width="11" stroke-linecap="round"/>
            <path d="M12 46 C14 20 34 10 46 22 C56 32 42 52 28 46 C18 42 26 24 52 16" fill="none" stroke="${blade}" stroke-width="6.5" stroke-linecap="round"/>
            <path d="M12 46 C14 20 34 10 46 22 C56 32 42 52 28 46 C18 42 26 24 52 16" fill="none" stroke="${edge}" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
            <circle cx="52" cy="16" r="4.5" fill="${gem}" stroke="#3b1907" stroke-width="2"/>`;
        } else if (style === 'ring') {
          inner = `
            <circle cx="32" cy="32" r="20" fill="none" stroke="#3b1907" stroke-width="10"/>
            <circle cx="32" cy="32" r="20" fill="none" stroke="${blade}" stroke-width="6"/>
            <circle cx="32" cy="32" r="14" fill="none" stroke="${edge}" stroke-width="1.8" stroke-dasharray="4 4"/>
            <polygon points="32,16 36,28 48,32 36,36 32,48 28,36 16,32 28,28" fill="${guard}" stroke="#3b1907" stroke-width="2.2"/>
            <circle cx="32" cy="32" r="5" fill="${gem}"/>`;
        } else if (style === 'gauntlet') {
          inner = `
            <rect x="18" y="34" width="28" height="22" rx="6" fill="${guard}" stroke="#3b1907" stroke-width="3.2"/>
            <path d="M16 36 L14 22 Q14 14 22 14 L42 14 Q50 14 50 22 L48 36 Z" fill="${blade}" stroke="#3b1907" stroke-width="3.2" stroke-linejoin="round"/>
            <circle cx="32" cy="26" r="7" fill="${gem}" stroke="#3b1907" stroke-width="2.4"/>
            <circle cx="32" cy="26" r="3" fill="${edge}"/>
            <line x1="22" y1="44" x2="42" y2="44" stroke="#3b1907" stroke-width="2.5"/>`;
        } else if (style === 'fist') {
          inner = `
            <path d="M14 34 L18 18 L28 12 L42 14 L52 24 L48 44 L34 52 L18 48 Z" fill="${blade}" stroke="#3b1907" stroke-width="3.4" stroke-linejoin="round"/>
            <polygon points="28,12 36,24 26,34 18,18" fill="${edge}" opacity="0.55"/>
            <polygon points="42,14 52,24 40,34 36,24" fill="${gem}" opacity="0.8"/>
            <path d="M22 38 L44 36" stroke="#3b1907" stroke-width="3" stroke-linecap="round"/>`;
        } else {
          inner = `
            <g transform="rotate(45 32 32)">
              <path d="M26 42 L26 14 L32 4 L38 14 L38 42 Z" fill="${blade}" stroke="#3b1907" stroke-width="3.2" stroke-linejoin="round"/>
              <path d="M30 40 L30 14 L32 8 L34 14 L34 40 Z" fill="${edge}" opacity="0.85"/>
              <rect x="19" y="40" width="26" height="7" rx="3" fill="${guard}" stroke="#3b1907" stroke-width="3"/>
              <rect x="29" y="47" width="6" height="11" rx="2" fill="#8f5324" stroke="#3b1907" stroke-width="2.5"/>
              <circle cx="32" cy="43.5" r="3" fill="${gem}"/>
            </g>`;
        }
        const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
          <defs><linearGradient id="swRb" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stop-color="#ff6ec7"/><stop offset="50%" stop-color="#ffe45c"/><stop offset="100%" stop-color="#5ce6ff"/>
          </linearGradient></defs>
          ${inner}
        </svg>`;
        return `<div class="shop-item-icon">${svg}</div>`;
      }
      if (it.category === 'wing' && it.visual && it.visual.style && it.visual.style !== 'none') {
        const p1 = it.visual.rainbow ? 'url(#wgRb)' : it.visual.primary || '#fffdf5';
        const p2 = it.visual.secondary || '#ffe699';
        const ol = it.visual.outline || '#593622';
        const inner =
          it.visual.style === 'fairy'
            ? `<path d="M32 34 C22 10 4 14 8 34 C14 38 24 38 32 34 Z M32 34 C42 10 60 14 56 34 C50 38 40 38 32 34 Z M32 36 C20 38 12 52 22 54 C28 52 30 44 32 36 Z M32 36 C44 38 52 52 42 54 C36 52 34 44 32 36 Z" fill="${p1}" stroke="${ol}" stroke-width="3" stroke-linejoin="round"/>`
            : it.visual.style === 'dragon'
            ? `<path d="M32 36 C22 16 8 14 6 28 C14 28 14 38 10 44 C18 40 24 46 32 42 Z M32 36 C42 16 56 14 58 28 C50 28 50 38 54 44 C46 40 40 46 32 42 Z" fill="${p1}" stroke="${ol}" stroke-width="3" stroke-linejoin="round"/>`
            : `<path d="M32 38 C20 14 6 16 6 28 C14 30 10 38 14 44 C20 44 24 46 32 42 Z M32 38 C44 14 58 16 58 28 C50 30 54 38 50 44 C44 44 40 46 32 42 Z" fill="${p1}" stroke="${ol}" stroke-width="3" stroke-linejoin="round"/><path d="M12 28 Q22 24 30 36 M52 28 Q42 24 34 36" stroke="${p2}" stroke-width="2.5" fill="none"/>`;
        return `<div class="shop-item-icon"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="wgRb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff85c0"/><stop offset="50%" stop-color="#ffe066"/><stop offset="100%" stop-color="#70e4ff"/></linearGradient></defs>${inner}</svg></div>`;
      }
      if (it.category === 'hat' && it.visual && it.visual.style && it.visual.style !== 'none') {
        let inner = '';
        if (it.visual.style === 'crown') {
          inner = `<path d="M12 46 L8 22 L22 32 L32 14 L42 32 L56 22 L52 46 Z" fill="#ffd53d" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="36" r="5" fill="#ff4268"/><circle cx="20" cy="38" r="3.5" fill="#5ce6ff"/><circle cx="44" cy="38" r="3.5" fill="#5ce6ff"/>`;
        } else if (it.visual.style === 'wizard') {
          inner = `<ellipse cx="32" cy="48" rx="24" ry="7" fill="#3949ab" stroke="#3b1907" stroke-width="3.2"/><path d="M16 47 Q24 22 42 10 Q48 18 46 47 Z" fill="#3949ab" stroke="#3b1907" stroke-width="3.2" stroke-linejoin="round"/><rect x="18" y="40" width="28" height="6" fill="#ffd84d"/><polygon points="32,22 35,28 41,29 36,33 38,39 32,35 26,39 28,33 23,29 29,28" fill="#ffe86b"/>`;
        } else if (it.visual.style === 'tiara') {
          inner = `<path d="M10 46 L16 26 L25 36 L32 12 L39 36 L48 26 L54 46 Z" fill="#5ce6ff" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/><polygon points="32,20 37,33 32,42 27,33" fill="#ffffff"/>`;
        } else if (it.visual.style === 'dragon') {
          inner = `<path d="M22 42 Q8 26 14 12 Q24 22 28 38 Z" fill="#ffe066" stroke="#3b1907" stroke-width="3.2"/><path d="M42 42 Q56 26 50 12 Q40 22 36 38 Z" fill="#ffe066" stroke="#3b1907" stroke-width="3.2"/><polygon points="32,16 42,38 32,48 22,38" fill="#ff5d38" stroke="#3b1907" stroke-width="3.2"/>`;
        }
        return `<div class="shop-item-icon"><svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg></div>`;
      }

      if (it.category === 'shield' && it.visual) {
        const col = it.visual.color || '#b57a45';
        const rim = (it.tier || 0) >= 5 ? '#ffd447' : '#ffe999';
        const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
          <path d="M32 8 Q52 11 51 28 Q49 47 32 57 Q15 47 13 28 Q12 11 32 8 Z" fill="${rim}" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M32 14 Q46 16 45 29 Q44 43 32 51 Q20 43 19 29 Q18 16 32 14 Z" fill="${col}"/>
          <polygon points="32,22 39,32 32,42 25,32" fill="#ffffff" opacity="0.9"/>
        </svg>`;
        return `<div class="shop-item-icon">${svg}</div>`;
      }
      if (it.category === 'boots' && it.visual) {
        const col = it.visual.color || '#8a6a4a';
        const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
          <path d="M22 14 L38 14 L38 36 L52 40 Q56 42 56 48 L56 52 L18 52 L18 38 L22 36 Z" fill="${col}" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/>
          <rect x="20" y="14" width="20" height="8" rx="3" fill="#ffe999" stroke="#3b1907" stroke-width="2.5"/>
          <path d="M18 30 L6 22 L12 32 L6 36 L18 36 Z" fill="#fff9d6" stroke="#3b1907" stroke-width="2.2" stroke-linejoin="round"/>
        </svg>`;
        return `<div class="shop-item-icon">${svg}</div>`;
      }
      if (it.category === 'armour' && it.visual) {
        const col = it.visual.color || '#3b82d6';
        const svg = `<svg viewBox="0 0 64 64" aria-hidden="true">
          <path d="M16 14 L26 10 L32 16 L38 10 L48 14 L56 26 L46 32 L44 54 L20 54 L18 32 L8 26 Z" fill="${col}" stroke="#3b1907" stroke-width="3.5" stroke-linejoin="round"/>
          <polygon points="32,22 40,28 38,40 32,45 26,40 24,28" fill="#ffe999" stroke="#3b1907" stroke-width="2.2"/>
          <circle cx="32" cy="33" r="4" fill="#ffffff" opacity="0.9"/>
        </svg>`;
        return `<div class="shop-item-icon">${svg}</div>`;
      }

      const swatchStyle =
        it.visual && (it.visual.color || it.visual.slashColor || it.visual.auraColor)
          ? `style="background:${it.visual.rainbow ? 'linear-gradient(135deg,#ff6b9d,#ffe052,#5ee7ff)' : it.visual.color || it.visual.slashColor || it.visual.auraColor}"`
          : '';
      return `<div class="shop-item-icon" ${swatchStyle}>${it.icon}</div>`;
    }

    function startShopPreviewLoop() {
      stopShopPreviewLoop();
      if (!els.shopPreviewCanvas) return;
      if (window.StarlightShop && window.StarlightShop.preloadAllPets) {
        window.StarlightShop.preloadAllPets();
      }
      shopPreviewLastTs = performance.now();
      const tick = (now) => {
        if (!els.shopModal || els.shopModal.classList.contains('hidden')) {
          shopPreviewRaf = 0;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - shopPreviewLastTs) / 1000));
        shopPreviewLastTs = now;
        if (shopTestSwingTimer > 0) shopTestSwingTimer = Math.max(0, shopTestSwingTimer - dt);
        if (shopEquipBurst.timer > 0) shopEquipBurst.timer = Math.max(0, shopEquipBurst.timer - dt);
        const pctx = els.shopPreviewCanvas.getContext('2d');
        if (pctx && window.StarlightEntities && window.StarlightEntities.drawShopPreview) {
          window.StarlightEntities.drawShopPreview(
            pctx,
            els.shopPreviewCanvas.width,
            els.shopPreviewCanvas.height,
            now / 1000,
            shopTestSwingTimer,
            shopEquipBurst
          );
        }
        shopPreviewRaf = requestAnimationFrame(tick);
      };
      shopPreviewRaf = requestAnimationFrame(tick);
    }

    function stopShopPreviewLoop() {
      if (shopPreviewRaf) {
        cancelAnimationFrame(shopPreviewRaf);
        shopPreviewRaf = 0;
      }
    }

    function openShopModal() {
      ctx.closeAllOverlays();
      const gs = ctx.getGameState ? ctx.getGameState() : null;
      const pendingShop = ctx.getPendingShopGuideStep ? ctx.getPendingShopGuideStep(gs) : null;
      if (pendingShop && pendingShop.step && SHOP_GROUPS[pendingShop.step.group]) {
        activeShopGroup = pendingShop.step.group;
        activeShopCategory = pendingShop.step.cat || 'all';
      }
      renderShopModal();
      if (els.shopModal) els.shopModal.classList.remove('hidden');
      startShopPreviewLoop();
      Audio.hintChime();
    }

    function closeShopModal() {
      const wasOpen = !!(els.shopModal && !els.shopModal.classList.contains('hidden'));
      ctx.holdEncountersAfterModal();
      stopShopPreviewLoop();
      if (els.shopModal) els.shopModal.classList.add('hidden');
      if (wasOpen && ctx.notifyGuideEvent) ctx.notifyGuideEvent('shop_closed');
      ctx.reopenVictoryIfNeeded('shop');
    }

    function renderShopModal() {
      const Shop = window.StarlightShop;
      if (!Shop || !els.shopGrid) return;
      const gs = ctx.getGameState();
      const st = Shop.getShopState(gs);
      const nextEquipment = Shop.getNextEquipment ? Shop.getNextEquipment(gs) : null;

      if (els.shopBalancePill) {
        const starBal = gs && gs.hero ? (gs.hero.starCards || 0) : ((window.StarlightStorage && window.StarlightStorage.getSave().hero.starCards) || 0);
        els.shopBalancePill.textContent = `🪙 ${st.coins} Gold · ⭐ ${starBal} Stars · 🪄 ${st.consumables.fiftyFifty || 0} Wands`;
      }

      if (els.shopLoadoutBar) {
        const eqPet = Shop.getItem('pet', st.equipped.pet) || Shop.getItem('pet', 'pet_dragon');
        const petBond = Shop.getPetFriendship ? Shop.getPetFriendship(st.equipped.pet) : null;
        const gear = Shop.getGearStats ? Shop.getGearStats() : null;
        let nextTip = Shop.getRecommendedGear && gs ? Shop.getRecommendedGear(gs.biomeId).label : '';
        if (nextEquipment && nextEquipment.item && nextEquipment.affordable) {
          nextTip = `🎉 Next gear: ${nextEquipment.item.name} (Tier ${nextEquipment.item.tier}) — you can buy it now! Higher tiers in the shop are also open to try.`;
        }
        const tierLabel = gear
          ? gear.upgradedSlots === 0
            ? 'Starter Gear (0/4 upgraded)'
            : `Gear Tier ${gear.avgTier} (${gear.upgradedSlots}/4 upgraded)`
          : 'Starter Gear';
        const bondLabel = petBond
          ? `${petBond.hasCrown ? '👑' : petBond.hasGoldenGlow ? '✨' : '❤️'} ${petBond.meter}/${petBond.maxMeter} ${petBond.title}`
          : '';
        els.shopLoadoutBar.innerHTML = `
          <span class="loadout-chip gear-power-chip">⭐ ${tierLabel}</span>
          ${gear ? `<span class="loadout-chip">⚔️ +${gear.swordPower} · 🛡️ ${gear.damageReductionPct > 0 ? `-${gear.damageReductionPct}%` : '0%'} · 👟 +${gear.speedPct}% · ❤️ +${gear.maxHpBonus}</span>` : ''}
          <span class="loadout-chip">🐾 ${eqPet ? eqPet.name : 'Sparky'}${bondLabel ? ` · ${bondLabel}` : ''} · 🪄 ${st.consumables.fiftyFifty || 0} Wands</span>
          ${nextTip ? `<span class="loadout-chip gear-tip-chip">${nextTip}</span>` : ''}
        `;
      }

      const grp = SHOP_GROUPS[activeShopGroup] || SHOP_GROUPS.gear;
      if (els.shopCategoryTabs) {
        els.shopCategoryTabs.querySelectorAll('.album-tab-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.shopGroup === activeShopGroup);
        });
      }

      const weaponTheme = Shop.getHeroWeaponTheme ? Shop.getHeroWeaponTheme() : { tabLabel: '⚔️ Swords' };
      if (els.shopSubFilterRow) {
        if (grp.cats.length > 1) {
          els.shopSubFilterRow.classList.remove('hidden');
          els.shopSubFilterRow.innerHTML = '';
          grp.cats.forEach((c) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `shop-sub-pill${activeShopCategory === c.id ? ' active' : ''}`;
            b.dataset.shopCat = c.id;
            b.textContent = c.id === 'sword' ? weaponTheme.tabLabel : c.label;
            b.addEventListener('click', () => {
              activeShopCategory = c.id;
              if (els.shopGrid) els.shopGrid.scrollTop = 0;
              renderShopModal();
            });
            els.shopSubFilterRow.appendChild(b);
          });
        } else {
          els.shopSubFilterRow.classList.add('hidden');
          els.shopSubFilterRow.innerHTML = '';
        }
      }

      if (activeShopGroup === 'starbooth') {
        renderStarBoothGrid(gs);
        return;
      }

      let items = [];
      if (activeShopCategory === 'all') {
        grp.cats.forEach((c) => {
          if (c.id !== 'all') items = items.concat(Shop.getCatalog(c.id));
        });
      } else {
        items = Shop.getCatalog(activeShopCategory);
      }
      if (Shop.getWeaponDisplay) {
        items = items.map((it) => (it.category === 'sword' ? Shop.getWeaponDisplay(it) : it));
      }
      els.shopGrid.innerHTML = '';
      const pendingShopGuide = ctx.getPendingShopGuideStep ? ctx.getPendingShopGuideStep(gs) : null;
      const guidedItem = pendingShopGuide && pendingShopGuide.targetItem ? pendingShopGuide.targetItem : null;
      let markedGuideBuy = false;

      items.forEach((it) => {
        const owned = Shop.isOwned(it.id, it.category);
        const equipped = Shop.isEquipped(it.category, it.id);
        const canAfford = st.coins >= it.price;
        const mapLocked = Shop.isItemMapUnlocked ? !Shop.isItemMapUnlocked(it) : false;

        const isNextEquipment = !!(nextEquipment && nextEquipment.item &&
          nextEquipment.item.id === it.id && nextEquipment.item.category === it.category);
        const card = document.createElement('div');
        card.className = `shop-item-card${equipped ? ' equipped' : owned ? ' owned' : ''}${isNextEquipment ? ' next-equipment' : ''}`;
        card.dataset.itemId = it.id;

        let btnLabel = `Buy 🪙 ${it.price}`;
        let btnCls = canAfford ? 'btn-green' : 'btn-blue';
        let disabled = false;
        let extraMetaHtml = '';

        if (it.category === 'pet' && Shop.getPetCombatPerk) {
          const perk = Shop.getPetCombatPerk(it.id);
          const bond = Shop.getPetFriendship ? Shop.getPetFriendship(it.id) : { meter: 0, maxMeter: 5, title: 'New Pal' };
          extraMetaHtml = `
            <div class="shop-pet-perk-pill${perk.isCrowned ? ' is-crowned' : perk.isGolden ? ' is-golden' : ''}">
              <div class="shop-pet-perk-main">${perk.summary}</div>
              <div class="shop-pet-perk-next">❤️ ${bond.meter}/${bond.maxMeter} · ${perk.nextUpgradeText}</div>
            </div>
          `;
        }

        if (it.category === 'treat') {
          const activePet = Shop.getItem('pet', st.equipped.pet) || Shop.getItem('pet', 'pet_dragon');
          const activePetName = (activePet && (activePet.shortName || activePet.name)) || 'Sparky';
          const bond = Shop.getPetFriendship ? Shop.getPetFriendship(st.equipped.pet) : { meter: 0, maxMeter: 5, title: 'New Pal', treats: 0 };
          const pct = Math.round((bond.meter / Math.max(1, bond.maxMeter)) * 100);
          extraMetaHtml = `
            <div class="shop-friendship-meter">
              <div class="shop-friendship-top"><span>❤️ ${activePetName}: ${bond.meter}/${bond.maxMeter}</span><span>${bond.title}</span></div>
              <div class="shop-friendship-track"><div class="shop-friendship-fill" style="width:${pct}%"></div></div>
            </div>
          `;
          btnLabel = `🍪 Feed ${activePetName} (🪙 ${it.price})`;
          disabled = !canAfford;
        } else if (it.category === 'consumable') {
          btnLabel = `Buy 1 (🪙 ${it.price})`;
          disabled = !canAfford;
        } else if (equipped) {
          btnLabel = '✓ Equipped';
          btnCls = 'btn-blue';
          disabled = true;
        } else if (owned && it.category === 'sticker') {
          btnLabel = '★ Collected';
          btnCls = 'btn-blue';
          disabled = true;
        } else if (owned) {
          btnLabel = 'Equip ▶';
          btnCls = 'btn-orange';
        } else if (mapLocked) {
          btnLabel = '🔒 Map locked';
          disabled = true;
        } else {
          disabled = !canAfford;
        }

        card.innerHTML = `
          ${buildShopItemVisualHtml(it)}
          <div class="shop-item-name">${it.name}</div>
          ${it.tier ? `<div class="shop-item-tier">⭐ Tier ${it.tier} Gear</div>` : ''}
          ${isNextEquipment ? `<div class="shop-next-gear-tag">${nextEquipment.affordable ? '🎉 NEXT GEAR — YOU CAN BUY IT!' : `🎯 NEXT GEAR — NEED ${nextEquipment.shortfall} MORE 🪙`}</div>` : ''}
          ${extraMetaHtml}
          <div class="shop-item-desc">${it.desc}</div>
          <button type="button" class="glossy-btn ${btnCls} btn-small shop-action-btn" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
        `;

        const actionBtn = card.querySelector('.shop-action-btn');
        const isGuidedTarget = !!(guidedItem && it.id === guidedItem.id && it.category === guidedItem.category && !disabled);
        if (isGuidedTarget || (!guidedItem && !markedGuideBuy && !owned && !disabled)) {
          actionBtn.setAttribute('data-guide-target', 'buy-first-gear');
          markedGuideBuy = true;
        }
        actionBtn.addEventListener('click', () => {
          if (owned && it.category !== 'consumable' && it.category !== 'treat' && it.category !== 'sticker') {
            const res = Shop.equipItem(it.category, it.id);
            if (res.ok) {
              Audio.hintChime();
              if (it.category === 'sword') shopTestSwingTimer = 0.78;
              const burstCol = (it.visual && (it.visual.bladeColor || it.visual.sparkle || it.visual.sparkleColor || it.visual.trailColor || it.visual.color || it.visual.primary || it.visual.slashColor)) || '#ffe866';
              shopEquipBurst = {
                timer: 0.55,
                target: it.category === 'sparky' || it.category === 'pet' ? 'pet' : 'hero',
                color: burstCol,
                cheer: it.category === 'pet' && it.visual && it.visual.cheer ? it.visual.cheer : '',
              };
              if (gs && window.StarlightEntities && window.StarlightEntities.spawnSparkles) {
                const target = it.category === 'sparky' || it.category === 'pet' ? gs.pet : gs.hero;
                window.StarlightEntities.spawnSparkles(gs, target.x, target.y, burstCol, 22, 0.12);
              }
              if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) window.StarlightEntities.applyEquipment(gs);
              if (window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
                window.StarlightCoop.refreshLocalProfile();
              }
              const boostNote =
                it.category === 'boots' && it.stats && it.stats.speedPct ? ` (+${it.stats.speedPct}% Walk Speed!)`
                : it.category === 'armour' && it.stats && it.stats.maxHpBonus ? ` (+${it.stats.maxHpBonus} Max HP!)`
                : it.category === 'shield' && it.stats && it.stats.guard ? ` (-${Shop.getGearStats().damageReductionPct}% Damage!)`
                : it.category === 'sword' && it.stats && it.stats.power ? ` (⚔️ Power ${it.stats.power}!)`
                : '';
              ctx.showToast(`✨ Equipped ${it.name}${boostNote}`);
              renderShopModal();
            }
          } else {
            const res = Shop.buyItem(it.id, it.category, gs);
            if (res.ok) {
              if (window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
                window.StarlightCoop.refreshLocalProfile();
              }
              if (ctx.notifyGuideEvent) ctx.notifyGuideEvent('gear_bought', { category: it.category, id: it.id });
              if (it.category === 'treat') {
                if (Audio.petChirp) Audio.petChirp();
                else Audio.chestOpen();
                shopEquipBurst = {
                  timer: 0.72,
                  target: 'pet',
                  color: res.justUnlockedCrown ? '#ffd73b' : '#ff85c0',
                  cheer: res.justUnlockedCrown ? '👑 BESTIE! ❤️' : res.justUnlockedGlow ? '✨ GOLDEN PAL!' : '🍪 Yummy! ❤️',
                };
                if (gs && window.StarlightEntities && window.StarlightEntities.petTheCompanion) {
                  window.StarlightEntities.petTheCompanion(gs);
                }
                const f = res.friendship;
                ctx.showToast(
                  res.justUnlockedCrown
                    ? `👑 ${res.petName} reached 5/5 Crowned Bestie! Tiny Crown & Special Cheer unlocked!`
                    : res.justUnlockedGlow
                    ? `✨ ${res.petName} reached 3/5 Golden Buddy! Golden Glow unlocked!`
                    : `🍪 Fed ${res.petName} a Starlight Treat! Friendship ${f.meter}/${f.maxMeter} ❤️`
                );
                renderShopModal();
                return;
              }
              Audio.chestOpen();
              if (it.category === 'sword') shopTestSwingTimer = 0.78;
              const burstCol = (it.visual && (it.visual.bladeColor || it.visual.sparkle || it.visual.sparkleColor || it.visual.trailColor || it.visual.color || it.visual.primary || it.visual.slashColor)) || '#ffe866';
              if (it.category !== 'consumable' && it.category !== 'sticker') {
                shopEquipBurst = {
                  timer: 0.55,
                  target: it.category === 'sparky' || it.category === 'pet' ? 'pet' : 'hero',
                  color: burstCol,
                  cheer: it.category === 'pet' && it.visual && it.visual.cheer ? it.visual.cheer : '',
                };
              }
              if (gs && window.StarlightEntities && window.StarlightEntities.spawnSparkles && it.category !== 'consumable') {
                const target = it.category === 'sparky' || it.category === 'pet' ? gs.pet : gs.hero;
                window.StarlightEntities.spawnSparkles(gs, target.x, target.y, burstCol, 26, 0.13);
              }
              if (gs && window.StarlightEntities && window.StarlightEntities.applyEquipment) window.StarlightEntities.applyEquipment(gs);
              if (window.StarlightCoop && window.StarlightCoop.refreshLocalProfile) {
                window.StarlightCoop.refreshLocalProfile();
              }
              const boostNote =
                it.category === 'boots' && it.stats && it.stats.speedPct ? ` (+${it.stats.speedPct}% Walk Speed!)`
                : it.category === 'armour' && it.stats && it.stats.maxHpBonus ? ` (+${it.stats.maxHpBonus} Max HP!)`
                : it.category === 'shield' && it.stats && it.stats.guard ? ` (-${Shop.getGearStats().damageReductionPct}% Damage!)`
                : it.category === 'sword' && it.stats && it.stats.power ? ` (⚔️ Power ${it.stats.power}!)`
                : '';
              if (it.category === 'sticker' && res.stickerMilestone) {
                ctx.triggerStickerConfetti(res.stickerMilestone);
                ctx.showToast(`🎊 ${res.stickerMilestone} Stickers Milestone! Pin up to 3 in your Hero Profile!`);
              } else {
                ctx.showToast(
                  it.category === 'consumable'
                    ? `🪄 Bought 1 ${it.name}! Tap 🪄 50/50 during any math question!`
                    : it.category === 'sticker'
                    ? `⭐ Collected ${it.name}! Pin it in your Hero Profile or stamp it in Emotes!`
                    : `🎉 Unlocked & Equipped ${it.name}${boostNote}`
                );
              }
              ctx.syncEmoteStickerButton();
              renderShopModal();
            } else {
              Audio.wrongBonk();
              ctx.showToast(`🪙 ${res.error}`);
            }
          }
        });

        els.shopGrid.appendChild(card);
      });

      if (els.shopStickersTray) {
        if (st.stickers.length > 0) {
          const allStickers = Shop.getCatalog('sticker');
          const icons = st.stickers
            .map((sid) => {
              const s = allStickers.find((x) => x.id === sid);
              return s ? `<span class="sticker-badge" title="${s.name}">${s.icon} ${s.name.replace(' Sticker', '')}</span>` : '';
            })
            .join('');
          els.shopStickersTray.innerHTML = `<span class="sticker-tray-label">My Stickers (${st.stickers.length}/${allStickers.length}):</span> ${icons}`;
          els.shopStickersTray.classList.remove('hidden');
        } else {
          els.shopStickersTray.classList.add('hidden');
        }
      }
    }

    function renderStarBoothGrid(gs) {
      const Shop = window.StarlightShop;
      const Col = window.StarlightCollection;
      const Store = window.StarlightStorage;
      if (!els.shopGrid || !Shop || !Store) return;
      const save = Store.getSave();
      const heroSave = save.hero || {};
      const starBal = gs && gs.hero ? (gs.hero.starCards || 0) : (heroSave.starCards || 0);
      const unlockedTrails = Array.isArray(heroSave.unlockedTrails) ? heroSave.unlockedTrails : [];
      const unlockedTitles = Array.isArray(heroSave.unlockedTitles) ? heroSave.unlockedTitles : [];
      els.shopGrid.innerHTML = '';

      // 1. Shiny Card Forge section (polish owned non-shiny Monster Cards for 3⭐)
      if (activeShopCategory === 'all' || activeShopCategory === 'forge') {
        const catalog = Col && Col.getCatalog ? Col.getCatalog() : [];
        const ownedCards = catalog.filter((m) => {
          const p = Col.getMonsterProgress(m.id);
          return p && p.cardOwned;
        });
        if (ownedCards.length === 0) {
          const emptyCard = document.createElement('div');
          emptyCard.className = 'shop-item-card starbooth-card';
          emptyCard.innerHTML = `
            <div class="shop-item-icon">✨</div>
            <div class="shop-item-name">Shiny Card Forge</div>
            <div class="shop-item-desc">Collect Monster Cards in battle, then polish them ✨ SHINY here for 3⭐!</div>
          `;
          els.shopGrid.appendChild(emptyCard);
        } else {
          ownedCards.forEach((m) => {
            const p = Col.getMonsterProgress(m.id);
            const card = document.createElement('div');
            card.className = `shop-item-card starbooth-card${p.shiny ? ' owned equipped' : ''}`;
            const spriteUrl = Assets && Assets.getSpritePreviewUrl
              ? Assets.getSpritePreviewUrl(m.sprite)
              : `./assets/${m.sprite}.webp`;
            const canPolish = !p.shiny && starBal >= 3;
            card.innerHTML = `
              <div class="shop-item-icon has-pet-img"><img src="${spriteUrl}" alt="${m.name}" loading="lazy" /></div>
              <div class="shop-item-name">${p.shiny ? '✨ ' : ''}${m.name} Card</div>
              <div class="shop-item-desc">${p.shiny ? 'Polished to rainbow ✨ SHINY!' : 'Upgrade this Monster Card into a rainbow ✨ SHINY!'}</div>
              <button type="button" class="glossy-btn ${p.shiny ? 'btn-blue' : canPolish ? 'btn-green' : 'btn-orange'} btn-small shop-action-btn" ${p.shiny ? 'disabled' : ''}>${p.shiny ? '✨ SHINY!' : '✨ Polish (3⭐)'}</button>
            `;
            const btn = card.querySelector('.shop-action-btn');
            if (btn && !p.shiny) {
              btn.addEventListener('click', () => {
                const res = Col.polishCardShiny(m.id, 3, gs);
                if (res.ok) {
                  Audio.critFanfare();
                  shopEquipBurst = { timer: 0.9, target: 'hero', color: '#ff8ef0', cheer: '✨ SHINY FORGED!' };
                  ctx.showToast(`✨ Polished ${m.name} Card to SHINY!`);
                  renderShopModal();
                } else {
                  Audio.wrongBonk();
                  ctx.showToast(`⭐ ${res.error || 'Need 3 Star Cards!'}`);
                }
              });
            }
            els.shopGrid.appendChild(card);
          });
        }
      }

      // 2. Footstep Trails, Hero Titles & Star Wand Pack
      const boothItems = Shop.getStarBoothItems ? Shop.getStarBoothItems() : [];
      boothItems
        .filter((it) => activeShopCategory === 'all' || it.kind === activeShopCategory)
        .forEach((it) => {
          const isTrail = it.kind === 'trail';
          const isTitle = it.kind === 'title';
          const owned = isTrail ? unlockedTrails.includes(it.id) : isTitle ? unlockedTitles.includes(it.id) : false;
          const equipped = isTrail ? heroSave.equippedTrail === it.id : isTitle ? heroSave.equippedTitle === it.id : false;
          const canAfford = starBal >= it.starCost;
          const card = document.createElement('div');
          card.className = `shop-item-card starbooth-card${equipped ? ' equipped' : owned ? ' owned' : ''}`;
          card.dataset.starItemId = it.id;
          const btnLabel = equipped ? 'Unequip' : owned ? 'Equip' : `Unlock ⭐ ${it.starCost}`;
          const btnCls = equipped ? 'btn-blue' : owned ? 'btn-orange' : canAfford ? 'btn-green' : 'btn-blue';
          card.innerHTML = `
            <div class="shop-item-icon">${it.icon}</div>
            <div class="shop-item-name">${it.name}</div>
            <div class="shop-item-desc">${it.desc}</div>
            <button type="button" class="glossy-btn ${btnCls} btn-small shop-action-btn">${btnLabel}</button>
          `;
          const btn = card.querySelector('.shop-action-btn');
          if (btn) {
            btn.addEventListener('click', () => {
              if (owned && (isTrail || isTitle)) {
                const eqRes = Shop.equipStarBoothItem(it.id, gs);
                if (eqRes.ok) {
                  Audio.hintChime();
                  shopEquipBurst = { timer: 0.75, target: 'hero', color: it.color || '#ffe45c', cheer: eqRes.equipped ? `${it.icon} EQUIPPED!` : 'Removed' };
                  ctx.showToast(eqRes.equipped ? `${it.icon} Equipped ${it.name}!` : `Removed ${it.name}.`);
                  renderShopModal();
                }
              } else {
                const buyRes = Shop.buyStarBoothItem(it.id, gs);
                if (buyRes.ok) {
                  Audio.critFanfare();
                  shopEquipBurst = { timer: 0.9, target: 'hero', color: it.color || '#ffe45c', cheer: `${it.icon} UNLOCKED!` };
                  ctx.showToast(`⭐ Unlocked ${it.icon} ${it.name}!`);
                  renderShopModal();
                } else {
                  Audio.wrongBonk();
                  ctx.showToast(`⭐ ${buyRes.error || 'Need more Star Cards!'}`);
                }
              }
            });
          }
          els.shopGrid.appendChild(card);
        });
      if (els.shopStickersTray) els.shopStickersTray.classList.add('hidden');
    }

    function bindEvents() {
      if (els.shopTestSwingBtn) {
        els.shopTestSwingBtn.addEventListener('click', () => {
          shopTestSwingTimer = 0.78;
          const activeHeroId = window.StarlightEntities && window.StarlightEntities.getActiveHeroClass
            ? window.StarlightEntities.getActiveHeroClass().id
            : 'knight';
          if (Audio.heroStrike) Audio.heroStrike(activeHeroId);
          else Audio.swordSwing();
        });
      }
      if (els.shopTestFinisherBtn) {
        els.shopTestFinisherBtn.addEventListener('click', () => {
          const activeHeroId = window.StarlightEntities && window.StarlightEntities.getActiveHeroClass
            ? window.StarlightEntities.getActiveHeroClass().id
            : 'knight';
          if (ctx.openFinisherPreviewModal) ctx.openFinisherPreviewModal(activeHeroId);
        });
      }
      if (els.albumBtn) els.albumBtn.addEventListener('click', openAlbumModal);
      if (els.closeAlbumBtn) els.closeAlbumBtn.addEventListener('click', closeAlbumModal);
      if (els.cardDropDoneBtn) {
        els.cardDropDoneBtn.addEventListener('click', () => closeCardDropModal(false));
      }
      if (els.cardDropAlbumBtn) {
        els.cardDropAlbumBtn.addEventListener('click', () => closeCardDropModal(true));
      }
      if (els.shopBtn) els.shopBtn.addEventListener('click', openShopModal);
      if (els.hudGearPill) els.hudGearPill.addEventListener('click', openShopModal);
      if (els.closeShopBtn) els.closeShopBtn.addEventListener('click', closeShopModal);
      if (els.shopCategoryTabs) {
        els.shopCategoryTabs.querySelectorAll('.album-tab-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const grpKey = btn.dataset.shopGroup || 'gear';
            activeShopGroup = grpKey;
            const grp = SHOP_GROUPS[grpKey] || SHOP_GROUPS.gear;
            activeShopCategory = grp.cats[0].id;
            if (els.shopGrid) els.shopGrid.scrollTop = 0;
            renderShopModal();
          });
        });
      }
    }

    return {
      clearActiveCardDrop,
      setShopGroup,
      openNextCardDrop,
      closeCardDropModal,
      openAlbumModal,
      closeAlbumModal,
      renderAlbumModal,
      renderProfilePinnedStickers,
      openShopModal,
      closeShopModal,
      renderShopModal,
      bindEvents,
    };
  };
})();
