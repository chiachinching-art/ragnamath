/* ============================================================================
   js/world.js — Data-Driven Normalized Coordinate World Engine (0.0–1.0),
   Multi-Biome Collision Polygons, Zoomed Look-Ahead Camera, 6 Numbered Mission
   Clearings, Biome Ambient Weather, Bounce/Slide Pads & Debug Overlay
   ============================================================================ */
window.StarlightWorld = (function () {
  'use strict';

  const MAP_ASPECT = 16 / 9;

  // Built-in fallback for isolated unit tests that load js/world.js without js/biomes.js
  const FALLBACK_MEADOW = {
    id: 'windmill_meadow',
    name: 'Windmill Meadow',
    shortLabel: 'Meadow',
    icon: '🌻',
    palette: {
      fallbackBg: '#5ba34f',
      minimapBg: '#3a6b37',
      ambientType: 'meadow',
      signTop: '#b56c31',
      signBot: '#753d16',
    },
    assets: {
      mapKey: 'map_windmill_meadow',
      npcKey: 'npc_owl',
      npcName: '📖 Owl Sage',
      npcHint: '🦉 Walk closer to Owl Sage with the joystick to open the Spellbook!',
    },
    landmarks: {
      heroSpawn: { x: 0.46, y: 0.57 },
      owlSage: { x: 0.36, y: 0.36, interactRadius: 0.064 },
      bounceMushroom: {
        x: 0.12,
        y: 0.56,
        radius: 0.052,
        target: { x: 0.56, y: 0.21 },
        label: 'BOUNCE! ⤴',
        popup: 'BOING!! 🍄✨',
        landToast: '🏝️ Landed on River Island! Unlock the Bonus Math Chest!',
        hintToast: '🍄 Use the Giant Bounce Mushroom on the left to reach the Island Chest!',
        peakZ: 0.22,
        duration: 1.25,
      },
      riverIsland: { cx: 0.59, cy: 0.20, rx: 0.060, ry: 0.050 },
      islandReturnPad: {
        x: 0.63,
        y: 0.22,
        radius: 0.032,
        target: { x: 0.65, y: 0.40 },
        label: 'HOP BACK ⤵',
        popup: 'HOP BACK! ✨',
      },
      islandChest: { x: 0.59, y: 0.17, interactRadius: 0.052, respawnSeconds: 45 },
    },
    missionZones: [
      { id: 'A', name: 'Crossroads Clearing', x: 0.44, y: 0.72, radius: 0.056 },
      { id: 'B', name: 'Mushroom Hollow', x: 0.22, y: 0.50, radius: 0.056 },
      { id: 'C', name: 'Windmill Path', x: 0.35, y: 0.44, radius: 0.056 },
      { id: 'D', name: 'Flower Meadow', x: 0.23, y: 0.80, radius: 0.056 },
      { id: 'E', name: 'Stone Trail', x: 0.76, y: 0.77, radius: 0.056 },
      { id: 'F', name: 'Bridge Overlook', x: 0.84, y: 0.21, radius: 0.056 },
    ],
    solidPolygons: [
      {
        label: 'WINDMILL SOLID',
        points: [
          { x: 0.09, y: 0.00 },
          { x: 0.41, y: 0.00 },
          { x: 0.41, y: 0.31 },
          { x: 0.34, y: 0.31 },
          { x: 0.33, y: 0.27 },
          { x: 0.26, y: 0.27 },
          { x: 0.25, y: 0.35 },
          { x: 0.16, y: 0.37 },
          { x: 0.09, y: 0.32 },
        ],
      },
    ],
    waterPolygons: [
      {
        label: 'RIVER WATER',
        points: [
          { x: 0.30, y: 0.00 },
          { x: 0.52, y: 0.00 },
          { x: 0.65, y: 0.10 },
          { x: 0.71, y: 0.17 },
          { x: 0.74, y: 0.25 },
          { x: 0.78, y: 0.32 },
          { x: 0.85, y: 0.38 },
          { x: 0.95, y: 0.43 },
          { x: 1.00, y: 0.45 },
          { x: 1.00, y: 0.62 },
          { x: 0.84, y: 0.54 },
          { x: 0.69, y: 0.45 },
          { x: 0.60, y: 0.36 },
          { x: 0.49, y: 0.28 },
          { x: 0.47, y: 0.20 },
          { x: 0.39, y: 0.11 },
        ],
      },
    ],
    bridgePolygons: [
      {
        label: 'BRIDGE WALKABLE',
        points: [
          { x: 0.59, y: 0.38 },
          { x: 0.75, y: 0.24 },
          { x: 0.81, y: 0.34 },
          { x: 0.65, y: 0.46 },
        ],
      },
    ],
    crateSpots: [
      { x: 0.40, y: 0.51 },
      { x: 0.54, y: 0.54 },
      { x: 0.31, y: 0.67 },
      { x: 0.65, y: 0.62 },
    ],
  };

  function resolveBiomeDef(id) {
    if (typeof window !== 'undefined' && window.StarlightBiomes) {
      return window.StarlightBiomes.getBiome(id);
    }
    return FALLBACK_MEADOW;
  }

  let activeBiome = resolveBiomeDef('windmill_meadow');

  // Ambient particles & 2.5D storybook atmosphere pools (pre-allocated, zero per-frame GC)
  const petals = [];
  const sparkles = [];
  const fireflies = [];
  const groundAtmosphere = [];
  const parallaxMotes = [];
  let ambientTime = 0;

  // Warm storybook ground shadow tints per biome (never harsh black)
  const SHADOW_PALETTE = {
    meadow: { soft: '#3d3018', core: '#2e2210' },
    arctic: { soft: '#384c6b', core: '#283854' },
    mushroom: { soft: '#3a2742', core: '#2a1a33' },
    crystal: { soft: '#32294d', core: '#231c3a' },
    dragon: { soft: '#442618', core: '#30190e' },
  };

  // Camera state (balanced exploration zoom with HUD-safe framing + gentle cinematic zoom)
  const camera = {
    cx: activeBiome.landmarks.heroSpawn.x,
    cy: activeBiome.landmarks.heroSpawn.y,
    lookOffX: 0,
    lookOffY: 0,
    zoom: 1.58,
    shakeTime: 0,
    shakeMag: 0,
    viewX: 0,
    viewY: 0,
    mapW: 2022,
    mapH: 1138,
    canvasW: 1280,
    canvasH: 720,
    cinematic: {
      active: false,
      kind: null,
      holdTimer: 0,
      targetMult: 1.0,
      mult: 1.0,
      focusX: null,
      focusY: null,
      focusWeight: 0,
    },
    combat: {
      active: false,
      easeOut: false,
      targetMult: 1.0,
      mult: 1.0,
      focusX: null,
      focusY: null,
    },
  };

  function initAmbient() {
    petals.length = 0;
    sparkles.length = 0;
    fireflies.length = 0;
    groundAtmosphere.length = 0;
    parallaxMotes.length = 0;

    const aType = (activeBiome.palette && activeBiome.palette.ambientType) || 'meadow';
    const flakeCount = aType === 'arctic' ? 42 : 28;

    for (let i = 0; i < flakeCount; i++) {
      petals.push({
        x: Math.random(),
        y: Math.random(),
        vx: aType === 'arctic' ? 0.004 + Math.random() * 0.008 : 0.0075 + Math.random() * 0.01,
        vy: aType === 'arctic' ? 0.012 + Math.random() * 0.016 : 0.0065 + Math.random() * 0.009,
        phase: Math.random() * Math.PI * 2,
        size: aType === 'arctic' ? 2.2 + Math.random() * 3.4 : 3.0 + Math.random() * 3.0,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.6,
      });
    }

    for (let i = 0; i < 24; i++) {
      sparkles.push({
        t: Math.random(),
        offset: (Math.random() - 0.5) * 0.08,
        phase: Math.random() * Math.PI * 2,
        speed: 1.8 + Math.random() * 2.2,
      });
    }

    for (let i = 0; i < 20; i++) {
      fireflies.push({
        baseX: 0.06 + Math.random() * 0.88,
        baseY: 0.10 + Math.random() * 0.82,
        phase: Math.random() * Math.PI * 2,
        radius: 0.012 + Math.random() * 0.02,
        speed: 0.8 + Math.random() * 1.2,
      });
    }

    // Subtle drifting ground-level cloud shadows / dappled canopy light tuned per biome
    const atmSpecs =
      aType === 'arctic'
        ? [
            { kind: 'shadow', count: 4, color: '#385c8a', alpha: 0.058, vx: 0.0065, vy: 0.0032, rx: 0.13, ry: 0.065 },
            { kind: 'light', count: 2, color: '#d8f6ff', alpha: 0.052, vx: 0.005, vy: 0.0022, rx: 0.10, ry: 0.05 },
          ]
        : aType === 'mushroom'
        ? [
            { kind: 'shadow', count: 3, color: '#1b2c32', alpha: 0.062, vx: 0.0042, vy: 0.002, rx: 0.12, ry: 0.068 },
            { kind: 'light', count: 5, color: '#d4ffc4', alpha: 0.052, vx: 0.0032, vy: 0.0015, rx: 0.075, ry: 0.045 },
          ]
        : aType === 'crystal'
        ? [
            { kind: 'light', count: 3, color: '#a8c6ff', alpha: 0.046, vx: 0.0035, vy: 0.0018, rx: 0.095, ry: 0.052 },
            { kind: 'light', count: 2, color: '#d6aeff', alpha: 0.042, vx: -0.0028, vy: 0.002, rx: 0.085, ry: 0.046 },
          ]
        : aType === 'dragon'
        ? [
            { kind: 'shadow', count: 3, color: '#1f1216', alpha: 0.06, vx: 0.0058, vy: 0.0026, rx: 0.125, ry: 0.062 },
            { kind: 'light', count: 3, color: '#ffc47c', alpha: 0.048, vx: 0.0036, vy: -0.0022, rx: 0.082, ry: 0.048 },
          ]
        : [
            { kind: 'shadow', count: 4, color: '#26421d', alpha: 0.068, vx: 0.0068, vy: 0.0028, rx: 0.135, ry: 0.066 },
            { kind: 'light', count: 3, color: '#fff6c6', alpha: 0.062, vx: 0.0052, vy: 0.0022, rx: 0.092, ry: 0.05 },
          ];

    let atmIdx = 0;
    for (let s = 0; s < atmSpecs.length; s++) {
      const sp = atmSpecs[s];
      for (let k = 0; k < sp.count; k++) {
        groundAtmosphere.push({
          x: ((atmIdx * 0.27 + 0.11 + Math.random() * 0.12) % 1.2) - 0.1,
          y: ((atmIdx * 0.31 + 0.14 + Math.random() * 0.14) % 1.1) - 0.05,
          vx: sp.vx * (0.82 + Math.random() * 0.36),
          vy: sp.vy * (0.82 + Math.random() * 0.36),
          rx: sp.rx * (0.85 + Math.random() * 0.32),
          ry: sp.ry * (0.85 + Math.random() * 0.32),
          rot: -0.18 + (Math.random() - 0.5) * 0.22,
          phase: Math.random() * Math.PI * 2,
          speed: 0.55 + Math.random() * 0.45,
          color: sp.color,
          baseAlpha: sp.alpha,
          kind: sp.kind,
        });
        atmIdx += 1;
      }
    }

    // Very sparse foreground parallax layer (9 gentle motes drifting faster than camera movement)
    const moteCount = 9;
    for (let i = 0; i < moteCount; i++) {
      const rise = aType === 'dragon';
      parallaxMotes.push({
        x: (i + 0.25 + Math.random() * 0.5) / moteCount,
        y: ((i * 0.37 + 0.12 + Math.random() * 0.2) % 1),
        vx: aType === 'arctic' ? 0.008 + Math.random() * 0.009 : 0.011 + Math.random() * 0.012,
        vy: rise ? -(0.010 + Math.random() * 0.011) : 0.009 + Math.random() * 0.012,
        depth: 1.22 + (i % 4) * 0.05,
        size: aType === 'arctic' ? 4.4 + Math.random() * 2.2 : 4.8 + Math.random() * 2.6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.36 + (i % 3) * 0.06,
      });
    }
  }

  initAmbient();

  function setBiome(biomeId) {
    activeBiome = resolveBiomeDef(biomeId);
    clearCinematicZoom(true);
    initAmbient();
    return activeBiome;
  }

  function getBiome() {
    return activeBiome;
  }

  function pointInPolygon(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect =
        yi > py !== yj > py &&
        px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function pointInIsland(px, py) {
    const isl = activeBiome.landmarks.riverIsland;
    if (!isl) return false;
    const dx = (px - isl.cx) / isl.rx;
    const dy = (py - isl.cy) / isl.ry;
    return dx * dx + dy * dy <= 1.0;
  }

  function pointInBridge(px, py) {
    const bridges = activeBiome.bridgePolygons || [];
    for (let i = 0; i < bridges.length; i++) {
      if (pointInPolygon(px, py, bridges[i].points)) return true;
    }
    return false;
  }

  function pointInWater(px, py) {
    const waters = activeBiome.waterPolygons || [];
    for (let i = 0; i < waters.length; i++) {
      if (pointInPolygon(px, py, waters[i].points)) return true;
    }
    return false;
  }

  function isPointWalkable(px, py) {
    if (px < 0.03 || px > 0.97 || py < 0.04 || py > 0.96) return false;
    const solids = activeBiome.solidPolygons || [];
    for (let i = 0; i < solids.length; i++) {
      if (pointInPolygon(px, py, solids[i].points)) return false;
    }
    if (pointInWater(px, py)) {
      return pointInBridge(px, py) || pointInIsland(px, py);
    }
    return true;
  }

  function isWalkable(px, py, radius = 0) {
    if (!isPointWalkable(px, py)) return false;
    if (!radius || radius <= 0) return true;
    const rx = radius;
    const ry = radius * 1.15;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      if (!isPointWalkable(px + Math.cos(a) * rx, py + Math.sin(a) * ry)) return false;
    }
    return true;
  }

  function resolveMovement(curX, curY, nextX, nextY, radius = 0) {
    // Use footprint radius when starting from a clear spot; if already touching a bank edge,
    // allow point-walkable escape so the hero can never get wedged on riverbanks or fences.
    const effRadius = radius > 0 && isWalkable(curX, curY, radius) ? radius : 0;
    const check = (x, y) => isWalkable(x, y, effRadius);

    if (check(nextX, nextY)) {
      return { x: nextX, y: nextY, blocked: false };
    }

    const dx = nextX - curX;
    const dy = nextY - curY;
    const step = Math.hypot(dx, dy);
    if (step > 1e-7) {
      const baseAng = Math.atan2(dy, dx);
      const slideAngles = [0.20, 0.42, 0.66, 0.92, 1.16, 1.38];
      for (let i = 0; i < slideAngles.length; i++) {
        const off = slideAngles[i];
        const slideStep = step * Math.cos(off);
        const ax = curX + Math.cos(baseAng + off) * slideStep;
        const ay = curY + Math.sin(baseAng + off) * slideStep;
        const bx = curX + Math.cos(baseAng - off) * slideStep;
        const by = curY + Math.sin(baseAng - off) * slideStep;
        const okA = check(ax, ay);
        const okB = check(bx, by);
        if (okA && !okB) return { x: ax, y: ay, blocked: true };
        if (okB && !okA) return { x: bx, y: by, blocked: true };
        if (okA && okB) {
          const dA = Math.hypot(ax - nextX, ay - nextY);
          const dB = Math.hypot(bx - nextX, by - nextY);
          return dA <= dB ? { x: ax, y: ay, blocked: true } : { x: bx, y: by, blocked: true };
        }
      }
    }

    const canX = Math.abs(dx) > 1e-7 && check(nextX, curY);
    const canY = Math.abs(dy) > 1e-7 && check(curX, nextY);
    if (canX && !canY) return { x: nextX, y: curY, blocked: true };
    if (canY && !canX) return { x: curX, y: nextY, blocked: true };
    if (canX && canY) {
      return Math.abs(dx) >= Math.abs(dy)
        ? { x: nextX, y: curY, blocked: true }
        : { x: curX, y: nextY, blocked: true };
    }

    // Gentle unstuck rescue if an entity was somehow pushed inside blocked terrain
    if (!isPointWalkable(curX, curY)) {
      const rescue = findNearestWalkable(curX, curY);
      if (rescue) return { x: rescue.x, y: rescue.y, blocked: true };
    }
    return { x: curX, y: curY, blocked: true };
  }

  function triggerShake(magnitude, duration) {
    camera.shakeMag = Math.max(camera.shakeMag, magnitude);
    camera.shakeTime = Math.max(camera.shakeTime, duration);
  }

  function triggerCinematicZoom(opts) {
    const o = opts || {};
    const c = camera.cinematic;
    const compact = camera.canvasH < 460 || camera.canvasW < 920;
    const desktopBoost = clampVal(
      Number.isFinite(Number(o.zoomBoostDesktop)) ? Number(o.zoomBoostDesktop) : 0.10,
      0.08,
      0.12
    );
    const mobileBoost = clampVal(
      Number.isFinite(Number(o.zoomBoostMobile)) ? Number(o.zoomBoostMobile) : 0.065,
      0.05,
      0.08
    );
    const boost = compact ? mobileBoost : desktopBoost;
    c.active = true;
    c.kind = o.kind || 'finisher';
    c.holdTimer = Math.max(0.2, Math.min(2.2, Number(o.holdSec) || 0.72));
    c.targetMult = 1 + boost;
    c.focusX = Number.isFinite(Number(o.focusX)) ? clampVal(Number(o.focusX), 0.05, 0.95) : null;
    c.focusY = Number.isFinite(Number(o.focusY)) ? clampVal(Number(o.focusY), 0.06, 0.94) : null;
    c.focusWeight = Number.isFinite(Number(o.focusWeight)) ? clampVal(Number(o.focusWeight), 0, 0.35) : 0.26;
    return getCinematicZoomState();
  }

  function clearCinematicZoom(immediate) {
    const c = camera.cinematic;
    c.active = false;
    c.holdTimer = 0;
    c.targetMult = 1.0;
    c.focusWeight = 0;
    if (immediate) {
      c.mult = 1.0;
      c.kind = null;
      c.focusX = null;
      c.focusY = null;
    }
  }

  function getCinematicZoomState() {
    const c = camera.cinematic;
    return {
      active: !!c.active,
      kind: c.kind,
      holdTimer: c.holdTimer,
      targetMult: c.targetMult,
      mult: c.mult,
    };
  }

  function setCombatCamera(opts) {
    const o = opts || {};
    const cb = camera.combat;
    const compact = camera.canvasH < 460 || camera.canvasW < 920;
    const easeOut = !!o.easeOut;
    cb.active = true;
    cb.easeOut = easeOut;
    cb.targetMult = easeOut
      ? (compact ? 1.02 : 1.04)
      : (compact ? 1.28 : 1.38);
    const hx = Number(o.heroX);
    const hy = Number(o.heroY);
    const tx = Number(o.targetX);
    const ty = Number(o.targetY);
    if (Number.isFinite(hx) && Number.isFinite(hy) && Number.isFinite(tx) && Number.isFinite(ty)) {
      cb.focusX = clampVal((hx + tx) * 0.5, 0.05, 0.95);
      cb.focusY = clampVal((hy + ty) * 0.5, 0.06, 0.94);
    }
    return getCombatCameraState();
  }

  function clearCombatCamera(immediate) {
    const cb = camera.combat;
    cb.active = false;
    cb.easeOut = false;
    cb.targetMult = 1.0;
    if (immediate) {
      cb.mult = 1.0;
      cb.focusX = null;
      cb.focusY = null;
    }
  }

  function getCombatCameraState() {
    const cb = camera.combat;
    return {
      active: !!cb.active,
      easeOut: !!cb.easeOut,
      targetMult: cb.targetMult,
      mult: cb.mult,
      focusX: cb.focusX,
      focusY: cb.focusY,
    };
  }

  function snapCamera(targetX, targetY) {
    camera.cx = targetX;
    camera.cy = targetY;
    camera.lookOffX = 0;
    camera.lookOffY = 0;
    clearCinematicZoom(true);
    clearCombatCamera(true);
  }

  function updateCamera(canvasW, canvasH, targetX, targetY, rawDt, lookX = 0, lookY = 0) {
    camera.canvasW = canvasW;
    camera.canvasH = canvasH;

    const c = camera.cinematic;
    if (c.active) {
      c.holdTimer -= rawDt;
      if (c.holdTimer <= 0) {
        c.active = false;
        c.holdTimer = 0;
        c.targetMult = 1.0;
        c.focusWeight = 0;
      }
    }
    const cinRate = c.targetMult > c.mult ? 4.8 : 4.2;
    c.mult += (c.targetMult - c.mult) * Math.min(1, rawDt * cinRate);
    if (!c.active && Math.abs(c.mult - 1.0) < 0.001) {
      c.mult = 1.0;
      c.kind = null;
      c.focusX = null;
      c.focusY = null;
    }

    const cb = camera.combat;
    if (cb.active) {
      const compact = canvasH < 460 || canvasW < 920;
      cb.targetMult = cb.easeOut
        ? (compact ? 1.02 : 1.04)
        : (compact ? 1.28 : 1.38);
    }
    const cbRate = cb.targetMult > cb.mult ? 5.2 : 4.6;
    cb.mult += (cb.targetMult - cb.mult) * Math.min(1, rawDt * cbRate);
    if (!cb.active && Math.abs(cb.mult - 1.0) < 0.001) {
      cb.mult = 1.0;
      cb.focusX = null;
      cb.focusY = null;
    }

    const screenAspect = canvasW / Math.max(1, canvasH);
    let baseDesiredZoom;
    if (canvasH < 460) {
      baseDesiredZoom = screenAspect > 2.1 ? 1.30 : 1.38;
    } else if (canvasW < 920 || canvasH < 560) {
      baseDesiredZoom = 1.42;
    } else {
      baseDesiredZoom = 1.58;
    }
    const effectiveMult = Math.max(c.mult, cb.mult);
    const desiredZoom = baseDesiredZoom * effectiveMult;
    camera.zoom += (desiredZoom - camera.zoom) * Math.min(1, rawDt * 7);

    let baseW, baseH;
    if (screenAspect >= MAP_ASPECT) {
      baseW = canvasW;
      baseH = canvasW / MAP_ASPECT;
    } else {
      baseH = canvasH;
      baseW = canvasH * MAP_ASPECT;
    }

    camera.mapW = baseW * camera.zoom;
    camera.mapH = baseH * camera.zoom;

    const halfVisX = (canvasW * 0.5) / camera.mapW;
    const halfVisY = (canvasH * 0.5) / camera.mapH;

    const lookLerp = Math.min(1, rawDt * 3.0);
    camera.lookOffX += (lookX * 0.02 - camera.lookOffX) * lookLerp;
    camera.lookOffY += (lookY * 0.015 - camera.lookOffY) * lookLerp;

    const zoomProgress = Math.max(0, Math.min(1, (c.mult - 1.0) / 0.055));
    const focusBlend = c.focusX != null && c.focusY != null ? c.focusWeight * zoomProgress : 0;
    const cbProgress = Math.max(0, Math.min(1, (cb.mult - 1.0) / 0.14));
    const cbBlend = cb.focusX != null && cb.focusY != null ? (cb.easeOut ? 0.30 : 1.0) * cbProgress : 0;
    let effTargetX = targetX;
    let effTargetY = targetY;
    if (cbBlend > 0.001) {
      effTargetX = targetX + (cb.focusX - targetX) * cbBlend;
      effTargetY = targetY + (cb.focusY - targetY) * cbBlend;
    } else if (focusBlend > 0.001) {
      effTargetX = targetX + (c.focusX - targetX) * focusBlend;
      effTargetY = targetY + (c.focusY - targetY) * focusBlend;
    }

    // Clamp target center directly so reversing away from map edges never has dead-zone lag
    const rawGoalX = effTargetX + camera.lookOffX;
    const rawGoalY = effTargetY + camera.lookOffY - 0.012;
    const goalX = halfVisX >= 0.5 ? 0.5 : Math.max(halfVisX, Math.min(1 - halfVisX, rawGoalX));
    const goalY = halfVisY >= 0.5 ? 0.5 : Math.max(halfVisY, Math.min(1 - halfVisY, rawGoalY));

    const followLerp = Math.min(1, rawDt * 6.5);
    camera.cx += (goalX - camera.cx) * followLerp;
    camera.cy += (goalY - camera.cy) * followLerp;

    const clampedCx =
      halfVisX >= 0.5 ? 0.5 : Math.max(halfVisX, Math.min(1 - halfVisX, camera.cx));
    const clampedCy =
      halfVisY >= 0.5 ? 0.5 : Math.max(halfVisY, Math.min(1 - halfVisY, camera.cy));
    camera.cx = clampedCx;
    camera.cy = clampedCy;

    let shakeX = 0;
    let shakeY = 0;
    if (camera.shakeTime > 0) {
      camera.shakeTime = Math.max(0, camera.shakeTime - rawDt);
      const decay = camera.shakeTime > 0 ? camera.shakeMag : 0;
      shakeX = (Math.random() - 0.5) * 2 * decay;
      shakeY = (Math.random() - 0.5) * 2 * decay;
      if (camera.shakeTime <= 0) camera.shakeMag = 0;
    }

    camera.viewX = Math.min(0, Math.max(canvasW - camera.mapW, canvasW * 0.5 - clampedCx * camera.mapW)) + shakeX;
    camera.viewY = Math.min(0, Math.max(canvasH - camera.mapH, canvasH * 0.5 - clampedCy * camera.mapH)) + shakeY;
  }

  function worldToScreen(nx, ny) {
    return {
      x: camera.viewX + nx * camera.mapW,
      y: camera.viewY + ny * camera.mapH,
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - camera.viewX) / Math.max(1, camera.mapW),
      y: (sy - camera.viewY) / Math.max(1, camera.mapH),
    };
  }

  function getScale() {
    return Number.isFinite(camera.mapW) && camera.mapW > 0 ? camera.mapW / 2048 : 0.5;
  }

  function getCharacterScaleMultiplier(isBoss = false) {
    const canvasW = camera.canvasW || 1280;
    const canvasH = camera.canvasH || 720;
    if (canvasH < 460) {
      return isBoss ? 1.26 : 1.46;
    }
    if (canvasW < 920 || canvasH < 560) {
      return isBoss ? 1.22 : 1.34;
    }
    return isBoss ? 1.20 : 1.28;
  }

  // Gentle 2.5D Y-depth perspective scale (~0.92x near top to 1.06x near bottom)
  function getDepthScale(ny) {
    if (!Number.isFinite(ny)) return 1.0;
    const t = clampVal((ny - 0.08) / 0.84, 0, 1);
    return 0.92 + t * 0.14;
  }

  // Warm-tinted directional storybook oval shadow (top-left sun angle, dynamic airborne response)
  function drawEntityShadow(ctx, x, y, rx, ry, scale, zHeight, extraAlpha) {
    const aType = (activeBiome.palette && activeBiome.palette.ambientType) || 'meadow';
    const pal = SHADOW_PALETTE[aType] || SHADOW_PALETTE.meadow;
    const sc = Number.isFinite(scale) && scale > 0 ? scale : getScale();
    const z = Math.max(0, Number(zHeight) || 0);
    const hNorm = Math.min(1, z / 0.22);
    const shrink = Math.max(0.36, 1 - hNorm * 0.56);
    const heightFade = Math.max(0.28, 1 - hNorm * 0.62);
    const alphaMul = (extraAlpha != null ? extraAlpha : 1) * heightFade;
    const offX = (3.2 + hNorm * 22) * sc;
    const offY = (2.4 + hNorm * 9) * sc;
    const tilt = 0.09;
    const softRx = Math.max(2, rx * shrink * (1.14 + hNorm * 0.14));
    const softRy = Math.max(1.2, ry * shrink * (1.14 + hNorm * 0.12));
    const coreRx = Math.max(1.5, rx * shrink * 0.78);
    const coreRy = Math.max(1.0, ry * shrink * 0.76);

    ctx.save();
    ctx.globalAlpha = 0.16 * alphaMul;
    ctx.fillStyle = pal.soft;
    ctx.beginPath();
    ctx.ellipse(x + offX, y + offY, softRx, softRy, tilt, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.22 * alphaMul * (1 - hNorm * 0.35);
    ctx.fillStyle = pal.core;
    ctx.beginPath();
    ctx.ellipse(x + offX * 0.85, y + offY * 0.85, coreRx, coreRy, tilt, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function updateAmbient(simDt) {
    ambientTime += simDt;
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.x += p.vx * simDt + Math.sin(ambientTime * 1.4 + p.phase) * 0.007 * simDt;
      p.y += p.vy * simDt;
      p.rot += p.vrot * simDt;
      if (p.x > 1.03) p.x = -0.03;
      if (p.y > 1.03) {
        p.y = -0.03;
        p.x = Math.random();
      }
    }

    for (let i = 0; i < groundAtmosphere.length; i++) {
      const g = groundAtmosphere[i];
      g.x += g.vx * simDt;
      g.y += g.vy * simDt;
      if (g.x > 1.18) g.x = -0.18;
      else if (g.x < -0.18) g.x = 1.18;
      if (g.y > 1.14) g.y = -0.14;
      else if (g.y < -0.14) g.y = 1.14;
    }

    for (let i = 0; i < parallaxMotes.length; i++) {
      const m = parallaxMotes[i];
      m.x += m.vx * simDt + Math.sin(ambientTime * 1.1 + m.phase) * 0.006 * simDt;
      m.y += m.vy * simDt;
      m.rot += m.vrot * simDt;
      if (m.x > 1) m.x -= 1;
      else if (m.x < 0) m.x += 1;
      if (m.y > 1) m.y -= 1;
      else if (m.y < 0) m.y += 1;
    }
  }

  function drawGroundAtmosphere(ctx) {
    if (groundAtmosphere.length === 0) return;
    ctx.save();
    for (let i = 0; i < groundAtmosphere.length; i++) {
      const g = groundAtmosphere[i];
      const sway = Math.sin(ambientTime * g.speed + g.phase);
      const sx = camera.viewX + (g.x + sway * 0.008) * camera.mapW;
      const sy = camera.viewY + (g.y + sway * 0.004) * camera.mapH;
      const rx = g.rx * camera.mapW;
      const ry = g.ry * camera.mapH;
      if (sx + rx < -40 || sx - rx > camera.canvasW + 40 || sy + ry < -40 || sy - ry > camera.canvasH + 40) {
        continue;
      }
      const breathe = 0.84 + 0.16 * sway;
      ctx.fillStyle = g.color;
      ctx.globalAlpha = g.baseAlpha * breathe * 0.65;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx * 1.24, ry * 1.24, g.rot, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = g.baseAlpha * breathe;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx * 0.78, ry * 0.78, g.rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground(ctx, opts) {
    const mapKey = (activeBiome.assets && activeBiome.assets.mapKey) || 'map_windmill_meadow';
    const mapImg = window.StarlightAssets && window.StarlightAssets.get(mapKey);
    if (mapImg) {
      ctx.drawImage(mapImg, camera.viewX, camera.viewY, camera.mapW, camera.mapH);
    } else {
      ctx.fillStyle = (activeBiome.palette && activeBiome.palette.fallbackBg) || '#5ba34f';
      ctx.fillRect(0, 0, camera.canvasW, camera.canvasH);
    }

    const scale = getScale();
    const isArctic = activeBiome.palette && activeBiome.palette.ambientType === 'arctic';
    ctx.save();
    for (let i = 0; i < sparkles.length; i++) {
      const s = sparkles[i];
      const rx = isArctic ? 0.62 + s.t * 0.28 + s.offset : 0.40 + s.t * 0.58 + s.offset;
      const ry = isArctic ? 0.10 + s.t * 0.80 - s.offset * 0.4 : 0.02 + s.t * 0.50 - s.offset * 0.5;
      if (!pointInWater(rx, ry) || pointInIsland(rx, ry) || pointInBridge(rx, ry)) continue;
      const alpha = Math.max(0, Math.sin(ambientTime * s.speed + s.phase));
      if (alpha < 0.2) continue;
      const p = worldToScreen(rx, ry);
      ctx.fillStyle = isArctic
        ? `rgba(195, 248, 255, ${(alpha * 0.85).toFixed(2)})`
        : `rgba(255, 255, 255, ${(alpha * 0.78).toFixed(2)})`;
      const r = (2 + alpha * 3) * scale;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r * 1.5);
      ctx.lineTo(p.x + r * 0.55, p.y);
      ctx.lineTo(p.x, p.y + r * 1.5);
      ctx.lineTo(p.x - r * 0.55, p.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawGroundAtmosphere(ctx);
    drawInteractivePads(ctx, scale, opts);
  }

  function drawSessionTint(ctx, tintColor) {
    if (!tintColor) return;
    ctx.save();
    ctx.fillStyle = tintColor;
    ctx.fillRect(0, 0, camera.canvasW, camera.canvasH);
    ctx.restore();
  }

  let lastPadLabelRects = [];

  function drawPadPillLabel(ctx, text, x, y, fontPx, fill, stroke, bg) {
    // Skip drawing labels for pads that have scrolled off-screen.
    if (x < -24 || x > camera.canvasW + 24 || y < 12 || y > camera.canvasH + 12) return;
    ctx.save();
    ctx.font = `900 ${fontPx}px "Fredoka", "Trebuchet MS", sans-serif`;
    const padX = 8;
    const tw = ctx.measureText(text).width;
    const boxW = tw + padX * 2;
    const boxH = fontPx + 8;
    const compact = camera.canvasH < 500 || camera.canvasW < 860;
    const topClear = compact ? 104 : 146;
    const rightHudW = compact ? 182 : 244;
    const rightHudH = compact ? 132 : 178;
    const joyW = compact ? 142 : 168;
    const joyH = compact ? 134 : 162;
    let minX = 16 + boxW * 0.5;
    let maxX = Math.max(minX, camera.canvasW - 16 - boxW * 0.5);
    const minY = topClear + boxH * 0.5;
    const maxY = Math.max(minY, camera.canvasH - (compact ? 46 : 58) - boxH * 0.5);
    let cy = clampVal(y, minY, maxY);
    // Keep top-right pad labels clear of the minimap card.
    if (cy - boxH * 0.5 < rightHudH && x + boxW * 0.5 > camera.canvasW - rightHudW) {
      maxX = Math.max(minX, camera.canvasW - rightHudW - 10 - boxW * 0.5);
    }
    let cx = clampVal(x, minX, maxX);
    // Keep top-left pad labels (e.g., BOUNCE!) clear of Hero/Album/Daily CLAIM! HUD.
    let leftHudW = compact ? 236 : 338;
    let leftHudH = compact ? 106 : 196;
    if (typeof document !== 'undefined') {
      const tlEl = document.querySelector('.hud-top-left');
      if (tlEl && typeof tlEl.getBoundingClientRect === 'function') {
        const tlr = tlEl.getBoundingClientRect();
        if (tlr && tlr.width > 0 && tlr.height > 0) {
          leftHudW = Math.max(leftHudW, Math.ceil(tlr.right + 10));
          leftHudH = Math.max(leftHudH, Math.ceil(tlr.bottom + 8));
        }
      }
    }
    if (cy - boxH * 0.5 < leftHudH && cx - boxW * 0.5 < leftHudW) {
      const belowLeftHudY = leftHudH + 8 + boxH * 0.5;
      if (belowLeftHudY <= maxY) cy = belowLeftHudY;
      else cx = clampVal(leftHudW + 10 + boxW * 0.5, minX, maxX);
    }
    // Keep bottom-left pad labels (e.g., BOUNCE! / ICE SLIDE!) clear of the joystick zone.
    if (cy + boxH * 0.5 > camera.canvasH - joyH && cx - boxW * 0.5 < joyW) {
      const aboveJoyY = camera.canvasH - joyH - 8 - boxH * 0.5;
      if (aboveJoyY >= minY) cy = aboveJoyY;
      else cx = clampVal(joyW + 10 + boxW * 0.5, minX, maxX);
    }
    // Final viewport clamp so BOUNCE! / ICE SLIDE! is never clipped on any edge.
    cx = clampVal(cx, minX, maxX);
    cy = clampVal(cy, minY, maxY);
    lastPadLabelRects.push({
      l: cx - boxW * 0.5,
      r: cx + boxW * 0.5,
      t: cy - boxH * 0.5,
      b: cy + boxH * 0.5,
    });

    ctx.fillStyle = bg;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - boxW * 0.5, cy - boxH * 0.5, boxW, boxH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = stroke;
    ctx.fillStyle = fill;
    ctx.strokeText(text, cx, cy + 0.5);
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  function drawBiomeBouncePadObject(ctx, x, y, scale, biomeId, pulse) {
    if (!biomeId || biomeId === 'windmill_meadow') return; // Meadow has its giant mushroom painted on the map art
    ctx.save();
    ctx.translate(x, y);
    const bounceSqX = 1 + pulse * 0.04;
    const bounceSqY = 1 - pulse * 0.03;
    ctx.scale(bounceSqX, bounceSqY);

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(22, 34, 24, 0.30)';
    ctx.beginPath();
    ctx.ellipse(0, 12 * scale, 34 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (biomeId === 'arctic_pairs') {
      // Crystal Ice Slide Ramp with snowy lip & glowing upward chevrons
      const g = ctx.createLinearGradient(-28 * scale, -18 * scale, 28 * scale, 16 * scale);
      g.addColorStop(0, '#eefcff');
      g.addColorStop(0.45, '#8ee8ff');
      g.addColorStop(1, '#3da8e6');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(2.2, 3.0 * scale);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-30 * scale, 10 * scale);
      ctx.quadraticCurveTo(-4 * scale, 6 * scale, 24 * scale, -16 * scale);
      ctx.lineTo(30 * scale, -6 * scale);
      ctx.quadraticCurveTo(4 * scale, 16 * scale, -26 * scale, 18 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Snowy highlight crest
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, 2.2 * scale);
      ctx.beginPath();
      ctx.moveTo(-22 * scale, 8 * scale);
      ctx.quadraticCurveTo(-2 * scale, 4 * scale, 21 * scale, -12 * scale);
      ctx.stroke();
      // Upward glide chevron
      ctx.strokeStyle = '#fff9d6';
      ctx.lineWidth = Math.max(1.8, 2.4 * scale);
      ctx.beginPath();
      ctx.moveTo(-4 * scale, 4 * scale);
      ctx.lineTo(4 * scale, -3 * scale);
      ctx.lineTo(12 * scale, 2 * scale);
      ctx.stroke();
    } else if (biomeId === 'mushroom_forest') {
      // Plump Glowing Forest Bounce Mushroom Cap on a sturdy stem
      ctx.fillStyle = '#f5e4c3';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(2.2, 3.0 * scale);
      ctx.beginPath();
      ctx.roundRect(-12 * scale, -2 * scale, 24 * scale, 16 * scale, 6 * scale);
      ctx.fill();
      ctx.stroke();
      const capGrad = ctx.createRadialGradient(-6 * scale, -18 * scale, 4 * scale, 0, -8 * scale, 34 * scale);
      capGrad.addColorStop(0, '#f3b8ff');
      capGrad.addColorStop(0.55, '#b855e8');
      capGrad.addColorStop(1, '#6f28a8');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.ellipse(0, -8 * scale, 32 * scale, 17 * scale, 0, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(32 * scale, 4 * scale, 0, 4 * scale);
      ctx.quadraticCurveTo(-32 * scale, 4 * scale, -32 * scale, -8 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden glowing cap spots
      ctx.fillStyle = '#ffe97d';
      [[-15, -10, 4.5], [2, -16, 5.2], [16, -9, 4.0], [-4, -4, 3.2]].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx * scale, sy * scale, sr * scale, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (biomeId === 'crystal_cave') {
      // Faceted Amethyst & Cyan Crystal Warp Plinth
      const padG = ctx.createRadialGradient(0, -2 * scale, 4 * scale, 0, 2 * scale, 34 * scale);
      padG.addColorStop(0, '#e8fbff');
      padG.addColorStop(0.5, '#7de6ff');
      padG.addColorStop(1, '#794ce0');
      ctx.fillStyle = padG;
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(2.2, 3.0 * scale);
      ctx.beginPath();
      ctx.ellipse(0, 4 * scale, 32 * scale, 15 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Three crystalline spires
      [[-16, 0, 8, 18, '#c78cff'], [0, -2, 10, 24, '#7ef0ff'], [16, 0, 8, 17, '#d89eff']].forEach(([cx, cy, cw, ch, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx * scale, (cy - ch) * scale);
        ctx.lineTo((cx + cw * 0.55) * scale, (cy - ch * 0.35) * scale);
        ctx.lineTo((cx + cw * 0.45) * scale, cy * scale);
        ctx.lineTo((cx - cw * 0.45) * scale, cy * scale);
        ctx.lineTo((cx - cw * 0.55) * scale, (cy - ch * 0.35) * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else {
      // Dragon Castle (or fallback): Ornate Golden-Bronze Dragon Wing Updraft Pad
      const dg = ctx.createRadialGradient(0, 2 * scale, 3 * scale, 0, 4 * scale, 34 * scale);
      dg.addColorStop(0, '#fff4b8');
      dg.addColorStop(0.55, '#ffae38');
      dg.addColorStop(1, '#b84b18');
      ctx.fillStyle = dg;
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(2.2, 3.0 * scale);
      ctx.beginPath();
      ctx.ellipse(0, 5 * scale, 33 * scale, 15 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Stylized twin gold dragon wings flaring from the pad rim
      ctx.fillStyle = '#ffd55a';
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * 16 * scale, 4 * scale);
        ctx.quadraticCurveTo(dir * 34 * scale, -14 * scale, dir * 38 * scale, -4 * scale);
        ctx.quadraticCurveTo(dir * 28 * scale, 4 * scale, dir * 18 * scale, 10 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      // Rising warm wind swirl
      ctx.strokeStyle = '#fff9d1';
      ctx.lineWidth = Math.max(1.8, 2.4 * scale);
      ctx.beginPath();
      ctx.arc(0, -4 * scale - pulse * 5 * scale, 10 * scale, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawInteractivePads(ctx, scale, opts) {
    lastPadLabelRects = [];
    const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 3.6);
    const isArctic = activeBiome.palette && activeBiome.palette.ambientType === 'arctic';
    const heroPos = opts && opts.hero ? opts.hero : null;
    const inDuel = !!(opts && opts.inDuel);
    const heroOnIsland = !!(heroPos && pointInIsland(heroPos.x, heroPos.y));

    const mb = activeBiome.landmarks.bounceMushroom;
    if (mb && !heroOnIsland && !inDuel) {
      const mp = worldToScreen(mb.x, mb.y);
      drawBiomeBouncePadObject(ctx, mp.x, mp.y, scale, activeBiome.id, pulse);
      ctx.save();
      ctx.strokeStyle = isArctic
        ? `rgba(130, 238, 255, ${(0.55 + pulse * 0.4).toFixed(2)})`
        : `rgba(255, 168, 130, ${(0.42 + pulse * 0.36).toFixed(2)})`;
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.ellipse(mp.x, mp.y + 8 * scale, (44 + pulse * 8) * scale, (24 + pulse * 4) * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const padLabel = mb.label || 'BOUNCE! ⤴';
      drawPadPillLabel(
        ctx,
        padLabel,
        mp.x,
        mp.y - 42 * scale - pulse * 3,
        Math.max(10, Math.round(13 * scale)),
        isArctic ? '#dffaff' : '#fff5b8',
        isArctic ? 'rgba(14, 48, 82, 0.92)' : 'rgba(65, 26, 7, 0.88)',
        isArctic ? 'rgba(16, 56, 94, 0.72)' : 'rgba(72, 30, 10, 0.68)'
      );
    }

    const rp = activeBiome.landmarks.islandReturnPad;
    if (rp && heroOnIsland && !inDuel && Number.isFinite(scale) && scale > 0) {
      const rpos = worldToScreen(rp.x, rp.y);
      if (!Number.isFinite(rpos.x) || !Number.isFinite(rpos.y)) return;
      ctx.save();
      // Crisp storybook stepping-stone return pad so the return zone is always unmistakable
      ctx.fillStyle = isArctic ? '#bceeff' : '#f2dfba';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(2, 2.6 * scale);
      ctx.beginPath();
      ctx.ellipse(rpos.x, rpos.y + 2 * scale, 26 * scale, 13 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const grad = ctx.createRadialGradient(rpos.x, rpos.y, 2 * scale, rpos.x, rpos.y, 34 * scale);
      grad.addColorStop(0, `rgba(180, 250, 255, ${(0.75 + pulse * 0.25).toFixed(2)})`);
      grad.addColorStop(0.55, `rgba(92, 214, 255, ${(0.35 + pulse * 0.25).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(92, 214, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(rpos.x, rpos.y, 34 * scale, 19 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw SLIDE BACK / HOP BACK below the pad so it stays clear of the Bonus Chest label above it.
      const retLabel = rp.label || 'HOP BACK ⤵';
      drawPadPillLabel(
        ctx,
        retLabel,
        rpos.x,
        rpos.y + 24 * scale + pulse * 2,
        Math.max(10, Math.round(12.5 * scale)),
        '#e8fdff',
        'rgba(18, 56, 86, 0.92)',
        'rgba(18, 62, 98, 0.82)'
      );
    }
  }

  let lastSignpostRects = [];

  function drawMissionZones(ctx, mission, time) {
    lastSignpostRects = [];
    if (!mission || !mission.zones) return;
    const scale = getScale();
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.8);
    const pal = activeBiome.palette || {};
    const signTop = pal.signTop || '#b56c31';
    const signBot = pal.signBot || '#753d16';
    let plaqueRect = null;
    if (typeof document !== 'undefined') {
      const pl = document.getElementById('missionPlaque');
      if (pl && !pl.classList.contains('hidden')) {
        const r = pl.getBoundingClientRect();
        if (r && r.width > 0 && r.bottom > 0) plaqueRect = r;
      }
    }

    mission.zones.forEach((z) => {
      const pos = worldToScreen(z.x, z.y);
      const rx = z.radius * camera.mapW;
      const ry = rx * 0.56;
      const isBlockedNow = mission.owlBlock && mission.owlBlock.zoneId === z.id && mission.owlBlock.timer > 0;
      const isClueTarget = mission.phase === 'clue' && z.id === mission.targetZoneId;

      ctx.save();
      if (mission.phase === 'clue' && z.state === 'locked' && !isClueTarget) ctx.globalAlpha = 0.55;

      const isBossZone = z.state === 'active' && mission.stageIndex >= 4;
      if (z.state === 'cleared') {
        ctx.fillStyle = 'rgba(90, 232, 120, 0.14)';
        ctx.strokeStyle = 'rgba(100, 245, 130, 0.72)';
        ctx.lineWidth = 3 * scale;
      } else if (isBossZone) {
        // Dramatic pulsing royal red-and-gold Boss danger ring around the Stage 5 Boss clearing
        const bPulse = 0.5 + 0.5 * Math.sin(time * 6.2);
        ctx.fillStyle = `rgba(220, 32, 68, ${(0.14 + bPulse * 0.12).toFixed(2)})`;
        ctx.strokeStyle = `rgba(255, 62, 86, ${(0.78 + bPulse * 0.22).toFixed(2)})`;
        ctx.lineWidth = 5 * scale;
      } else if (z.state === 'active') {
        ctx.fillStyle = `rgba(82, 210, 255, ${(0.14 + pulse * 0.1).toFixed(2)})`;
        ctx.strokeStyle = `rgba(255, 232, 92, ${(0.75 + pulse * 0.25).toFixed(2)})`;
        ctx.lineWidth = 4 * scale;
      } else {
        // Calm parchment ring on locked clearings so they never visually compete as yellow ellipses with the active target
        const clueHighlight = isClueTarget ? 0.16 : 0;
        ctx.fillStyle = `rgba(240, 228, 198, ${(0.07 + clueHighlight * 0.35).toFixed(2)})`;
        ctx.strokeStyle = `rgba(232, 220, 192, ${(0.36 + pulse * 0.12).toFixed(2)})`;
        ctx.lineWidth = 2.4 * scale;
        ctx.setLineDash([10 * scale, 7 * scale]);
      }

      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      if (isBossZone) {
        const bPulse = 0.5 + 0.5 * Math.sin(time * 6.2);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 218, 72, ${(0.72 + bPulse * 0.28).toFixed(2)})`;
        ctx.lineWidth = 3.2 * scale;
        ctx.setLineDash([12 * scale, 8 * scale]);
        ctx.lineDashOffset = -time * 28 * scale;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, rx * (1.07 + bPulse * 0.04), ry * (1.07 + bPulse * 0.04), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (isBlockedNow) {
        ctx.fillStyle = `rgba(115, 212, 255, ${(0.22 + pulse * 0.12).toFixed(2)})`;
        ctx.strokeStyle = '#fff08a';
        ctx.lineWidth = 4.5 * scale;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, rx * 1.06, ry * 1.06, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const postX = pos.x - rx * 0.52;
      const postY = pos.y - ry * 0.62;
      const pw = 48 * scale;
      const ph = 34 * scale;
      if (
        postX + pw * 0.5 >= 0 && postX - pw * 0.5 <= (camera.canvasW || 1280) &&
        postY >= 0 && postY - ph - 6 * scale <= (camera.canvasH || 720)
      ) {
        lastSignpostRects.push({
          l: postX - pw * 0.5 - 4,
          r: postX + pw * 0.5 + 4,
          t: postY - ph - 10 * scale,
          b: postY + 14 * scale,
        });
      }

      ctx.fillStyle = 'rgba(25, 36, 16, 0.34)';
      ctx.beginPath();
      ctx.ellipse(postX, postY + 14 * scale, 14 * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#75411c';
      ctx.strokeStyle = '#3f1e0a';
      ctx.lineWidth = 2.5 * scale;
      ctx.fillRect(postX - 4 * scale, postY - 8 * scale, 8 * scale, 22 * scale);
      ctx.strokeRect(postX - 4 * scale, postY - 8 * scale, 8 * scale, 22 * scale);

      const bgGrad = ctx.createLinearGradient(postX, postY - ph - 6 * scale, postX, postY - 6 * scale);
      if (z.state === 'cleared') {
        bgGrad.addColorStop(0, '#5de06d');
        bgGrad.addColorStop(1, '#218c38');
      } else if (z.state === 'active') {
        bgGrad.addColorStop(0, '#59c9ff');
        bgGrad.addColorStop(1, '#1d6fd4');
      } else {
        bgGrad.addColorStop(0, signTop);
        bgGrad.addColorStop(1, signBot);
      }
      ctx.fillStyle = bgGrad;
      ctx.strokeStyle = '#3f1e0a';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.roundRect(postX - pw * 0.5, postY - ph - 6 * scale, pw, ph, 9 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.font = `900 ${Math.max(13, Math.round(19 * scale))}px "Fredoka", "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5 * scale;
      ctx.strokeStyle = '#3d1a07';
      ctx.fillStyle = z.state === 'cleared' ? '#ffffff' : '#ffe97a';
      const label = z.state === 'cleared' ? `✓${z.number}` : `${z.number}`;
      ctx.strokeText(label, postX, postY - ph * 0.5 - 5 * scale);
      ctx.fillText(label, postX, postY - ph * 0.5 - 5 * scale);

      ctx.restore();
    });
  }

  function drawForegroundAmbient(ctx) {
    const scale = getScale();
    const aType = (activeBiome.palette && activeBiome.palette.ambientType) || 'meadow';
    ctx.save();

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      const pos = worldToScreen(p.x, p.y);
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(p.rot);
      if (aType === 'arctic') {
        ctx.fillStyle = 'rgba(242, 252, 255, 0.88)';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.85 * scale, 0, Math.PI * 2);
        ctx.fill();
      } else if (aType === 'mushroom') {
        ctx.fillStyle = 'rgba(182, 255, 168, 0.78)';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.8 * scale, 0, Math.PI * 2);
        ctx.fill();
      } else if (aType === 'crystal') {
        ctx.fillStyle = 'rgba(170, 224, 255, 0.82)';
        const r = p.size * scale;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.65, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.65, 0);
        ctx.closePath();
        ctx.fill();
      } else if (aType === 'dragon') {
        ctx.fillStyle = 'rgba(255, 186, 92, 0.82)';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.75 * scale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 198, 222, 0.82)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * scale, p.size * 0.58 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      const fx = f.baseX + Math.cos(ambientTime * f.speed + f.phase) * f.radius;
      const fy = f.baseY + Math.sin(ambientTime * f.speed * 1.3 + f.phase) * f.radius * 0.7;
      const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(ambientTime * 3.1 + f.phase));
      const pos = worldToScreen(fx, fy);
      if (aType === 'arctic') {
        ctx.fillStyle = `rgba(145, 245, 255, ${(glow * 0.75).toFixed(2)})`;
      } else if (aType === 'crystal') {
        ctx.fillStyle = `rgba(210, 175, 255, ${(glow * 0.82).toFixed(2)})`;
      } else if (aType === 'dragon') {
        ctx.fillStyle = `rgba(255, 210, 110, ${(glow * 0.82).toFixed(2)})`;
      } else {
        ctx.fillStyle = `rgba(255, 244, 150, ${(glow * 0.78).toFixed(2)})`;
      }
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, (2.2 + glow * 2.2) * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sparse foreground parallax motes drifting slightly faster than camera pan (normal source-over, never cluttered)
    const pad = 32;
    const wrapW = Math.max(200, camera.canvasW + pad * 2);
    const wrapH = Math.max(160, camera.canvasH + pad * 2);
    const hudTopSafe = camera.canvasH < 460 ? 74 : 108;
    for (let i = 0; i < parallaxMotes.length; i++) {
      const m = parallaxMotes[i];
      const rawX = m.x * wrapW + camera.viewX * m.depth;
      const rawY = m.y * wrapH + camera.viewY * m.depth;
      const px = ((rawX % wrapW) + wrapW) % wrapW - pad;
      const py = ((rawY % wrapH) + wrapH) % wrapH - pad;
      if (py < hudTopSafe * 0.55) continue;
      const r = m.size * scale;
      const pulse = 0.8 + 0.2 * Math.sin(ambientTime * 2.4 + m.phase);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(m.rot);
      ctx.globalAlpha = m.alpha * pulse;
      if (aType === 'arctic') {
        ctx.fillStyle = '#eafaff';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#bceeff';
        ctx.lineWidth = Math.max(1, 1.2 * scale);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        ctx.stroke();
      } else if (aType === 'mushroom') {
        ctx.fillStyle = '#c8ffba';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2ffe8';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (aType === 'crystal') {
        ctx.fillStyle = '#c8e4ff';
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.15);
        ctx.lineTo(r * 0.65, 0);
        ctx.lineTo(0, r * 1.15);
        ctx.lineTo(-r * 0.65, 0);
        ctx.closePath();
        ctx.fill();
      } else if (aType === 'dragon') {
        ctx.fillStyle = '#ff9c42';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.85, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe58a';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#ffd0e4';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.05, r * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3f8';
        ctx.beginPath();
        ctx.ellipse(-r * 0.18, -r * 0.08, r * 0.45, r * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawDebugOverlay(ctx, cursorWorld, heroPos, mission) {
    const scale = getScale();

    function drawPoly(poly, fill, stroke, label) {
      ctx.save();
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const s = worldToScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = stroke;
      ctx.stroke();

      if (label) {
        const cx = poly.reduce((acc, p) => acc + p.x, 0) / poly.length;
        const cy = poly.reduce((acc, p) => acc + p.y, 0) / poly.length;
        const sc = worldToScreen(cx, cy);
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeText(label, sc.x, sc.y);
        ctx.fillText(label, sc.x, sc.y);
      }
      ctx.restore();
    }

    (activeBiome.solidPolygons || []).forEach((s) =>
      drawPoly(s.points, 'rgba(255, 65, 65, 0.28)', '#ff4d4d', s.label || 'SOLID')
    );
    (activeBiome.waterPolygons || []).forEach((w) =>
      drawPoly(w.points, 'rgba(40, 155, 255, 0.28)', '#38b6ff', w.label || 'WATER')
    );
    (activeBiome.bridgePolygons || []).forEach((b) =>
      drawPoly(b.points, 'rgba(72, 235, 110, 0.38)', '#4dff79', b.label || 'BRIDGE')
    );

    const isl = activeBiome.landmarks.riverIsland;
    if (isl) {
      const islp = worldToScreen(isl.cx, isl.cy);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(islp.x, islp.y, isl.rx * camera.mapW, isl.ry * camera.mapH, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(140, 255, 80, 0.30)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#9dff52';
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    const zList = mission && mission.zones ? mission.zones : activeBiome.missionZones;
    zList.forEach((z) => {
      const zp = worldToScreen(z.x, z.y);
      ctx.beginPath();
      ctx.arc(zp.x, zp.y, z.radius * camera.mapW, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe57f';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      const tag = z.number != null ? `Zone ${z.id} [#${z.number} · ${z.state}]` : `Zone ${z.id}`;
      ctx.strokeText(tag, zp.x, zp.y);
      ctx.fillText(tag, zp.x, zp.y);
    });

    const mb = activeBiome.landmarks.bounceMushroom;
    if (mb) {
      const mbp = worldToScreen(mb.x, mb.y);
      const mbt = worldToScreen(mb.target.x, mb.target.y);
      ctx.beginPath();
      ctx.arc(mbp.x, mbp.y, mb.radius * camera.mapW, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 130, 30, 0.35)';
      ctx.fill();
      ctx.strokeStyle = '#ff981a';
      ctx.stroke();

      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(mbp.x, mbp.y);
      ctx.quadraticCurveTo((mbp.x + mbt.x) * 0.5, Math.min(mbp.y, mbt.y) - 120 * scale, mbt.x, mbt.y);
      ctx.strokeStyle = '#ffca28';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const panelW = 286;
    const panelH = 76;
    const panelX = camera.canvasW >= 680 ? 156 : 12;
    const panelY = camera.canvasW >= 680 ? camera.canvasH - 96 : 126;
    ctx.fillStyle = 'rgba(12, 18, 24, 0.86)';
    ctx.strokeStyle = '#6cf0ff';
    ctx.lineWidth = 2;
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#79f2ff';
    ctx.fillText(`DEBUG: ${activeBiome.id} (F8 to hide)`, panelX + 10, panelY + 20);
    if (cursorWorld) {
      ctx.fillStyle = '#fff59d';
      ctx.fillText(
        `Cursor (nx, ny): (${cursorWorld.x.toFixed(3)}, ${cursorWorld.y.toFixed(3)})`,
        panelX + 10,
        panelY + 40
      );
      const walkStr = isWalkable(cursorWorld.x, cursorWorld.y) ? 'WALKABLE' : 'BLOCKED';
      ctx.fillStyle = walkStr === 'WALKABLE' ? '#81f79f' : '#ff8a80';
      ctx.fillText(`Terrain: ${walkStr} | Zoom: ${camera.zoom.toFixed(2)}x`, panelX + 10, panelY + 58);

      const cp = worldToScreen(cursorWorld.x, cursorWorld.y);
      ctx.strokeStyle = '#fff59d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cp.x - 10, cp.y);
      ctx.lineTo(cp.x + 10, cp.y);
      ctx.moveTo(cp.x, cp.y - 10);
      ctx.lineTo(cp.x, cp.y + 10);
      ctx.stroke();
    } else if (heroPos) {
      ctx.fillStyle = '#fff59d';
      ctx.fillText(
        `Hero (nx, ny): (${heroPos.x.toFixed(3)}, ${heroPos.y.toFixed(3)})`,
        panelX + 10,
        panelY + 42
      );
    }

    ctx.restore();
  }

  function clampVal(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  const HERO_PATH_RADIUS = 0.011;

  function hasWalkableLineOfSight(ax, ay, bx, by, radius = HERO_PATH_RADIUS) {
    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(2, Math.ceil(dist / 0.005));
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      // Footprint-aware line: smoothing must keep >= movement radius clearance from bridge corners/waterbanks.
      if (!isWalkable(ax + (bx - ax) * t, ay + (by - ay) * t, radius)) return false;
    }
    return true;
  }

  function findNearestWalkable(tx, ty, radius = HERO_PATH_RADIUS) {
    const cx = clampVal(tx, 0.04, 0.96);
    const cy = clampVal(ty, 0.06, 0.94);
    const tryRad = (rad) => {
      if (isWalkable(cx, cy, rad)) return { x: cx, y: cy };
      for (let r = 0.01; r <= 0.24; r += 0.01) {
        for (let k = 0; k < 24; k++) {
          const a = (k * Math.PI * 2) / 24;
          const px = clampVal(cx + Math.cos(a) * r, 0.04, 0.96);
          const py = clampVal(cy + Math.sin(a) * r, 0.06, 0.94);
          if (isWalkable(px, py, rad)) return { x: px, y: py };
        }
      }
      return null;
    };
    return tryRad(radius) || (radius > 0.006 ? tryRad(0.006) : null);
  }

  function findNearestMainlandWalkable(tx, ty) {
    const rp = activeBiome.landmarks && activeBiome.landmarks.islandReturnPad;
    if (rp && rp.target && isWalkable(rp.target.x, rp.target.y, 0.009) && !pointInIsland(rp.target.x, rp.target.y)) {
      return { x: rp.target.x, y: rp.target.y };
    }
    const bridges = activeBiome.bridgePolygons || [];
    for (let b = 0; b < bridges.length; b++) {
      const pts = bridges[b].points || [];
      if (pts.length > 0) {
        const bx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
        const by = pts.reduce((s, p) => s + p.y, 0) / pts.length;
        if (isWalkable(bx, by, 0.006) && !pointInIsland(bx, by)) return { x: bx, y: by };
      }
    }
    const cx = clampVal(tx, 0.04, 0.96);
    const cy = clampVal(ty, 0.06, 0.94);
    for (let r = 0.04; r <= 0.45; r += 0.015) {
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI * 2) / 24;
        const px = clampVal(cx + Math.cos(a) * r, 0.04, 0.96);
        const py = clampVal(cy + Math.sin(a) * r, 0.06, 0.94);
        if (isWalkable(px, py, 0.009) && !pointInIsland(px, py)) return { x: px, y: py };
      }
    }
    const sp = activeBiome.landmarks && activeBiome.landmarks.heroSpawn;
    return sp ? { x: sp.x, y: sp.y } : { x: 0.47, y: 0.47 };
  }

  function findWalkablePathWithRadius(sx, sy, tx, ty, clearRadius) {
    const goal = findNearestWalkable(tx, ty, clearRadius);
    if (!goal) return null;
    if (hasWalkableLineOfSight(sx, sy, goal.x, goal.y, clearRadius)) {
      return [{ x: goal.x, y: goal.y }];
    }

    // Fine 8-directional A* grid with hero footprint clearance (>= movement radius) for bridge posts/edges.
    const cols = 96;
    const rows = 54;
    const toCell = (x, y) => ({
      c: clampVal(Math.floor(x * cols), 1, cols - 2),
      r: clampVal(Math.floor(y * rows), 1, rows - 2),
    });
    const toWorld = (c, r) => ({
      x: (c + 0.5) / cols,
      y: (r + 0.5) / rows,
    });

    const startCell = toCell(sx, sy);
    const goalCell = toCell(goal.x, goal.y);
    const total = cols * rows;
    const walkGrid = new Uint8Array(total);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const w = toWorld(c, r);
        walkGrid[r * cols + c] = isWalkable(w.x, w.y, clearRadius) ? 1 : 0;
      }
    }
    walkGrid[startCell.r * cols + startCell.c] = 1;
    walkGrid[goalCell.r * cols + goalCell.c] = 1;

    const gScore = new Float32Array(total);
    const fScore = new Float32Array(total);
    const cameFrom = new Int32Array(total);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);
    gScore.fill(1e9);
    fScore.fill(1e9);
    cameFrom.fill(-1);

    const startIdx = startCell.r * cols + startCell.c;
    const goalIdx = goalCell.r * cols + goalCell.c;
    gScore[startIdx] = 0;
    fScore[startIdx] = Math.hypot(goalCell.c - startCell.c, goalCell.r - startCell.r);
    const open = [startIdx];
    inOpen[startIdx] = 1;

    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [1, -1, 1.414],
      [-1, 1, 1.414],
      [-1, -1, 1.414],
    ];

    let found = false;
    while (open.length > 0) {
      let bestI = 0;
      for (let i = 1; i < open.length; i++) {
        if (fScore[open[i]] < fScore[open[bestI]]) bestI = i;
      }
      const cur = open[bestI];
      open.splice(bestI, 1);
      inOpen[cur] = 0;
      if (cur === goalIdx) {
        found = true;
        break;
      }
      closed[cur] = 1;
      const cc = cur % cols;
      const cr = (cur - cc) / cols;

      for (let d = 0; d < dirs.length; d++) {
        const nc = cc + dirs[d][0];
        const nr = cr + dirs[d][1];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nIdx = nr * cols + nc;
        if (closed[nIdx] || !walkGrid[nIdx]) continue;
        // Prevent diagonal corner cutting through blocked cells
        if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
          if (!walkGrid[cr * cols + nc] || !walkGrid[nr * cols + cc]) continue;
        }
        const tentativeG = gScore[cur] + dirs[d][2];
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = cur;
          gScore[nIdx] = tentativeG;
          fScore[nIdx] = tentativeG + Math.hypot(goalCell.c - nc, goalCell.r - nr);
          if (!inOpen[nIdx]) {
            open.push(nIdx);
            inOpen[nIdx] = 1;
          }
        }
      }
    }

    if (!found) return null;

    const raw = [];
    let p = goalIdx;
    while (p !== -1 && p !== startIdx) {
      const c = p % cols;
      const r = (p - c) / cols;
      raw.push(toWorld(c, r));
      p = cameFrom[p];
    }
    raw.reverse();
    if (raw.length > 0) raw[raw.length - 1] = { x: goal.x, y: goal.y };
    else raw.push({ x: goal.x, y: goal.y });

    // Smooth waypoints via line-of-sight pruning using the same clearance radius so walking never snags corners
    const smoothed = [];
    let anchorX = sx;
    let anchorY = sy;
    let i = 0;
    while (i < raw.length) {
      let furthest = i;
      for (let j = raw.length - 1; j > i; j--) {
        if (hasWalkableLineOfSight(anchorX, anchorY, raw[j].x, raw[j].y, clearRadius)) {
          furthest = j;
          break;
        }
      }
      smoothed.push(raw[furthest]);
      anchorX = raw[furthest].x;
      anchorY = raw[furthest].y;
      i = furthest + 1;
    }
    return smoothed;
  }

  function findWalkablePath(sx, sy, tx, ty) {
    return (
      findWalkablePathWithRadius(sx, sy, tx, ty, HERO_PATH_RADIUS) ||
      findWalkablePathWithRadius(sx, sy, tx, ty, 0.006)
    );
  }

  function drawAutoRoute(ctx, autoRoute, heroPos, time) {
    if (!autoRoute || !Array.isArray(autoRoute.waypoints) || autoRoute.waypoints.length === 0) return;
    const scale = getScale();
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pts = [];
    if (heroPos) pts.push(worldToScreen(heroPos.x, heroPos.y));
    autoRoute.waypoints.forEach((wp) => pts.push(worldToScreen(wp.x, wp.y)));

    if (pts.length >= 2) {
      ctx.strokeStyle = 'rgba(60, 26, 8, 0.5)';
      ctx.lineWidth = 7 * scale;
      ctx.setLineDash([10 * scale, 10 * scale]);
      ctx.lineDashOffset = -(time * 42 * scale);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();

      ctx.strokeStyle = '#ffe966';
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Animated golden destination pin
    const dest = pts[pts.length - 1];
    const pulse = 1 + Math.sin(time * 6) * 0.16;
    ctx.strokeStyle = '#ffe966';
    ctx.fillStyle = 'rgba(255, 233, 102, 0.28)';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.ellipse(dest.x, dest.y, 16 * scale * pulse, 8 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bob = Math.sin(time * 5.5) * 4 * scale;
    ctx.font = `900 ${Math.max(15, Math.round(18 * scale))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('📍', dest.x, dest.y - 10 * scale + bob);
    ctx.restore();
  }

  // On-canvas quest guidance: points to active battle/boss target, OR shows directional
  // edge signpost badges (#N) during Clue Hunt without ever spoiling the math answer!
  function drawQuestArrow(ctx, mission, hero, monsters, time) {
    if (!mission || !hero) return;
    const w = camera.canvasW;
    const h = camera.canvasH;
    const compact = h < 500 || w < 860;
    const padL = compact ? 112 : 148;
    const padR = compact ? 156 : 216;
    const padT = compact ? 86 : 112;
    const padB = compact ? 92 : 122;

    function drawEdgeBadge(targetX, targetY, label, bgColor, borderColor, textColor, pulseBoost) {
      const sp = worldToScreen(targetX, targetY);
      const onScreen =
        sp.x >= padL && sp.x <= w - padR && sp.y >= padT && sp.y <= h - padB;
      if (onScreen) return false;

      const cx = w * 0.5;
      const cy = h * 0.5;
      const dx = sp.x - cx;
      const dy = sp.y - cy;
      const ang = Math.atan2(dy, dx);
      const maxX = Math.max(40, (w - padL - padR) * 0.5);
      const maxY = Math.max(40, (h - padT - padB) * 0.5);
      const midX = (padL + (w - padR)) * 0.5;
      const midY = (padT + (h - padB)) * 0.5;
      const scaleEdge = Math.min(
        Math.abs(dx) > 1e-4 ? maxX / Math.abs(dx) : 1e9,
        Math.abs(dy) > 1e-4 ? maxY / Math.abs(dy) : 1e9
      );
      const pulse = 1 + Math.sin(time * (pulseBoost ? 6.5 : 4.0)) * (pulseBoost ? 0.08 : 0.04);
      const ex = midX + dx * scaleEdge;
      const ey = midY + dy * scaleEdge;

      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(pulse, pulse);

      // Directional triangle pointer
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(13, -8);
      ctx.lineTo(13, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Pill body
      ctx.font = `900 ${compact ? 11 : 13}px "Fredoka", "Trebuchet MS", sans-serif`;
      const tw = ctx.measureText(label).width + (compact ? 16 : 20);
      const th = compact ? 24 : 28;
      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, -th * 0.5, tw, th, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
      return true;
    }

    if (mission.phase === 'battle') {
      const alive = (monsters || []).filter((m) => m.alive);
      let target = null;
      let isBossTarget = false;
      let isChargedTarget = false;
      let isFinisherTarget = false;
      if (alive.length > 0) {
        const charged = alive.find((m) => !!m.charged);
        const bossAlive = alive.find((m) => !!m.isBoss);
        const summonedMinions = alive.filter((m) => !!m.isSummonedMinion);
        const paused = alive.find((m) => !!m.pausedProblem);
        if (charged) {
          target = charged;
          isBossTarget = !!charged.isBoss;
          isChargedTarget = true;
          isFinisherTarget = (charged.hitsTotal - charged.hitsDone) <= 1;
        } else if (bossAlive && bossAlive.minionShieldActive && summonedMinions.length > 0) {
          let best = summonedMinions[0];
          let bestD = Math.hypot(best.x - hero.x, best.y - hero.y);
          for (let i = 1; i < summonedMinions.length; i++) {
            const d = Math.hypot(summonedMinions[i].x - hero.x, summonedMinions[i].y - hero.y);
            if (d < bestD) { best = summonedMinions[i]; bestD = d; }
          }
          target = best;
        } else if (bossAlive) {
          target = bossAlive;
          isBossTarget = true;
        } else if (paused) {
          target = paused;
        } else {
          let best = alive[0];
          let bestD = Math.hypot(best.x - hero.x, best.y - hero.y);
          for (let i = 1; i < alive.length; i++) {
            const d = Math.hypot(alive[i].x - hero.x, alive[i].y - hero.y);
            if (d < bestD) {
              best = alive[i];
              bestD = d;
            }
          }
          target = best;
        }
      } else {
        target = (mission.zones || []).find((z) => z.id === mission.activeZoneId) || null;
      }
      if (!target) return;

      const label = isChargedTarget
        ? (isFinisherTarget ? '✨ FINISH!' : '⚔️ HIT!')
        : isBossTarget
        ? '👑 BOSS!'
        : '⚔️ BATTLE';
      const drewEdge = drawEdgeBadge(
        target.x,
        target.y,
        label,
        isBossTarget ? '#d92648' : isChargedTarget ? '#ffb82e' : '#ffcf33',
        isBossTarget ? '#ffd94d' : '#4c2309',
        isBossTarget ? '#fff9d6' : '#4a1f05',
        true
      );

      // Even when target is on-screen, show a subtle golden foot compass if > 0.22 away
      const distW = Math.hypot(target.x - hero.x, target.y - hero.y);
      if (!drewEdge && distW > 0.22) {
        const hp = worldToScreen(hero.x, hero.y);
        const tp = worldToScreen(target.x, target.y);
        const ang = Math.atan2(tp.y - hp.y, tp.x - hp.x);
        const orbitR = (compact ? 40 : 52);
        const bob = Math.sin(time * 6) * 4;
        ctx.save();
        ctx.translate(hp.x + Math.cos(ang) * (orbitR + bob), hp.y - 12 + Math.sin(ang) * (orbitR + bob));
        ctx.rotate(ang);
        ctx.fillStyle = '#ffe552';
        ctx.strokeStyle = '#4c2309';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-7, -8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (mission.phase === 'clue' && Array.isArray(mission.zones)) {
      // One clear clue target only. The badge says CLUE, not the number, so the
      // child still solves the equation and reads the signposts on arrival.
      const target = mission.zones.find((z) => z.id === mission.targetZoneId);
      if (target) {
        const drewEdge = drawEdgeBadge(target.x, target.y, '❓ CLUE', '#ffb020', '#4c2309', '#4a1f05', true);
        if (!drewEdge) {
          const hp = worldToScreen(hero.x, hero.y);
          const tp = worldToScreen(target.x, target.y);
          const ang = Math.atan2(tp.y - hp.y, tp.x - hp.x);
          const orbitR = compact ? 40 : 52;
          const bob = Math.sin(time * 6) * 4;
          ctx.save();
          ctx.translate(hp.x + Math.cos(ang) * (orbitR + bob), hp.y - 12 + Math.sin(ang) * (orbitR + bob));
          ctx.rotate(ang);
          ctx.fillStyle = '#ffb020';
          ctx.strokeStyle = '#4c2309';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(12, 0); ctx.lineTo(-7, -8); ctx.lineTo(-4, 0); ctx.lineTo(-7, 8); ctx.closePath();
          ctx.fill(); ctx.stroke(); ctx.restore();
        }
      }
    }
  }

  function drawBiomeToy(ctx, toy, time) {
    if (!toy) return;
    const scale = getScale();
    const pos = worldToScreen(toy.x, toy.y);
    if (pos.x < -60 || pos.x > camera.canvasW + 60 || pos.y < -60 || pos.y > camera.canvasH + 60) return;

    ctx.save();
    if (toy.kind === 'dandelion_puff') {
      const puff = toy.activeTimer > 0 ? Math.min(1, toy.activeTimer / 0.9) : 0;
      const sway = Math.sin(time * 2.6 + toy.x * 14) * (0.06 + puff * 0.14);
      ctx.translate(pos.x, pos.y);
      ctx.fillStyle = 'rgba(26, 48, 18, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 3 * scale, 14 * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(sway);
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2.2 * scale;
      ctx.lineCap = 'round';
      // Leafy stem
      ctx.beginPath();
      ctx.moveTo(0, 2 * scale);
      ctx.quadraticCurveTo(-2 * scale, -8 * scale, 0, -18 * scale);
      ctx.stroke();
      ctx.fillStyle = '#65c452';
      ctx.beginPath();
      ctx.ellipse(-7 * scale, -1 * scale, 7 * scale, 3.2 * scale, -0.35, 0, Math.PI * 2);
      ctx.ellipse(7 * scale, -1 * scale, 7 * scale, 3.2 * scale, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Fluffy golden-white dandelion puffball
      const puffR = (toy.activated && puff <= 0 ? 10.5 : 13.5 - puff * 2.2) * scale;
      ctx.fillStyle = toy.activated ? '#fff7be' : (toy.color || '#fff4a8');
      ctx.beginPath();
      ctx.arc(0, -21 * scale, puffR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      [[-4, -24, 3], [4, -23, 2.8], [0, -18, 2.6]].forEach(([dx, dy, r]) => {
        ctx.beginPath();
        ctx.arc(dx * scale, dy * scale, r * scale, 0, Math.PI * 2);
        ctx.fill();
      });
      if (puff > 0) {
        for (let k = 0; k < 5; k++) {
          const ang = -Math.PI * 0.85 + k * 0.42;
          const d = (14 + (1 - puff) * 24) * scale;
          ctx.fillStyle = '#fffef2';
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * d, -21 * scale + Math.sin(ang) * d, 2.4 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (toy.kind === 'snow_star') {
      const tw = toy.activeTimer > 0 ? Math.min(1, toy.activeTimer / 0.9) : 0;
      const bounce = tw > 0 ? Math.sin(tw * Math.PI) * 5 * scale : Math.sin(time * 2.5 + toy.x * 16) * 1.4 * scale;
      ctx.translate(pos.x, pos.y);
      ctx.fillStyle = 'rgba(30, 60, 100, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 3 * scale, 16 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(0, -14 * scale - bounce);
      ctx.rotate(tw * 0.65);
      ctx.fillStyle = toy.activated ? '#d4fbff' : (toy.color || '#8ef5ff');
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2.2 * scale;
      ctx.lineJoin = 'round';
      // 6-point frosty snow star
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const rad = (i % 2 === 0 ? 15 : 6.5) * scale;
        const a = (i * Math.PI) / 6 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (toy.kind === 'spore_pad') {
      const spring = toy.activeTimer > 0 ? Math.sin((toy.activeTimer / 0.55) * Math.PI * 2) * 0.22 : 0;
      const sx = 1 - spring * 0.65;
      const sy = 1 + spring;
      const col = toy.color || '#b47cff';
      ctx.translate(pos.x, pos.y);
      ctx.fillStyle = 'rgba(26, 20, 38, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 3 * scale, 22 * scale, 10 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.scale(sx, sy);
      // Stem
      ctx.fillStyle = '#fff3d6';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.roundRect(-8 * scale, -10 * scale, 16 * scale, 13 * scale, 5 * scale);
      ctx.fill();
      ctx.stroke();
      // Bouncy spotted mushroom cap
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, -11 * scale, 20 * scale, 11 * scale, 0, Math.PI, Math.PI * 2);
      ctx.ellipse(0, -11 * scale, 20 * scale, 6 * scale, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9df';
      [[-9, -14, 3.2], [0, -17, 3.6], [9, -13, 2.8]].forEach(([dx, dy, r]) => {
        ctx.beginPath();
        ctx.arc(dx * scale, dy * scale, r * scale, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (toy.kind === 'crystal_chime') {
      const shim = toy.activeTimer > 0 ? Math.min(1, toy.activeTimer / 0.9) : 0;
      const col = toy.color || '#6ef0ff';
      const sway = shim > 0 ? Math.sin(time * 26) * 0.08 * shim : Math.sin(time * 2.2 + toy.x * 12) * 0.02;
      ctx.translate(pos.x, pos.y);
      ctx.fillStyle = 'rgba(20, 14, 46, 0.30)';
      ctx.beginPath();
      ctx.ellipse(0, 3 * scale, 18 * scale, 8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      if (shim > 0) {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.24 * shim;
        ctx.beginPath();
        ctx.arc(0, -16 * scale, (26 + (1 - shim) * 14) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.rotate(sway);
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2.2 * scale;
      ctx.lineJoin = 'round';
      // Left, center, right crystal prisms
      const prisms = [
        { ox: -9, h: 20, w: 6, fill: col },
        { ox: 8, h: 17, w: 5.5, fill: col },
        { ox: 0, h: 29, w: 7.5, fill: col },
      ];
      prisms.forEach((pr) => {
        ctx.fillStyle = pr.fill;
        ctx.beginPath();
        ctx.moveTo(pr.ox * scale, -pr.h * scale);
        ctx.lineTo((pr.ox + pr.w) * scale, -pr.h * 0.4 * scale);
        ctx.lineTo((pr.ox + pr.w * 0.7) * scale, 2 * scale);
        ctx.lineTo((pr.ox - pr.w * 0.7) * scale, 2 * scale);
        ctx.lineTo((pr.ox - pr.w) * scale, -pr.h * 0.4 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.moveTo(pr.ox * scale, -pr.h * 0.88 * scale);
        ctx.lineTo((pr.ox + pr.w * 0.35) * scale, -pr.h * 0.42 * scale);
        ctx.lineTo(pr.ox * scale, -pr.h * 0.25 * scale);
        ctx.closePath();
        ctx.fill();
      });
      if (shim > 0) {
        ctx.font = `900 ${Math.round(15 * scale)}px "Fredoka", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff8b8';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = 2.4 * scale;
        const ny = (-34 - (1 - shim) * 14) * scale;
        ctx.strokeText('♪', 0, ny);
        ctx.fillText('♪', 0, ny);
      }
    } else if (toy.kind === 'castle_brazier') {
      const lit = !!toy.lit;
      const flicker = lit ? 0.90 + Math.sin(time * 14 + toy.x * 20) * 0.14 : 0;
      const swayA = lit ? Math.sin(time * 11 + toy.x * 18) * 2.4 * scale : 0;
      const swayB = lit ? Math.cos(time * 13 + toy.y * 16) * 2.0 * scale : 0;
      ctx.translate(pos.x, pos.y);

      // Ground shadow
      ctx.fillStyle = 'rgba(24, 14, 14, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 3.5 * scale, 15 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm radial firelight glow when lit
      if (lit) {
        const glowR = 32 * scale * flicker;
        if (Number.isFinite(glowR) && glowR > 1) {
          const glow = ctx.createRadialGradient(0, -34 * scale, 2 * scale, 0, -34 * scale, glowR);
          glow.addColorStop(0, 'rgba(255, 210, 88, 0.36)');
          glow.addColorStop(0.55, 'rgba(255, 118, 36, 0.18)');
          glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, -34 * scale, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2.1 * scale;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Tall sculpted dark-iron pedestal: stepped footed base + slim shaft + collar ring
      ctx.fillStyle = '#332d3d';
      ctx.beginPath();
      ctx.moveTo(-10 * scale, 3 * scale);
      ctx.lineTo(-7.5 * scale, -3.5 * scale);
      ctx.lineTo(7.5 * scale, -3.5 * scale);
      ctx.lineTo(10 * scale, 3 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#443d50';
      ctx.beginPath();
      ctx.moveTo(-4.8 * scale, -3 * scale);
      ctx.lineTo(-3.4 * scale, -24 * scale);
      ctx.lineTo(3.4 * scale, -24 * scale);
      ctx.lineTo(4.8 * scale, -3 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ornate iron mid-collar ring
      ctx.fillStyle = '#5c536b';
      ctx.beginPath();
      ctx.roundRect(-5.6 * scale, -15.5 * scale, 11.2 * scale, 3.6 * scale, 1.8 * scale);
      ctx.fill();
      ctx.stroke();

      // Side wrought-iron support brackets
      ctx.strokeStyle = '#332d3d';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.moveTo(-3.6 * scale, -18 * scale);
      ctx.quadraticCurveTo(-11 * scale, -21 * scale, -11 * scale, -27 * scale);
      ctx.moveTo(3.6 * scale, -18 * scale);
      ctx.quadraticCurveTo(11 * scale, -21 * scale, 11 * scale, -27 * scale);
      ctx.stroke();

      // Deep iron fire bowl with metallic rim
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2.1 * scale;
      ctx.fillStyle = '#363042';
      ctx.beginPath();
      ctx.moveTo(-14.5 * scale, -30.5 * scale);
      ctx.quadraticCurveTo(-12 * scale, -21.5 * scale, -5 * scale, -21.5 * scale);
      ctx.lineTo(5 * scale, -21.5 * scale);
      ctx.quadraticCurveTo(12 * scale, -21.5 * scale, 14.5 * scale, -30.5 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Highlighted cast-iron top lip
      ctx.fillStyle = '#6d647c';
      ctx.beginPath();
      ctx.roundRect(-15.5 * scale, -32.2 * scale, 31 * scale, 3.4 * scale, 1.7 * scale);
      ctx.fill();
      ctx.stroke();

      // Glowing ember bed nestled in the iron bowl (smoldering coals even before ignition!)
      ctx.fillStyle = lit ? '#ff6a1a' : '#3a2326';
      ctx.beginPath();
      ctx.ellipse(0, -31.8 * scale, 11.5 * scale, 3.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lit ? '#ffd34d' : 'rgba(255, 110, 40, 0.55)';
      [[-5.5, -31.8, 2.3], [0, -32.4, 2.8], [5.2, -31.6, 2.1]].forEach(([ex, ey, er]) => {
        ctx.beginPath();
        ctx.arc(ex * scale, ey * scale, er * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      if (lit) {
        const boost = toy.activeTimer > 0 ? 1 + toy.activeTimer * 0.24 : 1;
        // Side licking crimson-orange flame tongues
        ctx.fillStyle = '#ff5722';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = 1.8 * scale;
        ctx.beginPath();
        ctx.moveTo(-10 * scale, -31.5 * scale);
        ctx.quadraticCurveTo(-13 * scale + swayA, -42 * scale * flicker, -5.5 * scale + swayA * 0.7, -47 * scale * flicker * boost);
        ctx.quadraticCurveTo(-2 * scale, -40 * scale, -2.5 * scale, -31.5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(10 * scale, -31.5 * scale);
        ctx.quadraticCurveTo(13 * scale - swayB, -41 * scale * flicker, 5.8 * scale - swayB * 0.7, -46 * scale * flicker * boost);
        ctx.quadraticCurveTo(2 * scale, -39 * scale, 2.5 * scale, -31.5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Tall central amber-orange flame tongue
        ctx.fillStyle = '#ff8c24';
        ctx.beginPath();
        ctx.moveTo(-8.2 * scale, -31.5 * scale);
        ctx.quadraticCurveTo(-10.5 * scale + swayA * 0.4, -44 * scale * flicker * boost, swayB * 0.5, -54 * scale * flicker * boost);
        ctx.quadraticCurveTo(10.5 * scale + swayA * 0.4, -44 * scale * flicker * boost, 8.2 * scale, -31.5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bright golden-white core flame
        ctx.fillStyle = '#fff085';
        ctx.beginPath();
        ctx.moveTo(-4.2 * scale, -31.5 * scale);
        ctx.quadraticCurveTo(-5 * scale, -40 * scale * flicker, swayA * 0.3, -46.5 * scale * flicker * boost);
        ctx.quadraticCurveTo(5 * scale, -40 * scale * flicker, 4.2 * scale, -31.5 * scale);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  return {
    get LANDMARKS() {
      return activeBiome.landmarks;
    },
    get BIOME_TOYS() {
      return activeBiome.toys || [];
    },
    get MISSION_ZONES() {
      return activeBiome.missionZones;
    },
    get WINDMILL_POLYGON() {
      return (activeBiome.solidPolygons[0] && activeBiome.solidPolygons[0].points) || [];
    },
    get RIVER_POLYGON() {
      return (activeBiome.waterPolygons[0] && activeBiome.waterPolygons[0].points) || [];
    },
    get BRIDGE_POLYGON() {
      return (activeBiome.bridgePolygons[0] && activeBiome.bridgePolygons[0].points) || [];
    },
    get CRATE_SPOTS() {
      return activeBiome.crateSpots;
    },
    camera,
    setBiome,
    getBiome,
    isWalkable,
    findNearestWalkable,
    findNearestMainlandWalkable,
    pointInIsland,
    pointInBridge,
    resolveMovement,
    findWalkablePath,
    drawAutoRoute,
    drawQuestArrow,
    triggerShake,
    triggerCinematicZoom,
    clearCinematicZoom,
    getCinematicZoomState,
    setCombatCamera,
    clearCombatCamera,
    getCombatCameraState,
    snapCamera,
    updateCamera,
    worldToScreen,
    screenToWorld,
    getScale,
    getCharacterScaleMultiplier,
    getDepthScale,
    drawEntityShadow,
    updateAmbient,
    drawBackground,
    drawBiomeToy,
    drawSessionTint,
    drawMissionZones,
    getLastSignpostRects: () => lastSignpostRects,
    getLastPadLabelRects: () => lastPadLabelRects,
    drawForegroundAmbient,
    drawDebugOverlay,
  };
})();
