/* ============================================================================
   js/certificate.js — Printable Achievement Certificate & Standalone SVG Export
   Displays child name, mastered tables, Sparky form, monster cards & stickers
   ============================================================================ */
window.StarlightCertificate = (function () {
  'use strict';

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
  }

  function getMath() {
    return typeof window !== 'undefined' && window.StarlightMath ? window.StarlightMath : null;
  }

  function getCollection() {
    return typeof window !== 'undefined' && window.StarlightCollection ? window.StarlightCollection : null;
  }

  function getShop() {
    return typeof window !== 'undefined' && window.StarlightShop ? window.StarlightShop : null;
  }

  function getChildName() {
    const store = getStorage();
    if (!store) return 'Star Knight';
    const hero = store.getSave().hero || {};
    return typeof hero.name === 'string' && hero.name.trim() ? hero.name.trim() : 'Star Knight';
  }

  function setChildName(name) {
    const clean = String(name || '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 28);
    const finalName = clean || 'Star Knight';
    const store = getStorage();
    if (store) {
      store.updateHero({ name: finalName });
    }
    return finalName;
  }

  function computeRankTitle(totalStars, discoveredMonsters) {
    if (totalStars >= 27) return 'Grand Starlight Math Legend';
    if (totalStars >= 18) return 'Dragon Castle Math Champion';
    if (totalStars >= 9) return 'Crystal & Forest Explorer';
    if (totalStars >= 3 || discoveredMonsters >= 4) return 'Arctic Pairs Adventurer';
    return 'Starlight Meadow Knight';
  }

  function getStickerSummary() {
    const shop = getShop();
    const store = getStorage();
    const allStickers = shop ? shop.getCatalog('sticker') : [];
    const ownedIds =
      store && store.getSave().collection && Array.isArray(store.getSave().collection.stickers)
        ? store.getSave().collection.stickers
        : [];
    const ownedSet = new Set(ownedIds);
    return {
      total: allStickers.length,
      collected: allStickers.filter((s) => ownedSet.has(s.id)).length,
      completeSet: allStickers.length > 0 && allStickers.every((s) => ownedSet.has(s.id)),
      items: allStickers.map((s) => Object.assign({}, s, { owned: ownedSet.has(s.id) })),
    };
  }

  function buildCertificateData(dateOverride) {
    const math = getMath();
    const col = getCollection();
    const childName = getChildName();
    const sessProg = math ? math.getSessionProgress() : { starsBySession: {} };
    const totalStars = math && math.getTotalSessionStars ? math.getTotalSessionStars() : 0;
    const pet = math && math.getPetEvolution ? math.getPetEvolution(totalStars) : { icon: '🐉', title: 'Baby Sparky' };
    const colSum = col ? col.getSummary() : { discovered: 0, total: 20, shinyCount: 0 };
    const stickers = getStickerSummary();

    const masteredTables = [];
    for (let m = 1; m <= 10; m++) {
      const stars = (sessProg.starsBySession && sessProg.starsBySession[m]) || 0;
      if (stars > 0) masteredTables.push({ multiplier: m, stars });
    }

    const dateStr =
      dateOverride ||
      new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    return {
      childName,
      rankTitle: computeRankTitle(totalStars, colSum.discovered),
      totalStars,
      maxStars: 30,
      masteredTables,
      petIcon: pet.icon,
      petTitle: pet.title,
      discoveredMonsters: colSum.discovered,
      totalMonsters: colSum.total,
      shinyMonsters: colSum.shinyCount,
      stickersCollected: stickers.collected,
      stickersTotal: stickers.total,
      stickerSetComplete: stickers.completeSet,
      dateStr,
    };
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildCertificateSvg(dataOverride) {
    const d = dataOverride || buildCertificateData();
    const tablesText =
      d.masteredTables.length > 0
        ? d.masteredTables.map((t) => `×${t.multiplier} (${'★'.repeat(t.stars)})`).join('  ·  ')
        : 'Adventure Started — First Tables Underway!';

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 790" width="1120" height="790">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fffdf4"/>
      <stop offset="100%" stop-color="#f7e6bf"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#d48a1c"/>
      <stop offset="50%" stop-color="#ffe066"/>
      <stop offset="100%" stop-color="#c97d14"/>
    </linearGradient>
  </defs>
  <rect width="1120" height="790" fill="url(#bg)"/>
  <rect x="26" y="26" width="1068" height="738" rx="28" fill="none" stroke="#7a4219" stroke-width="10"/>
  <rect x="44" y="44" width="1032" height="702" rx="20" fill="none" stroke="url(#gold)" stroke-width="5" stroke-dasharray="14 8"/>
  <text x="560" y="112" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="22" font-weight="900" fill="#8b4e1e" letter-spacing="4">STARLIGHT MEADOWS MATH ADVENTURE</text>
  <text x="560" y="176" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="50" font-weight="900" fill="#4f2208">Certificate of Achievement</text>
  <text x="560" y="226" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="22" font-weight="700" fill="#6f4a2e">Proudly presented to</text>
  <text x="560" y="302" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="60" font-weight="900" fill="#1e6fd9">${escapeXml(d.childName)}</text>
  <line x1="250" y1="322" x2="870" y2="322" stroke="#d49e46" stroke-width="4"/>
  <text x="560" y="366" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="28" font-weight="900" fill="#9e530e">Rank: ${escapeXml(d.rankTitle)}</text>
  <rect x="96" y="402" width="928" height="106" rx="18" fill="#fffaf0" stroke="#d49e46" stroke-width="3"/>
  <text x="235" y="448" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="30" font-weight="900" fill="#4f2208">★ ${d.totalStars}/${d.maxStars}</text>
  <text x="235" y="482" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="16" font-weight="700" fill="#6f4a2e">Table Stars</text>
  <text x="455" y="448" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="30" font-weight="900" fill="#4f2208">${d.discoveredMonsters}/${d.totalMonsters}</text>
  <text x="455" y="482" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="16" font-weight="700" fill="#6f4a2e">Monster Cards</text>
  <text x="675" y="448" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="30" font-weight="900" fill="#4f2208">${d.stickersCollected}/${d.stickersTotal}</text>
  <text x="675" y="482" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="16" font-weight="700" fill="#6f4a2e">Stickers</text>
  <text x="895" y="448" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="22" font-weight="900" fill="#1e7a38">${escapeXml(d.petTitle)}</text>
  <text x="895" y="482" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="16" font-weight="700" fill="#6f4a2e">Dragon Partner</text>
  <text x="560" y="558" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="19" font-weight="800" fill="#592c0d">Tables Mastered: ${escapeXml(tablesText)}</text>
  <text x="240" y="688" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="18" font-weight="800" fill="#592c0d">${escapeXml(d.dateStr)}</text>
  <line x1="120" y1="660" x2="360" y2="660" stroke="#7a4219" stroke-width="2.5"/>
  <text x="240" y="714" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="14" font-weight="700" fill="#7a5638">Date</text>
  <text x="880" y="688" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="18" font-weight="800" fill="#592c0d">Owl Sage &amp; Sparky</text>
  <line x1="760" y1="660" x2="1000" y2="660" stroke="#7a4219" stroke-width="2.5"/>
  <text x="880" y="714" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="14" font-weight="700" fill="#7a5638">Signed by Starlight Meadows</text>
</svg>`;
  }

  return {
    getChildName,
    setChildName,
    computeRankTitle,
    getStickerSummary,
    buildCertificateData,
    buildCertificateSvg,
  };
})();
