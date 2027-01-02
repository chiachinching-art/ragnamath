/* ============================================================================
   js/entitiesCosmetics.js — Split-Layer Canvas Cosmetics & Shop Preview
   Part of StarlightEntities (loaded after js/entitiesData.js)
   ============================================================================ */
(function () {
  'use strict';

  const parts = (window._StarlightEntitiesParts = window._StarlightEntitiesParts || {});
  const data = parts.data;

  function getHeroCosmeticSpread(classId, isPreview) {
    const base = {
      knight: { wingSpanMul: 1.06, capeFlare: 4, capeScale: 1.04, shieldX: 0.16, shieldY: -0.27, shieldScale: 0.92 },
      silk_ranger: { wingSpanMul: 1.28, capeFlare: 14, capeScale: 1.12, shieldX: 0.17, shieldY: -0.27, shieldScale: 0.88 },
      astral_mystic: { wingSpanMul: 1.32, capeFlare: 16, capeScale: 1.16, shieldX: 0.18, shieldY: -0.26, shieldScale: 0.88 },
      sunstone_artificer: { wingSpanMul: 1.22, capeFlare: 12, capeScale: 1.10, shieldX: 0.16, shieldY: -0.27, shieldScale: 0.90 },
      jade_brawler: { wingSpanMul: 1.30, capeFlare: 15, capeScale: 1.14, shieldX: 0.18, shieldY: -0.26, shieldScale: 0.90 },
    }[classId] || { wingSpanMul: 1.06, capeFlare: 4, capeScale: 1.04, shieldX: 0.16, shieldY: -0.27, shieldScale: 0.92 };
    if (!isPreview) return base;
    return {
      wingSpanMul: base.wingSpanMul * 1.08,
      capeFlare: base.capeFlare + 5,
      capeScale: base.capeScale * 1.04,
      shieldX: base.shieldX,
      shieldY: base.shieldY,
      shieldScale: base.shieldScale * 0.92,
    };
  }

  function drawWingLayer(ctx, x, y, size, scale, facing, rot, time, moving, wingVis, layer, spread) {
    if (!wingVis || !wingVis.style || wingVis.style === 'none') return;
    const sp = spread || {};
    const flapFreq = moving ? 10.5 : 4.6;
    const flapWave = Math.sin(time * flapFreq + (layer === 'back' ? 0.25 : 0));
    const flapAngle = flapWave * (moving ? 0.36 : 0.2);
    const foldScale = 0.84 + 0.16 * Math.cos(time * flapFreq);

    const primary = wingVis.rainbow
      ? `hsl(${Math.floor((time * 130 + (layer === 'back' ? 60 : 0)) % 360)}, 88%, 74%)`
      : wingVis.primary || '#fffdf5';
    const secondary = wingVis.rainbow
      ? `hsl(${Math.floor((time * 130 + 140) % 360)}, 92%, 68%)`
      : wingVis.secondary || '#ffe699';
    const outline = wingVis.outline || '#593622';

    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    // Keep wing roots anchored snugly to hero's shoulder blades; flare span outward so both wings stay clearly visible
    const ax = layer === 'back' ? size * 0.04 : -size * 0.06;
    const ay = -size * 0.50;
    ctx.translate(ax, ay);
    if (layer === 'back') {
      ctx.scale(-0.84, 0.88);
      ctx.rotate(-0.14 - flapAngle * 0.85);
    } else {
      ctx.rotate(0.14 + flapAngle);
      ctx.scale(foldScale * 0.96, 0.96);
    }

    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.8, 2.2 * scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const span = size * 0.54 * (sp.wingSpanMul || 1);
    const grad = ctx.createLinearGradient(0, -span * 0.6, -span, span * 0.3);
    grad.addColorStop(0, primary);
    grad.addColorStop(1, secondary);

    if (wingVis.style === 'fairy') {
      ctx.globalAlpha = layer === 'back' ? 0.72 : 0.84;
      ctx.fillStyle = grad;
      // Upper butterfly petal
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-span * 0.35, -span * 0.95, -span * 1.15, -span * 0.82, -span * 0.92, -span * 0.12);
      ctx.quadraticCurveTo(-span * 0.5, span * 0.08, 0, 2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower fairy petal
      ctx.beginPath();
      ctx.moveTo(0, 2 * scale);
      ctx.bezierCurveTo(-span * 0.4, span * 0.05, -span * 0.88, span * 0.48, -span * 0.46, span * 0.62);
      ctx.quadraticCurveTo(-span * 0.15, span * 0.52, 0, 6 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Iridescent wing veins
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      ctx.moveTo(-4 * scale, -2 * scale);
      ctx.quadraticCurveTo(-span * 0.42, -span * 0.35, -span * 0.75, -span * 0.4);
      ctx.moveTo(-4 * scale, 2 * scale);
      ctx.quadraticCurveTo(-span * 0.35, span * 0.25, -span * 0.48, span * 0.45);
      ctx.stroke();
    } else if (wingVis.style === 'dragon') {
      ctx.globalAlpha = layer === 'back' ? 0.88 : 0.98;
      // Membrane
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-span * 0.45, -span * 0.78, -span * 0.98, -span * 0.55);
      ctx.quadraticCurveTo(-span * 0.72, -span * 0.18, -span * 0.88, span * 0.06);
      ctx.quadraticCurveTo(-span * 0.58, -span * 0.06, -span * 0.56, span * 0.34);
      ctx.quadraticCurveTo(-span * 0.32, span * 0.08, 0, 8 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Wing bone struts
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(1.6, 2 * scale);
      ctx.beginPath();
      ctx.moveTo(-span * 0.35, -span * 0.42);
      ctx.lineTo(-span * 0.84, span * 0.02);
      ctx.moveTo(-span * 0.3, -span * 0.3);
      ctx.lineTo(-span * 0.54, span * 0.3);
      ctx.stroke();
    } else {
      // Soft layered feathered Angel / Pegasus wings
      ctx.globalAlpha = layer === 'back' ? 0.88 : 0.98;
      ctx.fillStyle = grad;
      // 3 overlapping storybook feathers
      const feathers = [
        { len: 1.0, ang: -0.35, w: 0.25 },
        { len: 0.84, ang: 0.02, w: 0.23 },
        { len: 0.64, ang: 0.38, w: 0.21 },
      ];
      feathers.forEach((f) => {
        ctx.save();
        ctx.rotate(f.ang);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-span * f.len * 0.5, -span * f.w, -span * f.len, 0);
        ctx.quadraticCurveTo(-span * f.len * 0.5, span * f.w, 0, 4 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }
    ctx.restore();
  }

  function drawCapeVisual(ctx, x, y, scale, facing, time, moving, capeVis, spread) {
    if (!capeVis || (!capeVis.color && !capeVis.rainbow)) return;
    const sp = spread || {};
    const cScale = scale * (sp.capeScale || 1);
    const flare = (sp.capeFlare || 0) * scale;
    const wave1 = Math.sin(time * (moving ? 11 : 4.2)) * (moving ? 7 : 3.5) * cScale;
    const wave2 = Math.sin(time * (moving ? 11 : 4.2) - 1.1) * (moving ? 10 : 5) * cScale;
    const baseHue = Math.floor((time * 130) % 360);
    const capeTop = capeVis.rainbow ? `hsl(${baseHue}, 84%, 64%)` : capeVis.innerColor || capeVis.color;
    const capeBot = capeVis.rainbow ? `hsl(${(baseHue + 70) % 360}, 86%, 54%)` : capeVis.color;

    ctx.save();
    // Subtle soft ground aura glow
    ctx.strokeStyle = capeBot;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2.0 * scale;
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * scale, 26 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Keep cape neck pinned snugly to hero's shoulder; flare only the flowing body & hem wider behind wide sprites
    ctx.translate(x, y);
    const tipX = -facing * (42 * cScale + flare);
    const midX1 = -facing * (20 * cScale + flare * 0.45);
    const midX2 = -facing * (34 * cScale + flare * 0.85);
    const grad = ctx.createLinearGradient(-facing * 6 * scale, -48 * scale, tipX, -10 * cScale);
    grad.addColorStop(0, capeTop);
    grad.addColorStop(0.65, capeBot);
    grad.addColorStop(1, capeBot);

    // Organic cloth wave tucked behind hero with warm storybook brown ink outline
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.6, 2.0 * scale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-facing * 5 * scale, -48 * scale);
    ctx.bezierCurveTo(
      midX1,
      -42 * cScale + wave1 * 0.35,
      midX2,
      -28 * cScale + wave1 * 0.85,
      tipX,
      -12 * cScale + wave2 * 0.85
    );
    ctx.quadraticCurveTo(
      -facing * (26 * cScale + flare * 0.55),
      -5 * cScale + wave1 * 0.6,
      -facing * 7 * scale,
      -14 * scale
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft painterly shading fold
    ctx.fillStyle = 'rgba(40, 18, 8, 0.14)';
    ctx.beginPath();
    ctx.moveTo(-facing * 9 * scale, -42 * scale);
    ctx.quadraticCurveTo(-facing * (24 * cScale + flare * 0.5), -26 * cScale + wave1 * 0.55, -facing * (31 * cScale + flare * 0.72), -10 * cScale + wave2 * 0.65);
    ctx.quadraticCurveTo(-facing * (19 * cScale + flare * 0.3), -13 * cScale, -facing * 9 * scale, -18 * scale);
    ctx.closePath();
    ctx.fill();

    // Soft gold/crystal embroidered hem
    if (capeVis.trim) {
      ctx.strokeStyle = capeVis.trim;
      ctx.lineWidth = 2.2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-facing * (40 * cScale + flare * 0.94), -13 * cScale + wave2 * 0.85);
      ctx.quadraticCurveTo(-facing * (26 * cScale + flare * 0.55), -7 * cScale + wave1 * 0.6, -facing * 9 * scale, -15 * scale);
      ctx.stroke();
    }

    // Distinct cape cloth pattern (stars, snow, royal chevron)
    if (capeVis.pattern === 'stars') {
      const tw = 0.65 + 0.35 * Math.sin(time * 5.2);
      ctx.fillStyle = capeVis.trim || '#fff080';
      ctx.globalAlpha = tw;
      [
        { px: -facing * (24 * cScale + flare * 0.52), py: -28 * cScale + wave1 * 0.5, r: 3.1 * scale },
        { px: -facing * (32 * cScale + flare * 0.75), py: -18 * cScale + wave2 * 0.6, r: 2.3 * scale },
      ].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s.px, s.py - s.r);
        ctx.lineTo(s.px + s.r * 0.38, s.py);
        ctx.lineTo(s.px, s.py + s.r);
        ctx.lineTo(s.px - s.r * 0.38, s.py);
        ctx.closePath();
        ctx.fill();
      });
    } else if (capeVis.pattern === 'snow') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2 * scale;
      ctx.globalAlpha = 0.85;
      const sx = -facing * (27 * cScale + flare * 0.6);
      const sy = -24 * cScale + wave1 * 0.55;
      const r = 3.2 * scale;
      ctx.beginPath();
      ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy);
      ctx.moveTo(sx, sy - r); ctx.lineTo(sx, sy + r);
      ctx.moveTo(sx - r * 0.7, sy - r * 0.7); ctx.lineTo(sx + r * 0.7, sy + r * 0.7);
      ctx.moveTo(sx + r * 0.7, sy - r * 0.7); ctx.lineTo(sx - r * 0.7, sy + r * 0.7);
      ctx.stroke();
    } else if (capeVis.pattern === 'royal') {
      ctx.strokeStyle = capeVis.trim || '#ffe97a';
      ctx.lineWidth = 1.8 * scale;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(-facing * (16 * cScale + flare * 0.32), -34 * cScale + wave1 * 0.35);
      ctx.lineTo(-facing * (26 * cScale + flare * 0.58), -25 * cScale + wave1 * 0.55);
      ctx.lineTo(-facing * (35 * cScale + flare * 0.8), -20 * cScale + wave2 * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCapeFrontClasp(ctx, x, y, size, scale, facing, rot, capeVis) {
    if (!capeVis || (!capeVis.color && !capeVis.rainbow)) return;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);
    const cx = -size * 0.11;
    const cy = -size * 0.38;
    ctx.fillStyle = capeVis.clasp || '#ffd859';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.1, 1.4 * scale);
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(cx - 0.6 * scale, cy - 0.6 * scale, 0.7 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function computeHeroAttackMotion(timer, duration, comboStep = 1, chained = false) {
    const dur = Math.max(0.25, Number(duration) || (data && data.HERO_ATTACK_POSE_DURATION) || 0.62);
    if (!timer || timer <= 0) {
      return { active: false, useAtkPose: false, lungePx: 0, hopZ: 0, rot: 0, scaleX: 1, scaleY: 1, progress: 0, ghostAlpha: 0 };
    }
    const rawP = Math.max(0, Math.min(1, 1 - timer / dur));
    const step = Math.max(1, Math.min(3, Number(comboStep) || 1));
    // Rapid-tap chaining skips the backward wind-up coil so combos flow forward smoothly
    const p = chained ? 0.16 + rawP * 0.84 : rawP;
    const peakLunge = step === 3 ? 26 : step === 2 ? 22 : 18;
    const peakHopZ = step === 3 ? 0.044 : step === 2 ? 0.032 : 0.008;
    const rotSwing = step === 3 ? 0.24 : step === 2 ? 0.22 : 0.15;
    const scaleBoost = step === 3 ? 0.11 : step === 2 ? 0.08 : 0.06;

    // Beat 1 (0.00..0.16): immediate attack/cast pose coil-back so hero action clearly precedes VFX!
    if (p < 0.16) {
      const u = p / 0.16;
      const ease = Math.sin(u * Math.PI * 0.5);
      return {
        active: true,
        useAtkPose: true,
        lungePx: -3.5 * ease,
        hopZ: 0,
        rot: -0.14 * ease,
        scaleX: 1 - 0.06 * ease,
        scaleY: 1 + 0.06 * ease,
        progress: p,
        ghostAlpha: 0,
      };
    }
    // Beat 2 (0.16..0.54): dynamic ease-out forward strike lunge + combo hop into _atk.webp pose
    if (p < 0.54) {
      const u = (p - 0.16) / 0.38;
      const ease = 1 - Math.pow(1 - u, 3);
      const pop = Math.sin(u * Math.PI);
      const hopArc = Math.sin(Math.min(1, u * 1.05) * Math.PI);
      const startLunge = chained ? 4 : -4;
      const rotVal = step === 2
        ? (-0.18 + (0.18 + rotSwing) * ease)
        : (-0.14 + (0.14 + rotSwing) * ease);
      return {
        active: true,
        useAtkPose: true,
        lungePx: startLunge + (peakLunge - startLunge) * ease,
        hopZ: peakHopZ * hopArc,
        rot: rotVal,
        scaleX: 1 + scaleBoost * pop,
        scaleY: 1 - (scaleBoost * 0.45) * pop + (step >= 2 ? 0.05 * hopArc : 0),
        progress: p,
        ghostAlpha: step >= 2 ? (step === 3 ? 0.42 : 0.34) * pop : 0,
      };
    }
    // Beat 3 (0.54..1.00): readable follow-through hold, then smooth return to neutral
    const u = (p - 0.54) / 0.46;
    const holdFade = u < 0.32 ? 1 : Math.cos(((u - 0.32) / 0.68) * Math.PI * 0.5);
    const tailHop = u < 0.35 ? peakHopZ * 0.25 * (1 - u / 0.35) : 0;
    return {
      active: true,
      useAtkPose: true,
      lungePx: peakLunge * holdFade,
      hopZ: tailHop,
      rot: rotSwing * 0.85 * holdFade,
      scaleX: 1 + 0.025 * holdFade,
      scaleY: 1,
      progress: p,
      ghostAlpha: step >= 2 ? 0.14 * Math.max(0, 1 - u * 2.2) : 0,
    };
  }

  function drawHeroAttackWeaponAura(ctx, x, y, size, scale, facing, rot, time, swordVis, classId) {
    if (!swordVis || !swordVis.bladeColor) return;
    const clsId = classId || 'knight';
    const hue = Math.floor((time * 240) % 360);
    const primary = swordVis.rainbow ? `hsl(${hue}, 94%, 60%)` : swordVis.bladeColor;
    const edge = swordVis.rainbow ? `hsl(${(hue + 110) % 360}, 96%, 72%)` : swordVis.edgeColor || '#ffffff';
    const gemCol = swordVis.gemColor || '#fff6b8';
    const pulse = 0.5 + 0.5 * Math.sin(time * 16);

    // Hand/weapon focal point on each class's _atk.webp pose (relative to hero feet)
    const tipOffsets = {
      knight: { ox: 0.34, oy: -0.49, r: 0.16, arc: true },
      silk_ranger: { ox: 0.36, oy: -0.53, r: 0.15, arc: false },
      astral_mystic: { ox: 0.33, oy: -0.45, r: 0.16, arc: false },
      sunstone_artificer: { ox: 0.28, oy: -0.57, r: 0.16, arc: false },
      jade_brawler: { ox: 0.36, oy: -0.45, r: 0.17, arc: false },
    };
    const spec = tipOffsets[clsId] || tipOffsets.knight;

    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    const ax = size * spec.ox;
    const ay = size * spec.oy;
    const r = size * spec.r * (0.94 + pulse * 0.14);

    // Crisp storybook elemental ring/crest around the attacking weapon/hand
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (spec.arc) {
      // Sweeping elemental blade aura along the sword swing
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(5.2, 6.2 * scale);
      ctx.beginPath();
      ctx.arc(ax - r * 0.35, ay + r * 0.12, r * 1.15, -Math.PI * 0.62, Math.PI * 0.28);
      ctx.stroke();

      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(3.2, 4.0 * scale);
      ctx.stroke();

      ctx.strokeStyle = edge;
      ctx.lineWidth = Math.max(1.4, 1.8 * scale);
      ctx.stroke();
    } else {
      // Elemental burst ring around gauntlet/orb/ribbon/hammer hand
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(4.4, 5.2 * scale);
      ctx.beginPath();
      ctx.arc(ax, ay, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(2.6, 3.2 * scale);
      ctx.stroke();

      ctx.strokeStyle = edge;
      ctx.lineWidth = Math.max(1.1, 1.4 * scale);
      ctx.beginPath();
      ctx.arc(ax, ay, r * 0.50, -0.4, Math.PI * 1.35);
      ctx.stroke();
    }

    // 4-point elemental weapon star crest + orbiting spark dots
    const starR = (5.2 + pulse * 1.6) * scale;
    ctx.fillStyle = gemCol;
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.2, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(ax, ay - starR);
    ctx.lineTo(ax + starR * 0.42, ay - starR * 0.25);
    ctx.lineTo(ax + starR, ay);
    ctx.lineTo(ax + starR * 0.42, ay + starR * 0.25);
    ctx.lineTo(ax, ay + starR);
    ctx.lineTo(ax - starR * 0.42, ay + starR * 0.25);
    ctx.lineTo(ax - starR, ay);
    ctx.lineTo(ax - starR * 0.42, ay - starR * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const ang = time * 8 + i * ((Math.PI * 2) / 3);
      const sx = ax + Math.cos(ang) * r * 0.95;
      const sy = ay + Math.sin(ang) * r * 0.75;
      ctx.fillStyle = i % 2 === 0 ? primary : edge;
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(1.0, 1.2 * scale);
      ctx.beginPath();
      ctx.arc(sx, sy, (2.2 + (i === 0 ? 0.8 : 0)) * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawHeroWeaponOverlay(ctx, x, y, size, scale, facing, rot, time, swordVis, classId) {
    if (!swordVis || !swordVis.bladeColor) return;
    const clsId = classId || 'knight';
    if (clsId === 'knight') {
      drawSwordOverlay(ctx, x, y, size, scale, facing, rot, time, swordVis);
      return;
    }

    const pulse = 0.5 + 0.5 * Math.sin(time * 5.2);
    const hue = Math.floor((time * 180) % 360);
    const primary = swordVis.rainbow ? `hsl(${hue}, 92%, 60%)` : swordVis.bladeColor;
    const edge = swordVis.rainbow ? `hsl(${(hue + 110) % 360}, 95%, 68%)` : swordVis.edgeColor || '#ffffff';
    const accent = swordVis.guardColor || '#ffd859';
    const gemCol = swordVis.gemColor || '#ffffff';

    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    if (clsId === 'silk_ranger') {
      // Persistent elemental Star-Silk Ribbon looping across both wrists/hands (matched to hero_silk_ranger.webp)
      const wave = Math.sin(time * 4.4) * 2.2 * scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Crisp storybook dark outline ribbon
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(4.6, 5.8 * scale);
      ctx.beginPath();
      ctx.moveTo(-size * 0.27, -size * 0.34 + wave * 0.5);
      ctx.bezierCurveTo(
        -size * 0.17, -size * 0.28 + wave,
        size * 0.05, -size * 0.36 - wave * 0.6,
        size * 0.24, -size * 0.48 - wave * 0.4
      );
      ctx.quadraticCurveTo(size * 0.35, -size * 0.56 + wave * 0.4, size * 0.31, -size * 0.40);
      ctx.stroke();

      // Vibrant elemental silk body
      const silkGrad = ctx.createLinearGradient(-size * 0.28, -size * 0.32, size * 0.34, -size * 0.54);
      silkGrad.addColorStop(0, primary);
      silkGrad.addColorStop(0.55, edge);
      silkGrad.addColorStop(1, primary);
      ctx.strokeStyle = silkGrad;
      ctx.lineWidth = Math.max(2.6, 3.6 * scale);
      ctx.stroke();

      // Bright inner sheen core
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = Math.max(1.0, 1.3 * scale);
      ctx.stroke();

      // Elemental wrist rings + star clasp at raised hand
      [
        { rx: -size * 0.19, ry: -size * 0.37, r: 4.0 * scale },
        { rx: size * 0.22, ry: -size * 0.45, r: 4.6 * scale },
      ].forEach((b) => {
        ctx.fillStyle = primary;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.1, 1.4 * scale);
        ctx.beginPath();
        ctx.arc(b.rx, b.ry, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = gemCol;
        ctx.beginPath();
        ctx.arc(b.rx, b.ry, b.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      });

      // Shimmering 4-point star knot at silk tip
      const tx = size * 0.31;
      const ty = -size * 0.51 + wave * 0.3;
      const sr = (3.4 + pulse * 0.8) * scale;
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(1.0, 1.2 * scale);
      ctx.beginPath();
      ctx.moveTo(tx, ty - sr);
      ctx.lineTo(tx + sr * 0.42, ty);
      ctx.lineTo(tx, ty + sr);
      ctx.lineTo(tx - sr * 0.42, ty);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (clsId === 'astral_mystic') {
      // Persistent dual elemental Astral Rune Rings floating cleanly outside both open palms (clear of face & torso)
      const palms = [
        { px: -size * 0.30, py: -size * 0.43, r: size * 0.084, dir: -1 },
        { px: size * 0.32, py: -size * 0.47, r: size * 0.092, dir: 1 },
      ];
      palms.forEach((pl, idx) => {
        const bob = Math.sin(time * 4.0 + idx * 1.4) * 0.9 * scale;
        ctx.save();
        ctx.translate(pl.px, pl.py + bob);

        // Soft tinted translucent fill so ring color pops over snow/sky/grass without covering the hero
        ctx.fillStyle = primary;
        ctx.globalAlpha = 0.18 + pulse * 0.08;
        ctx.beginPath();
        ctx.arc(0, 0, pl.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Crisp #4c2b1a framing outline + vivid elemental outer ring
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(2.1, 2.7 * scale);
        ctx.beginPath();
        ctx.arc(0, 0, pl.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = primary;
        ctx.lineWidth = Math.max(1.3, 1.8 * scale);
        ctx.beginPath();
        ctx.arc(0, 0, pl.r, 0, Math.PI * 2);
        ctx.stroke();

        // Gently rotating 6-point inscribed rune polygon
        ctx.strokeStyle = edge;
        ctx.lineWidth = Math.max(1.1, 1.35 * scale);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + time * 1.2 * pl.dir;
          const vx = Math.cos(a) * pl.r * 0.80;
          const vy = Math.sin(a) * pl.r * 0.80;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();

        // Central elemental core orb
        ctx.fillStyle = primary;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.0, 1.25 * scale);
        ctx.beginPath();
        ctx.arc(0, 0, pl.r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = gemCol;
        ctx.beginPath();
        ctx.arc(-pl.r * 0.08, -pl.r * 0.08, pl.r * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else if (clsId === 'sunstone_artificer') {
      // Persistent elemental crystal gauntlet plates & glowing solar cores over both gauntlets (matched to hero_sunstone_artificer.webp)
      const gauntlets = [
        { gx: -size * 0.16, gy: -size * 0.35, tilt: -0.22, s: 1.0 },
        { gx: size * 0.19, gy: -size * 0.35, tilt: 0.25, s: 0.94 },
      ];
      gauntlets.forEach((g) => {
        ctx.save();
        ctx.translate(g.gx, g.gy);
        ctx.rotate(g.tilt);
        const pw = 8.4 * scale * g.s;
        const ph = 11.2 * scale * g.s;

        const gGrad = ctx.createLinearGradient(-pw, -ph, pw, ph);
        gGrad.addColorStop(0, edge);
        gGrad.addColorStop(0.45, primary);
        gGrad.addColorStop(1, accent);

        // Faceted elemental gauntlet armor shell
        ctx.fillStyle = gGrad;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.4, 1.8 * scale);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -ph);
        ctx.lineTo(pw, -ph * 0.32);
        ctx.lineTo(pw * 0.82, ph * 0.72);
        ctx.lineTo(0, ph);
        ctx.lineTo(-pw * 0.82, ph * 0.72);
        ctx.lineTo(-pw, -ph * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing solar core crystal in the center of the gauntlet
        ctx.fillStyle = gemCol;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.0, 1.2 * scale);
        ctx.beginPath();
        ctx.moveTo(0, -ph * 0.46);
        ctx.lineTo(pw * 0.44, 0);
        ctx.lineTo(0, ph * 0.46);
        ctx.lineTo(-pw * 0.44, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Specular highlight dot
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.75 + pulse * 0.25;
        ctx.beginPath();
        ctx.arc(-pw * 0.12, -ph * 0.14, 1.3 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else if (clsId === 'jade_brawler') {
      // Persistent chunky faceted elemental crystal knuckles & spikes over both Crystal Fists (matched to hero_jade_brawler.webp)
      const fists = [
        { fx: -size * 0.22, fy: -size * 0.31, tilt: -0.18, s: 1.04 },
        { fx: size * 0.22, fy: -size * 0.31, tilt: 0.22, s: 0.96 },
      ];
      fists.forEach((f) => {
        ctx.save();
        ctx.translate(f.fx, f.fy);
        ctx.rotate(f.tilt);
        const fw = 9.2 * scale * f.s;
        const fh = 10.6 * scale * f.s;

        const fGrad = ctx.createLinearGradient(-fw, -fh, fw, fh);
        fGrad.addColorStop(0, edge);
        fGrad.addColorStop(0.5, primary);
        fGrad.addColorStop(1, accent);

        // Main jagged crystal knuckle crest
        ctx.fillStyle = fGrad;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.5, 1.9 * scale);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-fw * 0.65, -fh * 0.72);
        ctx.lineTo(0, -fh * 1.15);
        ctx.lineTo(fw * 0.72, -fh * 0.65);
        ctx.lineTo(fw * 0.96, fh * 0.25);
        ctx.lineTo(fw * 0.42, fh * 0.88);
        ctx.lineTo(-fw * 0.42, fh * 0.88);
        ctx.lineTo(-fw * 0.96, fh * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner crystal facet sheen
        ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.beginPath();
        ctx.moveTo(0, -fh * 0.86);
        ctx.lineTo(fw * 0.40, -fh * 0.24);
        ctx.lineTo(0, fh * 0.28);
        ctx.lineTo(-fw * 0.32, -fh * 0.26);
        ctx.closePath();
        ctx.fill();

        // Glowing knuckle core gem
        ctx.fillStyle = gemCol;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.0, 1.2 * scale);
        ctx.beginPath();
        ctx.arc(0, fh * 0.34, 2.5 * scale * f.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    ctx.restore();
  }

  function drawSwordOverlay(ctx, x, y, size, scale, facing, rot, time, swordVis) {
    if (!swordVis || !swordVis.bladeColor) return;
    const pulse = 0.5 + 0.5 * Math.sin(time * 7.0);
    const hue = Math.floor((time * 200) % 360);
    const bladeMain = swordVis.rainbow ? `hsl(${hue}, 92%, 60%)` : swordVis.bladeColor;
    const bladeTip = swordVis.rainbow ? `hsl(${(hue + 110) % 360}, 94%, 64%)` : swordVis.edgeColor || '#ffffff';
    const guardCol = swordVis.guardColor || '#ffd859';
    const gemCol = swordVis.gemColor || '#ffffff';
    const el = swordVis.element || 'classic';

    // Paint a vivid, opaque storybook elemental blade directly over the Hero's silver sword
    // (avoiding 'lighter' additive washout so every sword color looks unmistakably distinct!)
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    const hx = size * 0.21;
    const hy = -size * 0.41;
    ctx.translate(hx, hy);
    ctx.rotate(-0.78);

    const bladeLen = size * (el === 'fire' || el === 'rainbow' ? 0.50 : 0.46);
    const bladeW = size * (el === 'fire' ? 0.13 : 0.115);

    // Subtle colored elemental glow behind the blade
    ctx.save();
    ctx.globalAlpha = 0.28 + pulse * 0.14;
    ctx.fillStyle = bladeMain;
    ctx.beginPath();
    ctx.ellipse(bladeLen * 0.54, 0, bladeLen * 0.54, bladeW * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Opaque vibrant blade gradient + crisp dark storybook outline
    const bladeGrad = ctx.createLinearGradient(0, -bladeW * 0.5, bladeLen, bladeW * 0.5);
    if (swordVis.rainbow) {
      bladeGrad.addColorStop(0, `hsl(${hue}, 92%, 58%)`);
      bladeGrad.addColorStop(0.5, `hsl(${(hue + 90) % 360}, 95%, 62%)`);
      bladeGrad.addColorStop(1, `hsl(${(hue + 190) % 360}, 95%, 65%)`);
    } else {
      bladeGrad.addColorStop(0, bladeMain);
      bladeGrad.addColorStop(0.68, bladeMain);
      bladeGrad.addColorStop(1, bladeTip);
    }

    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.5, 1.9 * scale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (el === 'fire') {
      // Blazing flame-waved greatsword silhouette
      ctx.moveTo(bladeLen * 0.04, -bladeW * 0.42);
      ctx.lineTo(bladeLen * 0.34, -bladeW * 0.62);
      ctx.lineTo(bladeLen * 0.54, -bladeW * 0.36);
      ctx.lineTo(bladeLen * 0.78, -bladeW * 0.58);
      ctx.lineTo(bladeLen * 1.04, 0);
      ctx.lineTo(bladeLen * 0.78, bladeW * 0.58);
      ctx.lineTo(bladeLen * 0.54, bladeW * 0.36);
      ctx.lineTo(bladeLen * 0.34, bladeW * 0.62);
      ctx.lineTo(bladeLen * 0.04, bladeW * 0.42);
    } else if (el === 'frost' || el === 'crystal') {
      // Faceted crystal shard blade silhouette
      ctx.moveTo(bladeLen * 0.04, -bladeW * 0.4);
      ctx.lineTo(bladeLen * 0.48, -bladeW * 0.54);
      ctx.lineTo(bladeLen * 0.80, -bladeW * 0.38);
      ctx.lineTo(bladeLen * 1.04, 0);
      ctx.lineTo(bladeLen * 0.80, bladeW * 0.38);
      ctx.lineTo(bladeLen * 0.48, bladeW * 0.54);
      ctx.lineTo(bladeLen * 0.04, bladeW * 0.4);
    } else {
      // Classic hero broadblade silhouette (Meadow Star / Rainbow Starblade)
      ctx.moveTo(bladeLen * 0.04, -bladeW * 0.42);
      ctx.lineTo(bladeLen * 0.78, -bladeW * 0.46);
      ctx.lineTo(bladeLen * 1.02, 0);
      ctx.lineTo(bladeLen * 0.78, bladeW * 0.46);
      ctx.lineTo(bladeLen * 0.04, bladeW * 0.42);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright center fuller highlight ridge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bladeLen * 0.14, 0);
    ctx.lineTo(bladeLen * 0.82, 0);
    ctx.stroke();

    // Colored elemental crossguard bar
    ctx.fillStyle = guardCol;
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.3, 1.6 * scale);
    ctx.beginPath();
    ctx.roundRect(-bladeW * 0.24, -bladeW * 0.92, bladeW * 0.42, bladeW * 1.84, 2.5 * scale);
    ctx.fill();
    ctx.stroke();

    // Glowing rune gem at crossguard
    ctx.fillStyle = gemCol;
    ctx.beginPath();
    ctx.arc(-bladeW * 0.03, 0, bladeW * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Animated elemental sparks dancing off the blade
    ctx.save();
    ctx.globalAlpha = 0.92;
    for (let k = 0; k < 4; k++) {
      const t = (time * 2.1 + k * 0.25) % 1;
      const px = bladeLen * (0.18 + t * 0.82);
      const py = Math.sin(time * 9.0 + k * 2.2) * bladeW * (0.65 + t * 0.45);
      const r = (2.4 * (1 - t * 0.45) + pulse * 0.8) * scale;
      ctx.fillStyle = k % 2 === 0 ? bladeTip : bladeMain;
      ctx.beginPath();
      if (el === 'fire') {
        ctx.arc(px, py, r * 1.05, 0, Math.PI * 2);
      } else {
        ctx.moveTo(px, py - r * 1.3);
        ctx.lineTo(px + r * 0.65, py);
        ctx.lineTo(px, py + r * 1.3);
        ctx.lineTo(px - r * 0.65, py);
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawHeroHatOverlay(ctx, x, y, size, scale, facing, rot, time, hatVis) {
    if (!hatVis || !hatVis.style || hatVis.style === 'none') return;
    // Gentle spring-lag bounce + snug proportional fit right over the hero's hair
    const springBob = Math.sin(time * 5.2) * 0.9 * scale;
    const shimmer = 0.5 + 0.5 * Math.sin(time * 4.5);

    ctx.save();
    ctx.translate(x, y + springBob);
    if (rot) ctx.rotate(rot * 1.08);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    const hx = -size * 0.01;
    const hy = -size * 0.78;
    ctx.translate(hx, hy);
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.7, 2.1 * scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Soft cast shadow onto hair for grounded storybook integration
    ctx.fillStyle = 'rgba(42, 20, 8, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4.5 * scale, 13.5 * scale, 3.6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hatVis.style === 'crown') {
      const goldGrad = ctx.createLinearGradient(0, -14 * scale, 0, 4 * scale);
      goldGrad.addColorStop(0, '#fff4a8');
      goldGrad.addColorStop(0.45, '#ffd23f');
      goldGrad.addColorStop(1, '#d98a18');

      // Curved velvet inner peak
      ctx.fillStyle = '#c22f4d';
      ctx.beginPath();
      ctx.ellipse(0, -2 * scale, 10 * scale, 6 * scale, 0, Math.PI, 0);
      ctx.fill();

      // Snug curved storybook crown
      ctx.fillStyle = goldGrad;
      ctx.beginPath();
      ctx.moveTo(-12.5 * scale, 3 * scale);
      ctx.quadraticCurveTo(0, 6.2 * scale, 12.5 * scale, 3 * scale);
      ctx.lineTo(14.5 * scale, -9.5 * scale);
      ctx.lineTo(6.5 * scale, -3.5 * scale);
      ctx.lineTo(0, -14.5 * scale);
      ctx.lineTo(-6.5 * scale, -3.5 * scale);
      ctx.lineTo(-14.5 * scale, -9.5 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shaded ruby & sapphire gems with white specular dots
      ctx.fillStyle = '#ff3b6b';
      ctx.beginPath();
      ctx.arc(0, -2 * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.9 * scale, -3 * scale, 1.0 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5ce6ff';
      ctx.beginPath();
      ctx.arc(-7.5 * scale, -0.5 * scale, 2.1 * scale, 0, Math.PI * 2);
      ctx.arc(7.5 * scale, -0.5 * scale, 2.1 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Specular twinkle on crown tip
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.45 + shimmer * 0.55;
      const sr = 3.5 * scale;
      ctx.beginPath();
      ctx.moveTo(0, -14.5 * scale - sr);
      ctx.lineTo(sr * 0.4, -14.5 * scale);
      ctx.lineTo(0, -14.5 * scale + sr);
      ctx.lineTo(-sr * 0.4, -14.5 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hatVis.style === 'wizard') {
      const wizGrad = ctx.createLinearGradient(-12 * scale, -26 * scale, 14 * scale, 4 * scale);
      wizGrad.addColorStop(0, '#6a7ae8');
      wizGrad.addColorStop(0.55, '#3b4aa8');
      wizGrad.addColorStop(1, '#222b6e');

      ctx.fillStyle = wizGrad;
      ctx.beginPath();
      ctx.ellipse(0, 3 * scale, 20 * scale, 5.5 * scale, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-13 * scale, 2 * scale);
      ctx.quadraticCurveTo(-7 * scale, -17 * scale, 7 * scale, -27 * scale);
      ctx.quadraticCurveTo(14 * scale, -20 * scale, 12.5 * scale, 2 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd84d';
      ctx.beginPath();
      ctx.moveTo(-12.5 * scale, 0.5 * scale);
      ctx.quadraticCurveTo(0, 4 * scale, 12.2 * scale, 0.5 * scale);
      ctx.lineTo(11.6 * scale, -3.5 * scale);
      ctx.quadraticCurveTo(0, 0, -11.6 * scale, -3.5 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing star emblem
      ctx.fillStyle = '#fff394';
      const sw = 4.2 * scale;
      ctx.beginPath();
      ctx.moveTo(-1 * scale, -12 * scale - sw);
      ctx.lineTo(-1 * scale + sw * 0.5, -12 * scale);
      ctx.lineTo(-1 * scale, -12 * scale + sw);
      ctx.lineTo(-1 * scale - sw * 0.5, -12 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hatVis.style === 'tiara') {
      const iceGrad = ctx.createLinearGradient(0, -16 * scale, 0, 4 * scale);
      iceGrad.addColorStop(0, '#ffffff');
      iceGrad.addColorStop(0.45, '#8ef5ff');
      iceGrad.addColorStop(1, '#309be8');

      ctx.fillStyle = iceGrad;
      ctx.beginPath();
      ctx.moveTo(-14 * scale, 3 * scale);
      ctx.quadraticCurveTo(0, 6 * scale, 14 * scale, 3 * scale);
      ctx.lineTo(11 * scale, -7 * scale);
      ctx.lineTo(4.5 * scale, -1 * scale);
      ctx.lineTo(0, -16 * scale);
      ctx.lineTo(-4.5 * scale, -1 * scale);
      ctx.lineTo(-11 * scale, -7 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -11 * scale);
      ctx.lineTo(3.2 * scale, -4 * scale);
      ctx.lineTo(0, 1.5 * scale);
      ctx.lineTo(-3.2 * scale, -4 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hatVis.style === 'dragon') {
      const hornGrad = ctx.createLinearGradient(0, -18 * scale, 0, 2 * scale);
      hornGrad.addColorStop(0, '#fff4b8');
      hornGrad.addColorStop(0.55, '#ffd059');
      hornGrad.addColorStop(1, '#c96f1e');

      ctx.fillStyle = hornGrad;
      ctx.beginPath();
      ctx.moveTo(-11 * scale, 1 * scale);
      ctx.quadraticCurveTo(-22 * scale, -8 * scale, -16 * scale, -19 * scale);
      ctx.quadraticCurveTo(-10 * scale, -10 * scale, -5 * scale, -1 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(11 * scale, 1 * scale);
      ctx.quadraticCurveTo(22 * scale, -8 * scale, 16 * scale, -19 * scale);
      ctx.quadraticCurveTo(10 * scale, -10 * scale, 5 * scale, -1 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const crestGrad = ctx.createLinearGradient(0, -13 * scale, 0, 5 * scale);
      crestGrad.addColorStop(0, '#ffae42');
      crestGrad.addColorStop(1, '#d9382e');
      ctx.fillStyle = crestGrad;
      ctx.beginPath();
      ctx.moveTo(0, -13 * scale);
      ctx.lineTo(6.5 * scale, 1 * scale);
      ctx.lineTo(0, 5.5 * scale);
      ctx.lineTo(-6.5 * scale, 1 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBootAnkleVisual(ctx, ax, ay, scale, time, bootsVis) {
    if (!bootsVis || !bootsVis.id || bootsVis.id === 'default') return;
    const col = bootsVis.color || '#63d8f2';
    const pulse = 0.5 + 0.5 * Math.sin((time || 0) * 6.4);
    ctx.save();
    ctx.fillStyle = col;
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.2, 1.45 * scale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(ax - 5.0 * scale, ay - 2.6 * scale, 10.0 * scale, 4.4 * scale, 2.2 * scale);
    ctx.fill();
    ctx.stroke();

    // Bright top cuff highlight trim
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.roundRect(ax - 3.6 * scale, ay - 1.9 * scale, 7.2 * scale, 1.3 * scale, 1 * scale);
    ctx.fill();

    // Crisp winged speed feather on heel
    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.moveTo(ax - 4.6 * scale, ay - 0.5 * scale);
    ctx.lineTo(ax - (9.4 + pulse * 1.4) * scale, ay - 3.6 * scale);
    ctx.lineTo(ax - (8.0 + pulse * 1.0) * scale, ay + 1.4 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawHeroBootsOverlay(ctx, x, y, size, scale, facing, rot, time, bootsVis, spriteKey) {
    if (!bootsVis || !bootsVis.id || bootsVis.id === 'default') return;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const key = spriteKey || 'hero_swordsman';
    const rig = HERO_WALK_RIGS[key];
    const anchor = Assets && Assets.getAnchor ? Assets.getAnchor(key) : { cx: 0.5, footY: 0.92 };
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot * 0.4);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    const ankles = rig && rig.ankleL && rig.ankleR
      ? [
          { ax: (rig.ankleL[0] - anchor.cx) * size, ay: (rig.ankleL[1] - anchor.footY) * size },
          { ax: (rig.ankleR[0] - anchor.cx) * size, ay: (rig.ankleR[1] - anchor.footY) * size },
        ]
      : [
          { ax: -size * 0.14, ay: -size * 0.10 },
          { ax: size * 0.08, ay: -size * 0.09 },
        ];
    ankles.forEach((a) => {
      drawBootAnkleVisual(ctx, a.ax, a.ay, scale, time, bootsVis);
    });
    ctx.restore();
  }

  function drawHeroArmourOverlay(ctx, x, y, size, scale, facing, rot, time, armourVis) {
    if (!armourVis || !armourVis.id || armourVis.id === 'default') return;
    const col = armourVis.color || '#58b368';
    const shimmer = 0.55 + 0.45 * Math.sin(time * 4.8);
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.2, 1.5 * scale);

    // Matching tiered shoulder pauldron armor plate (snugly over hero's left shoulder, below chin)
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(-size * 0.13, -size * 0.37, 5.2 * scale, 4.0 * scale, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.14, -size * 0.385, 2.4 * scale, 1.3 * scale, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Snug tunic chest emblem matching equipped armour tier (well below chin/collar)
    const cx = -size * 0.01;
    const cy = -size * 0.31;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5.4 * scale);
    ctx.lineTo(cx + 5.6 * scale, cy - 2.2 * scale);
    ctx.lineTo(cx + 4.6 * scale, cy + 4.0 * scale);
    ctx.lineTo(cx, cy + 6.6 * scale);
    ctx.lineTo(cx - 4.6 * scale, cy + 4.0 * scale);
    ctx.lineTo(cx - 5.6 * scale, cy - 2.2 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 + shimmer * 0.35).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy + 0.3 * scale, 2.0 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeroShieldOverlay(ctx, x, y, size, scale, facing, rot, time, shieldVis, spread) {
    if (!shieldVis || !shieldVis.id || shieldVis.id === 'default') return;
    const sp = spread || {};
    const sScale = scale * (sp.shieldScale || 1);
    const col = shieldVis.color || '#63d8f2';
    const tier = shieldVis.tier || 1;
    const bob = Math.sin(time * 4.0) * 0.9 * scale;
    ctx.save();
    ctx.translate(x, y + bob);
    if (rot) ctx.rotate(rot);
    ctx.scale(facing === -1 ? -1 : 1, 1);

    // Compact storybook kite shield positioned cleanly per hero class so trailing capes stay unobstructed
    const sx = size * (sp.shieldX != null ? sp.shieldX : -0.25);
    const sy = size * (sp.shieldY != null ? sp.shieldY : -0.31);
    ctx.translate(sx, sy);
    ctx.rotate(sx >= 0 ? 0.14 : -0.18);

    ctx.fillStyle = tier >= 5 ? '#ffd447' : tier >= 4 ? '#f2d9ff' : '#ffe999';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(1.4, 1.7 * sScale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -8.8 * sScale);
    ctx.quadraticCurveTo(8.0 * sScale, -7.4 * sScale, 7.6 * sScale, -0.5 * sScale);
    ctx.quadraticCurveTo(6.8 * sScale, 7.0 * sScale, 0, 10.4 * sScale);
    ctx.quadraticCurveTo(-6.8 * sScale, 7.0 * sScale, -7.6 * sScale, -0.5 * sScale);
    ctx.quadraticCurveTo(-8.0 * sScale, -7.4 * sScale, 0, -8.8 * sScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -6.4 * sScale);
    ctx.quadraticCurveTo(5.8 * sScale, -5.4 * sScale, 5.5 * sScale, -0.3 * sScale);
    ctx.quadraticCurveTo(4.9 * sScale, 5.2 * sScale, 0, 7.6 * sScale);
    ctx.quadraticCurveTo(-4.9 * sScale, 5.2 * sScale, -5.5 * sScale, -0.3 * sScale);
    ctx.quadraticCurveTo(-5.8 * sScale, -5.4 * sScale, 0, -6.4 * sScale);
    ctx.closePath();
    ctx.fill();

    // Tier-distinct center emblem
    ctx.fillStyle = '#ffffff';
    if (tier === 1) {
      // Meadow leaf emblem
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * sScale, 2.2 * sScale, 3.6 * sScale, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 2) {
      // Arctic snowflake cross
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4 * sScale;
      ctx.beginPath();
      ctx.moveTo(-3.2 * sScale, 0); ctx.lineTo(3.2 * sScale, 0);
      ctx.moveTo(0, -3.2 * sScale); ctx.lineTo(0, 3.2 * sScale);
      ctx.stroke();
    } else if (tier === 3) {
      // Firefly mushroom cap emblem
      ctx.beginPath();
      ctx.arc(0, -0.6 * sScale, 3.2 * sScale, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-1.1 * sScale, -0.6 * sScale, 2.2 * sScale, 3.0 * sScale);
    } else if (tier >= 5) {
      // Royal dragon star crest
      ctx.fillStyle = '#fff4a8';
      ctx.beginPath();
      ctx.moveTo(0, -4.2 * sScale);
      ctx.lineTo(1.5 * sScale, -1.2 * sScale);
      ctx.lineTo(4.2 * sScale, 0);
      ctx.lineTo(1.5 * sScale, 1.2 * sScale);
      ctx.lineTo(0, 4.2 * sScale);
      ctx.lineTo(-1.5 * sScale, 1.2 * sScale);
      ctx.lineTo(-4.2 * sScale, 0);
      ctx.lineTo(-1.5 * sScale, -1.2 * sScale);
      ctx.closePath();
      ctx.fill();
    } else {
      // Prism crystal diamond
      ctx.beginPath();
      ctx.moveTo(0, -3.6 * sScale);
      ctx.lineTo(2.6 * sScale, 0);
      ctx.lineTo(0, 3.6 * sScale);
      ctx.lineTo(-2.6 * sScale, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPetFriendshipOverlay(ctx, cx, cy, size, scale, time, friendship) {
    if (!friendship || (!friendship.hasGoldenGlow && !friendship.hasCrown)) return;
    ctx.save();
    if (friendship.hasGoldenGlow) {
      const pulse = 1 + Math.sin(time * 4.5) * 0.07;
      ctx.fillStyle = 'rgba(255, 224, 96, 0.20)';
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.56 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 212, 68, 0.86)';
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.50 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (friendship.hasCrown) {
      const bob = Math.sin(time * 4.2) * 1.8 * scale;
      const kx = cx;
      const ky = cy - size * 0.48 + bob;
      const cw = 11 * scale;
      const ch = 8 * scale;
      ctx.fillStyle = '#ffd73b';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2 * scale;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(kx - cw, ky + ch * 0.5);
      ctx.lineTo(kx - cw * 1.05, ky - ch * 0.55);
      ctx.lineTo(kx - cw * 0.35, ky - ch * 0.05);
      ctx.lineTo(kx, ky - ch * 0.85);
      ctx.lineTo(kx + cw * 0.35, ky - ch * 0.05);
      ctx.lineTo(kx + cw * 1.05, ky - ch * 0.55);
      ctx.lineTo(kx + cw, ky + ch * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.arc(kx, ky + ch * 0.08, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOverheadEmoteBubble(ctx, screenX, screenY, scale, emote, time) {
    if (!emote || !emote.emoji || emote.timer <= 0) return;
    const elapsed = Math.max(0, (emote.maxTimer || 2.5) - emote.timer);
    const popScale = elapsed < 0.18
      ? 0.55 + Math.sin((elapsed / 0.18) * (Math.PI * 0.65)) * 0.62
      : 1.0;
    const fadeAlpha = emote.timer < 0.35 ? Math.max(0, emote.timer / 0.35) : 1;
    const floatY = Math.sin((time || 0) * 5.2) * 2.2 * scale;
    const text = String(emote.emoji);
    const isPhrase = !emote.isSticker && text.length > 3;
    let bw = 38 * scale;
    const bh = (isPhrase ? 28 : 30) * scale;
    if (isPhrase) {
      ctx.save();
      ctx.font = `900 ${Math.max(11, Math.round(12.5 * scale))}px "Fredoka", "Nunito", sans-serif`;
      const tw = ctx.measureText ? ctx.measureText(text).width : text.length * 7 * scale;
      ctx.restore();
      bw = Math.max(76 * scale, tw + 20 * scale);
    }
    const bx = screenX;
    const by = screenY + floatY;

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = fadeAlpha;

    // Classic Ragnarok-style comic speech bubble — or shiny golden sticker stamp badge!
    if (emote.isSticker) {
      const r = 21 * scale;
      ctx.fillStyle = '#fff5b8';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ffae19';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3 * scale, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny corner sparkle dots
      ctx.fillStyle = '#ffe84d';
      ctx.beginPath();
      ctx.arc(-r * 0.78, -r * 0.68, 3.2 * scale, 0, Math.PI * 2);
      ctx.arc(r * 0.82, -r * 0.52, 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `${Math.max(19, Math.round(23 * scale))}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emote.emoji, 0, 1 * scale);
      ctx.restore();
      return;
    }

    // Classic Ragnarok-style comic speech bubble with downward pointer tail
    ctx.fillStyle = '#fffef7';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = 2.6 * scale;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 12 * scale);
    ctx.fill();
    ctx.stroke();

    // Pointer tail
    ctx.beginPath();
    ctx.moveTo(-5 * scale, bh * 0.5 - 1.5 * scale);
    ctx.lineTo(0, bh * 0.5 + 7 * scale);
    ctx.lineTo(5 * scale, bh * 0.5 - 1.5 * scale);
    ctx.closePath();
    ctx.fillStyle = '#fffef7';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5 * scale, bh * 0.5 - 0.5 * scale);
    ctx.lineTo(0, bh * 0.5 + 7 * scale);
    ctx.lineTo(5 * scale, bh * 0.5 - 0.5 * scale);
    ctx.stroke();

    if (isPhrase) {
      ctx.font = `900 ${Math.max(11, Math.round(12.5 * scale))}px "Fredoka", "Nunito", sans-serif`;
      ctx.fillStyle = '#4c2b1a';
    } else {
      ctx.font = `${Math.max(15, Math.round(18 * scale))}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1 * scale);
    ctx.restore();
  }

  function drawLuckyCharmMedallion(ctx, cx, cy, scale, time, cardInfo) {
    if (!cardInfo || !cardInfo.monster) return;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const spriteKey = cardInfo.monster.sprite;
    if (spriteKey && Assets && !Assets.get(spriteKey) && Assets.loadKeys) {
      Assets.loadKeys([spriteKey]);
    }
    const img = spriteKey && Assets ? Assets.get(spriteKey) : null;
    const bob = Math.sin((time || 0) * 3.8 + 0.9) * 2.4 * scale;
    const mx = cx;
    const my = cy + bob;
    const r = Math.max(9, Math.min(12.5, 10.5 * scale)); // ~18-22px diameter

    ctx.save();
    // Subtle outer glow
    if (cardInfo.shiny) {
      const hue = Math.floor(((time || 0) * 210) % 360);
      ctx.fillStyle = `hsla(${hue}, 95%, 70%, 0.34)`;
      ctx.beginPath();
      ctx.arc(mx, my, r + 3.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 224, 92, 0.25)';
      ctx.beginPath();
      ctx.arc(mx, my, r + 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Storybook outline + gold/rainbow-prism rim
    ctx.fillStyle = '#fff9df';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = Math.max(2.2, 2.6 * scale);
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const rimColor = cardInfo.shiny
      ? `hsl(${Math.floor(((time || 0) * 240) % 360)}, 95%, 62%)`
      : '#ffd542';
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = Math.max(1.8, 2.1 * scale);
    ctx.beginPath();
    ctx.arc(mx, my, r - 1.2 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Clipped monster sprite inside the circular medallion
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(4, r - 2.2 * scale), 0, Math.PI * 2);
    ctx.clip();
    if (img) {
      const s = r * 1.95;
      ctx.drawImage(img, mx - s * 0.5, my - s * 0.48, s, s);
    } else {
      ctx.font = `${Math.round(r * 1.1)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍀', mx, my + 0.5);
    }
    ctx.restore();

    // Boss card: tiny crown glint on top of the medallion
    if (cardInfo.monster.isBoss) {
      ctx.font = `${Math.max(8, Math.round(10 * scale))}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👑', mx, my - r - 2.2 * scale);
    }

    // Shiny card: tiny orbiting sparkle glint
    if (cardInfo.shiny) {
      const ang = (time || 0) * 4.2;
      const sx = mx + Math.cos(ang) * (r + 1.5 * scale);
      const sy = my + Math.sin(ang) * (r + 1.5 * scale);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPetAuraOverlay(ctx, cx, cy, size, scale, time, sparkySkin, sparkySkinId) {
    if (!sparkySkin || !sparkySkin.auraColor || !sparkySkinId || sparkySkinId === 'default') return;
    const pulse = 1 + Math.sin(time * 5.2) * 0.08;
    ctx.save();
    ctx.fillStyle = sparkySkin.auraColor;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.56 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = sparkySkin.sparkleColor || sparkySkin.auraColor;
    ctx.lineWidth = 3.2 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.54 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    if (sparkySkinId === 'sparky_snow') {
      // Soft icy snowflake accents around pet (never covers pet body)
      ctx.font = `${Math.max(12, Math.round(16 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('❄️', cx + size * 0.38, cy - size * 0.34);
      ctx.font = `${Math.max(10, Math.round(12 * scale))}px sans-serif`;
      ctx.fillText('❄️', cx - size * 0.4, cy + size * 0.22);
    } else if (sparkySkinId === 'sparky_golden') {
      ctx.font = `${Math.max(15, Math.round(20 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('👑', cx, cy - size * 0.48 + Math.sin(time * 4) * 2 * scale);
    } else if (sparkySkinId === 'sparky_cosmic') {
      ctx.strokeStyle = '#e8a8ff';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.ellipse(cx, cy, size * 0.68, size * 0.24, -0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = `${Math.max(13, Math.round(17 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('🪐', cx + size * 0.42, cy - size * 0.32);
    }
    ctx.restore();
  }

  function drawShopPreview(ctx, width, height, time, testSwingTimer, equipBurst) {
    if (!ctx) return;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    ctx.clearRect(0, 0, width, height);

    // Cozy sunny meadow dress-up pedestal background
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#bfe8ff');
    bg.addColorStop(0.62, '#e6f7d4');
    bg.addColorStop(1, '#79bf59');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Soft wooden/grass stage ovals
    ctx.fillStyle = 'rgba(42, 84, 34, 0.22)';
    ctx.beginPath();
    ctx.ellipse(width * 0.36, height * 0.84, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(width * 0.72, height * 0.82, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const shopVis =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals()
        : null;
    const activeHeroCls = data.getActiveHeroClass();
    const previewSpread = getHeroCosmeticSpread(activeHeroCls.id, true);
    const scale = 1.28;
    const heroX = width * 0.36;
    const heroY = height * 0.83;
    const heroSize = 98;
    const bob = Math.sin(time * 3.4) * 3;
    const previewDur = 0.78;
    const atkDur = (data && data.HERO_ATTACK_POSE_DURATION) || 0.62;
    const swingU = testSwingTimer > 0 ? Math.min(1, testSwingTimer / previewDur) : 0;
    const atkTimer = testSwingTimer > (previewDur - atkDur) ? testSwingTimer - (previewDur - atkDur) : 0;
    const previewMotion = computeHeroAttackMotion(atkTimer, atkDur);
    const useAtkPose = previewMotion.useAtkPose;
    const drawHeroX = heroX + previewMotion.lungePx;
    const rot = previewMotion.active ? previewMotion.rot : Math.sin(time * 2.2) * 0.03;

    // 0. Equipped Magical Footstep Trail preview drift behind Hero
    const activeTrailId =
      typeof window !== 'undefined' && window.StarlightStorage
        ? (window.StarlightStorage.getSave().hero || {}).equippedTrail
        : null;
    if (activeTrailId) {
      for (let k = 0; k < 4; k++) {
        const phase = (time * 1.3 + k * 0.25) % 1;
        const tx = drawHeroX - 18 - phase * 62;
        const ty = heroY - 12 - Math.sin(phase * Math.PI) * 18 + (k % 2 === 0 ? -5 : 5);
        drawSingleTrailMotif(ctx, tx, ty, activeTrailId, 1 - phase, time + k, 0.9);
      }
    }

    // 1. Both Wings + Equipped Cape cleanly BEHIND Hero with per-class spread (never occluded by sprite or shield)
    if (shopVis && shopVis.wing) {
      drawWingLayer(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, true, shopVis.wing, 'back', previewSpread);
      drawWingLayer(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, true, shopVis.wing, 'front', previewSpread);
    }
    if (shopVis && shopVis.cape) {
      drawCapeVisual(ctx, drawHeroX, heroY - bob, scale, 1, time, true, shopVis.cape, previewSpread);
    }

    // 2. Active Hero Sprite (swaps to _atk pose during Test Swing!)
    const heroKey = useAtkPose ? data.getActiveHeroAttackSpriteKey() : data.getActiveHeroSpriteKey();
    const heroImg = Assets && (Assets.get(heroKey) || Assets.get('hero_swordsman'));
    if (heroImg) {
      const anc = Assets.getAnchor(heroKey);
      ctx.save();
      ctx.translate(drawHeroX, heroY - bob);
      ctx.rotate(rot);
      ctx.drawImage(heroImg, -heroSize * anc.cx, -heroSize * anc.footY, heroSize, heroSize);
      ctx.restore();
    }

    // 2b. Subtle Cape Shoulder Clasp
    if (shopVis && shopVis.cape) {
      drawCapeFrontClasp(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, shopVis.cape);
    }

    // 3. Equipped Battle Gear (keep armour, boots, shield & weapon elemental aura visible during _atk frames!)
    if (shopVis && shopVis.armour) {
      drawHeroArmourOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.armour);
    }
    if (shopVis && shopVis.boots) {
      drawHeroBootsOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.boots, activeHeroCls.sprite);
    }
    if (shopVis && shopVis.shield) {
      const atkPreviewSpread = useAtkPose
        ? Object.assign({}, previewSpread, { shieldX: (previewSpread.shieldX != null ? previewSpread.shieldX : -0.25) - 0.04, shieldY: (previewSpread.shieldY != null ? previewSpread.shieldY : -0.31) + 0.02 })
        : previewSpread;
      drawHeroShieldOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.shield, atkPreviewSpread);
    }
    if (shopVis && shopVis.equipped && shopVis.equipped.sword !== 'default' && shopVis.sword) {
      if (useAtkPose) {
        drawHeroAttackWeaponAura(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.sword, activeHeroCls.id);
      } else {
        drawHeroWeaponOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.sword, activeHeroCls.id);
      }
    }

    // 4. Equipped Hat / Crown
    if (shopVis && shopVis.hat) {
      drawHeroHatOverlay(ctx, drawHeroX, heroY - bob, heroSize, scale, 1, rot, time, shopVis.hat);
    }

    // 4b. Floating Lucky Charm Medallion (upper-left shoulder, opposite Sparky on the right!)
    const eqCardPreview = data.getEquippedCardInfo();
    if (eqCardPreview) {
      drawLuckyCharmMedallion(
        ctx,
        drawHeroX - heroSize * 0.44,
        heroY - bob - heroSize * 0.78,
        0.95,
        time,
        eqCardPreview
      );
    }

    // 5. Class-Specific Test Swing VFX originating directly from raised hand/gauntlet/weapon tip!
    const vfxStartProgress = 0.12;
    const rawPreviewP = 1 - swingU;
    if (swingU > 0 && rawPreviewP >= vfxStartProgress) {
      const sw = (shopVis && shopVis.sword) || {};
      const hasTierTint = !!(shopVis && shopVis.equipped && shopVis.equipped.sword && shopVis.equipped.sword !== 'default');
      const tierCol = sw.rainbow
        ? `hsl(${Math.floor((time * 360) % 360)}, 95%, 64%)`
        : hasTierTint
        ? sw.slashColor || sw.sparkle || '#fff8c7'
        : null;
      const coreCol = sw.coreColor || '#ffffff';
      const p = Math.max(0, Math.min(1, (rawPreviewP - vfxStartProgress) / (1 - vfxStartProgress))); // 0 -> 1 animation progress
      const alpha = Math.sin(p * Math.PI);
      const previewTip = {
        knight: { ox: 32, oy: -48 },
        silk_ranger: { ox: 36, oy: -54 },
        astral_mystic: { ox: 34, oy: -44 },
        sunstone_artificer: { ox: 28, oy: -58 },
        jade_brawler: { ox: 38, oy: -46 },
      }[activeHeroCls.id] || { ox: 30, oy: -48 };
      const sx = drawHeroX + previewTip.ox;
      const sy = heroY - bob + previewTip.oy;
      const tx = drawHeroX + 94;
      const ty = heroY - bob - 48;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (activeHeroCls.id === 'silk_ranger') {
        // Star-silk ribbon whip S-curve tinted by equipped weapon tier
        const whipCol = tierCol || '#f272ad';
        const wave = Math.sin(p * Math.PI * 2.2) * 22;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = 13 * (1 - p * 0.25);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + 22, sy - wave, sx + 48, sy + wave, tx, ty - 6);
        ctx.stroke();
        ctx.strokeStyle = whipCol;
        ctx.lineWidth = 9 * (1 - p * 0.25);
        ctx.stroke();
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 3.5;
        ctx.stroke();
        // Silk star-sparkle tip
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(tx, ty - 6, 6 * (1 - p * 0.35), 0, Math.PI * 2);
        ctx.fill();
      } else if (activeHeroCls.id === 'astral_mystic') {
        // Golden rune circle & luminous star burst tinted by equipped weapon tier
        const runeCol = tierCol || '#ffd94d';
        const rx = heroX + 66;
        const ry = heroY - 50;
        const r = 20 + p * 18;
        ctx.strokeStyle = runeCol;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + p * 2.6;
          const vx = rx + Math.cos(a) * r * 0.85;
          const vy = ry + Math.sin(a) * r * 0.85;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
        const bx = sx + (rx - sx) * Math.min(1, p * 1.6);
        ctx.fillStyle = coreCol;
        ctx.strokeStyle = runeCol;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, ry, 10 * (1 - p * 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (activeHeroCls.id === 'sunstone_artificer') {
        // Radiant gauntlet star-beam tinted by equipped weapon tier
        const beamCol = tierCol || '#ff9c24';
        const reachX = sx + 24 + p * 54;
        ctx.lineCap = 'round';
        ctx.strokeStyle = beamCol;
        ctx.lineWidth = 16 * (1 - p * 0.25);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(reachX, sy - 2);
        ctx.stroke();
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 6 * (1 - p * 0.25);
        ctx.stroke();
        ctx.fillStyle = beamCol;
        ctx.beginPath();
        ctx.arc(reachX, sy - 2, 14 * (1 - p * 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(reachX, sy - 2, 6 * (1 - p * 0.3), 0, Math.PI * 2);
        ctx.fill();
      } else if (activeHeroCls.id === 'jade_brawler') {
        // Emerald shockwave ring + crystal slam spikes tinted by equipped weapon tier
        const slamCol = tierCol || '#38d97c';
        const gx = heroX + 58;
        const gy = heroY - 12;
        const r = 18 + p * 30;
        ctx.strokeStyle = slamCol;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(gx, gy, r, r * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = slamCol;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI * 0.85 + (k / 4) * Math.PI * 0.7;
          const px = gx + Math.cos(a) * r * 0.6;
          const py = gy + Math.sin(a) * r * 0.28;
          ctx.beginPath();
          ctx.moveTo(px, py - (18 - p * 5));
          ctx.lineTo(px + 6, py + 4);
          ctx.lineTo(px - 6, py + 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Star Knight classic crescent sword slash (sky-blue arc synced to hero_swordsman_atk)
        const slashCol = tierCol || '#6ed2ff';
        ctx.translate(heroX + 26, heroY - 46);
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.strokeStyle = slashCol;
        ctx.beginPath();
        ctx.arc(0, 0, 44, -1.15, 1.05);
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.strokeStyle = coreCol;
        ctx.beginPath();
        ctx.arc(0, 0, 41, -0.95, 0.9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Equipped Pet + Pet Aura!
    const petKey = (shopVis && shopVis.pet && shopVis.pet.sprite) || 'pet_dragon';
    const petAtkKey = `${petKey}_atk`;
    if (Assets && !Assets.get(petAtkKey) && Assets.loadKeys) {
      Assets.loadKeys([petAtkKey]);
    }
    const usePetAtk = swingU > 0 && Assets && Assets.get(petAtkKey);
    const activePetKey = usePetAtk ? petAtkKey : petKey;
    const petImg = Assets && (Assets.get(activePetKey) || Assets.get(petKey) || Assets.get('pet_dragon'));
    const petX = width * 0.72 + (swingU > 0 ? Math.sin(swingU * Math.PI) * 8 : 0);
    const petBounce =
      shopVis && shopVis.pet && shopVis.pet.motion === 'bounce'
        ? Math.abs(Math.sin(time * 4.2)) * 14
        : 10 + Math.sin(time * 3.1) * 6;
    const petY = height * 0.80 - petBounce - (swingU > 0 ? 6 : 0);
    const petSize = swingU > 0 ? 78 : 72;

    if (petImg) {
      const pAnc = Assets.getAnchor(activePetKey);
      ctx.save();
      ctx.translate(petX, petY);
      ctx.rotate(Math.sin(time * 2.8) * 0.08);
      ctx.drawImage(petImg, -petSize * pAnc.cx, -petSize * pAnc.footY, petSize, petSize);
      ctx.restore();
    }
    if (shopVis && shopVis.sparky && shopVis.equipped) {
      drawPetAuraOverlay(
        ctx,
        petX,
        petY - petSize * 0.44,
        petSize,
        scale,
        time,
        shopVis.sparky,
        shopVis.equipped.sparky
      );
    }
    if (shopVis && shopVis.petFriendship) {
      drawPetFriendshipOverlay(ctx, petX, petY - petSize * 0.44, petSize, scale, time, shopVis.petFriendship);
    }

    // Celebratory sparkle ring & pet cheer bubble when equipping an item in the Shop!
    if (equipBurst && equipBurst.timer > 0) {
      const bu = Math.max(0, Math.min(1, 1 - equipBurst.timer / 0.55));
      const bx = equipBurst.target === 'pet' ? petX : heroX;
      const by = equipBurst.target === 'pet' ? petY - 32 : heroY - 46;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - bu);
      ctx.strokeStyle = equipBurst.color || '#ffe866';
      ctx.lineWidth = 4 * (1 - bu * 0.5);
      ctx.beginPath();
      ctx.arc(bx, by, 18 + bu * 46, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + bu * 0.8;
        const r = 14 + bu * 42;
        const px = bx + Math.cos(a) * r;
        const py = by + Math.sin(a) * r;
        ctx.fillStyle = k % 2 === 0 ? '#ffffff' : equipBurst.color || '#ffe866';
        ctx.beginPath();
        ctx.arc(px, py, 3.5 * (1 - bu * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      if (equipBurst.cheer) {
        ctx.globalAlpha = Math.min(1, equipBurst.timer * 3);
        ctx.font = '900 12px "Fredoka", sans-serif';
        const tw = ctx.measureText(equipBurst.cheer).width + 14;
        ctx.fillStyle = '#fff9df';
        ctx.strokeStyle = '#5c2b0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx - tw * 0.5, by - 50 - bu * 10, tw, 22, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#532208';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(equipBurst.cheer, bx, by - 39 - bu * 10);
      }
      ctx.restore();
    }

    // Twinkling ambient sparkles in preview
    const spkCol =
      (shopVis && shopVis.cape && shopVis.cape.sparkle) ||
      (shopVis && shopVis.sword && shopVis.sword.sparkle) ||
      '#ffe866';
    ctx.fillStyle = spkCol;
    for (let i = 0; i < 6; i++) {
      const px = ((i * 57 + time * 26) % (width - 24)) + 12;
      const py = 20 + ((i * 31) % (height - 46)) + Math.sin(time * 3 + i) * 6;
      const r = 2.5 + Math.sin(time * 5 + i) * 1.3;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Per-hero anatomical leg cutouts (normalized 0..1 sprite coords) + hip pivots
  // Torso draws with even-odd exclusion of legL/legR so capes, starry cloaks,
  // golden gauntlets, silk ribbons & crystal fists stay 100% intact while legs stride!
  const HERO_WALK_RIGS = {
    hero_swordsman: {
      hipL: [0.36, 0.72],
      hipR: [0.56, 0.72],
      ankleL: [0.33, 0.85],
      ankleR: [0.58, 0.84],
      legL: [[0.23, 0.71], [0.43, 0.71], [0.44, 0.80], [0.44, 0.95], [0.22, 0.95]],
      legR: [[0.51, 0.72], [0.68, 0.72], [0.68, 0.94], [0.48, 0.94], [0.48, 0.80]],
      strideAmp: 0.34,
      shiftAmp: 1.9,
      liftAmp: 5.0,
    },
    hero_silk_ranger: {
      hipL: [0.42, 0.70],
      hipR: [0.55, 0.70],
      ankleL: [0.40, 0.85],
      ankleR: [0.55, 0.84],
      legL: [[0.36, 0.70], [0.49, 0.70], [0.49, 0.95], [0.34, 0.95]],
      legR: [[0.49, 0.70], [0.63, 0.70], [0.63, 0.94], [0.49, 0.94]],
      strideAmp: 0.44,
      shiftAmp: 2.6,
      liftAmp: 5.4,
    },
    hero_astral_mystic: {
      hipL: [0.44, 0.75],
      hipR: [0.56, 0.75],
      ankleL: [0.41, 0.85],
      ankleR: [0.56, 0.85],
      // Carefully hugs inside the flowing starry cloak tails
      legL: [[0.43, 0.74], [0.51, 0.74], [0.51, 0.96], [0.34, 0.96], [0.34, 0.85], [0.40, 0.80]],
      legR: [[0.51, 0.74], [0.62, 0.74], [0.64, 0.84], [0.64, 0.95], [0.51, 0.95]],
      strideAmp: 0.42,
      shiftAmp: 2.4,
      liftAmp: 5.0,
    },
    hero_sunstone_artificer: {
      hipL: [0.47, 0.71],
      hipR: [0.59, 0.71],
      ankleL: [0.44, 0.85],
      ankleR: [0.60, 0.85],
      // Clears both golden sun gauntlets (left stops y<=0.72 x<=0.45, right stops y<=0.70 x>=0.64)
      legL: [[0.44, 0.70], [0.53, 0.70], [0.53, 0.96], [0.35, 0.96], [0.35, 0.74]],
      legR: [[0.53, 0.70], [0.64, 0.70], [0.69, 0.74], [0.69, 0.96], [0.53, 0.96]],
      strideAmp: 0.37,
      shiftAmp: 2.0,
      liftAmp: 4.8,
    },
    hero_jade_brawler: {
      hipL: [0.45, 0.73],
      hipR: [0.58, 0.73],
      ankleL: [0.41, 0.85],
      ankleR: [0.60, 0.85],
      // Clears both emerald crystal fists (left x<=0.37 y<=0.76, right x>=0.64 y<=0.77)
      legL: [[0.38, 0.72], [0.52, 0.72], [0.52, 0.96], [0.32, 0.96], [0.32, 0.78]],
      legR: [[0.52, 0.72], [0.64, 0.72], [0.70, 0.78], [0.70, 0.96], [0.52, 0.96]],
      strideAmp: 0.40,
      shiftAmp: 2.4,
      liftAmp: 5.0,
    },
  };

  function traceNormPoly(ctx, pts, drawX, drawY, size) {
    if (!pts || pts.length < 3) return;
    ctx.moveTo(drawX + pts[0][0] * size, drawY + pts[0][1] * size);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(drawX + pts[i][0] * size, drawY + pts[i][1] * size);
    }
    ctx.closePath();
  }

  const DEFAULT_HERO_WALK_RIG = {
    hipL: [0.42, 0.72],
    hipR: [0.56, 0.72],
    ankleL: [0.40, 0.85],
    ankleR: [0.56, 0.85],
    legL: [[0.34, 0.71], [0.50, 0.71], [0.50, 0.95], [0.32, 0.95]],
    legR: [[0.50, 0.71], [0.66, 0.71], [0.66, 0.95], [0.50, 0.95]],
    strideAmp: 0.40,
    shiftAmp: 2.3,
    liftAmp: 5.2,
  };

  function drawWalkingHeroSprite(ctx, nx, ny, baseSizePx, walkPhase, opts = {}) {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const World = typeof window !== 'undefined' ? window.StarlightWorld : null;
    const spriteKey = opts.spriteKey || 'hero_swordsman';
    const rig = HERO_WALK_RIGS[spriteKey] || DEFAULT_HERO_WALK_RIG;
    let img = Assets && Assets.get(spriteKey);
    if (!img && Assets && Assets.get) img = Assets.get('hero_swordsman');
    if (!img || !rig || !World) return null;
    const anchor = Assets.getAnchor(spriteKey);
    const scale = World.getScale();
    const pos = World.worldToScreen(nx, ny);
    const size = baseSizePx * scale;
    const zPx = (opts.zHeight || 0) * World.camera.mapH;

    const drawX = -size * anchor.cx;
    const drawY = -size * anchor.footY;

    // True human walk biomechanics:
    // stride = sin(phase): -1 (back push-off) -> +1 (forward reach)
    // lift   = cos(phase)+: lifts ONLY while swinging forward, flat when planted pushing back!
    // passPeak = |cos(phase)|: body is HIGHEST over planted leg, settles on heel strike!
    const strideL = Math.sin(walkPhase);
    const strideR = -strideL;
    const liftL = Math.pow(Math.max(0, Math.cos(walkPhase)), 1.25);
    const liftR = Math.pow(Math.max(0, -Math.cos(walkPhase)), 1.25);
    const passPeak = Math.abs(Math.cos(walkPhase));
    const bodyBob = passPeak * 3.4 * scale;
    const torsoLean = 0.035 + strideL * 0.048;
    const armCounterShiftX = -strideL * 1.8 * scale;

    // Dynamic grounded directional shadow (widens slightly at stride extension, tightens at passing)
    const shRx = size * (0.33 + Math.abs(strideL) * 0.035 - passPeak * 0.02);
    const shRy = size * (0.125 - passPeak * 0.008);
    if (World.drawEntityShadow) {
      World.drawEntityShadow(ctx, pos.x, pos.y, shRx, shRy, scale, opts.zHeight || 0);
    } else {
      ctx.save();
      ctx.fillStyle = 'rgba(22, 34, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + 2 * scale, shRx, shRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const baseFacing = opts.facing === -1 ? -1 : 1;
    const baseSx = baseFacing * (opts.scaleX || 1);
    const baseSy = opts.scaleY || 1;

    const drawLeg = (poly, hip, ankle, stride, lift) => {
      ctx.save();
      ctx.translate(pos.x, pos.y - zPx);
      if (opts.rotation) ctx.rotate(opts.rotation);
      ctx.scale(baseSx, baseSy);

      const px = drawX + hip[0] * size;
      const py = drawY + hip[1] * size;
      // Rotate counter-clockwise (-angle) to swing foot FORWARD (+X) in local facing space!
      const legAngle = -stride * rig.strideAmp;
      const offX = stride * rig.shiftAmp * scale;
      const offY = -lift * rig.liftAmp * scale - bodyBob * 0.35;
      const legScaleY = 1 - lift * 0.16; // natural bent-knee lift foreshortening

      ctx.translate(px + offX, py + offY);
      ctx.rotate(legAngle);
      ctx.scale(1, legScaleY);
      ctx.translate(-px, -py);

      ctx.save();
      ctx.beginPath();
      traceNormPoly(ctx, poly, drawX, drawY, size);
      ctx.clip();
      ctx.drawImage(img, drawX, drawY, size, size);
      ctx.restore();

      // Persistent equipped boot cuff + speed winglet locked directly to this striding ankle!
      if (ankle && opts.bootsVis && opts.bootsVis.id && opts.bootsVis.id !== 'default') {
        const bootScale = opts.cosmeticScale || scale;
        drawBootAnkleVisual(
          ctx,
          drawX + ankle[0] * size,
          drawY + ankle[1] * size,
          bootScale,
          opts.time || 0,
          opts.bootsVis
        );
      }
      ctx.restore();
    };

    // 1 & 2. Dynamic stride Z-order: draw trailing leg behind, forward-striding leg on top!
    if (strideL < strideR) {
      drawLeg(rig.legL, rig.hipL, rig.ankleL, strideL, liftL);
      drawLeg(rig.legR, rig.hipR, rig.ankleR, strideR, liftR);
    } else {
      drawLeg(rig.legR, rig.hipR, rig.ankleR, strideR, liftR);
      drawLeg(rig.legL, rig.hipL, rig.ankleL, strideL, liftL);
    }

    // 3. Upper Body + Cloaks/Weapons/Gauntlets (even-odd mask removes ONLY static legs)
    ctx.save();
    ctx.translate(pos.x, pos.y - zPx);
    if (opts.rotation) ctx.rotate(opts.rotation);
    ctx.scale(baseSx, baseSy);
    const hipMidX = drawX + ((rig.hipL[0] + rig.hipR[0]) * 0.5) * size;
    const hipMidY = drawY + ((rig.hipL[1] + rig.hipR[1]) * 0.5) * size;
    ctx.translate(hipMidX + armCounterShiftX, hipMidY - bodyBob);
    ctx.rotate(torsoLean);
    ctx.scale(1 + Math.abs(strideL) * 0.018, 1 - passPeak * 0.015);
    ctx.translate(-hipMidX, -hipMidY);

    ctx.beginPath();
    ctx.rect(drawX - 2, drawY - 2, size + 4, size + 4);
    traceNormPoly(ctx, rig.legL, drawX, drawY, size);
    traceNormPoly(ctx, rig.legR, drawX, drawY, size);
    ctx.clip('evenodd');
    ctx.drawImage(img, drawX, drawY, size, size);
    ctx.restore();

    if (opts.hitFlash > 0) {
      const flash = Assets.getWhiteFlash(spriteKey);
      if (flash) {
        ctx.save();
        ctx.translate(pos.x, pos.y - zPx - bodyBob);
        ctx.scale(baseSx, baseSy);
        ctx.globalAlpha = Math.min(0.85, opts.hitFlash * 5.2);
        ctx.drawImage(flash, drawX, drawY, size, size);
        ctx.restore();
      }
    }

    return { pos, size, zPx: zPx + bodyBob, scale };
  }

  function drawHeroWorld(ctx, state, helpers) {
    const World = typeof window !== 'undefined' ? window.StarlightWorld : null;
    if (!World) return;
    const { drawAnimatedSprite, scale } = helpers;
    const h = state.hero;
    const moving = Math.hypot(h.vx, h.vy) > 0.08;

    let sx = 1, sy = 1, rot = 0;
    if (h.bounceArc) {
      sx = 0.88;
      sy = 1.15;
      rot = h.facing * 0.12;
    } else if (moving) {
      // Lively storybook walk posture: clear directional forward lean + rhythmic stride bounce
      const stepPulse = Math.abs(Math.cos(h.walkPhase));
      const strideSway = Math.sin(h.walkPhase);
      sx = 1 + stepPulse * 0.026 + strideSway * 0.012;
      sy = 1 - stepPulse * 0.032;
      rot = h.facing * (0.055 + stepPulse * 0.025) + strideSway * 0.035;
    } else {
      // Readable idle breathing + periodic subtle eye-blink squash pulse every ~3.2s
      const breathe = Math.sin(state.time * 3.2) * 0.032;
      const blinkCycle = state.time % 3.2;
      const blinkDip = blinkCycle < 0.14 ? Math.sin((blinkCycle / 0.14) * Math.PI) * 0.026 : 0;
      sx = 1 - breathe + blinkDip * 0.6;
      sy = 1 + breathe - blinkDip;
      rot = Math.sin(state.time * 1.6) * 0.016;
    }

    if (h.turnSquish > 0) {
      sx *= 1 - h.turnSquish * 0.18;
      sy *= 1 + h.turnSquish * 0.08;
    }
    if (h.landSquash > 0) {
      sx *= 1 + h.landSquash * 0.18;
      sy *= 1 - h.landSquash * 0.14;
    }
    const atkDur = h.attackPoseDuration || (data && data.HERO_ATTACK_POSE_DURATION) || 0.62;
    const atkMotion = h.spinTimer <= 0
      ? computeHeroAttackMotion(h.attackPoseTimer, atkDur, h.attackComboStep || 1, !!h.attackChained)
      : computeHeroAttackMotion(0, atkDur);
    let drawFacing = h.facing;
    let spinHopZ = 0;
    if (h.spinTimer > 0) {
      if (h.spinTimer > 0.72) {
        // Beat 1 (first 0.14s): crisp readable _atk pose wind-up before spinning!
        rot -= h.facing * 0.10;
        sx *= 1.05;
        sy *= 1.02;
        spinHopZ = 0.012;
      } else {
        // Beat 2: crisp vertical-axis tornado whirl so hero & all worn gear whip right-side-up cleanly
        const spinU = Math.max(0, Math.min(1, 1 - h.spinTimer / 0.72));
        const spinAng = spinU * Math.PI * 4;
        const cosSpin = Math.cos(spinAng);
        drawFacing = (cosSpin >= 0 ? 1 : -1) * (h.facing < 0 ? -1 : 1);
        sx *= Math.max(0.58, Math.abs(cosSpin)) * 1.05;
        sy *= 1.03;
        rot += Math.sin(spinAng) * 0.09;
        spinHopZ = Math.sin(spinU * Math.PI) * 0.022;
      }
    } else if (atkMotion.active) {
      rot += h.facing * atkMotion.rot;
      sx *= atkMotion.scaleX;
      sy *= atkMotion.scaleY;
    } else if (h.attackWindup > 0) {
      rot -= h.facing * 0.12;
    } else if (h.attackLunge > 0) {
      rot += h.facing * 0.12;
      sx *= 1.05;
    }

    const usingBlockPose = (h.blockTimer || 0) > 0;
    const usingHurtFlinch = !usingBlockPose && (h.hurtTimer || 0) > 0;
    const usingHealCast = !usingBlockPose && !usingHurtFlinch && (h.healCastTimer || 0) > 0;
    const usingVictoryPose = !usingBlockPose && !usingHurtFlinch && !usingHealCast && (h.victoryTimer || 0) > 0;
    let healFloatZ = 0;
    if (usingHealCast) {
      const healU = Math.max(0, Math.min(1, 1 - (h.healCastTimer || 0) / 1.05));
      const lift = Math.sin(healU * Math.PI);
      healFloatZ = lift * 0.024;
      sx *= 1 - lift * 0.05;
      sy *= 1 + lift * 0.08;
      rot += Math.sin(healU * Math.PI * 3) * 0.05;
    }
    let victoryHopZ = 0;
    let victoryRaisePose = false;
    if (usingVictoryPose) {
      const vicU = Math.max(0, Math.min(1, 1 - (h.victoryTimer || 0) / 1.65));
      const hops = Math.abs(Math.sin(vicU * Math.PI * 3));
      victoryHopZ = hops * 0.038;
      victoryRaisePose = hops > 0.35;
      sx *= 1 - hops * 0.05 + (1 - hops) * 0.05;
      sy *= 1 + hops * 0.09 - (1 - hops) * 0.04;
      rot += Math.sin(vicU * Math.PI * 6) * 0.08;
    }
    const usingFinisherPose = !usingBlockPose && !usingHurtFlinch && ((h.finisherPoseTimer || 0) > 0 || victoryRaisePose);
    const activeHeroCls = data.getActiveHeroClass();
    let finisherLungePx = 0;
    let finisherDashOffX = 0;
    let finisherDashOffY = 0;
    let finisherExtraZ = 0;
    if (usingFinisherPose) {
      const fDur = Math.max(0.2, h.finisherPoseDuration || 0.92);
      const fElapsed = Math.max(0, fDur - (h.finisherPoseTimer || 0));
      const fU = Math.min(1, fElapsed / fDur);
      const fCls = h.finisherClassId || activeHeroCls.id;
      const fDx = h.finisherDashDx || 0;
      const fDy = h.finisherDashDy || 0;
      if (victoryRaisePose && (h.finisherPoseTimer || 0) <= 0) {
        const pop = Math.sin(Math.min(1, fU) * Math.PI);
        sx *= 1 + pop * 0.08;
        sy *= 1 + pop * 0.06;
      } else if (fCls === 'knight') {
        // Star Knight: leaps high, then dives down right in front of the monster!
        let dFrac = 0;
        if (fU < 0.24) {
          const u = fU / 0.24;
          finisherExtraZ = Math.sin(u * Math.PI * 0.5) * 0.095;
          dFrac = u * 0.45;
          rot -= h.facing * 0.14 * u;
        } else if (fU < 0.46) {
          const u = (fU - 0.24) / 0.22;
          const ease = 1 - Math.pow(1 - u, 2.5);
          finisherExtraZ = 0.095 * (1 - ease) + 0.014;
          dFrac = 0.45 + 0.55 * ease;
          rot += h.facing * 0.18 * ease;
          sx *= 1 + 0.08 * Math.sin(u * Math.PI);
        } else if (fU < 0.78) {
          dFrac = 1.0;
          finisherExtraZ = 0.014 * (1 - (fU - 0.46) / 0.32);
          rot += h.facing * 0.10;
          sx *= 1.06;
          sy *= 1.04;
        } else {
          const u = (fU - 0.78) / 0.22;
          dFrac = 1 - u;
          finisherExtraZ = Math.sin(u * Math.PI) * 0.025;
        }
        finisherDashOffX = fDx * dFrac;
        finisherDashOffY = fDy * dFrac;
      } else if (fCls === 'jade_brawler') {
        // Jade Brawler: leaps sky-high and slams straight down into the crater!
        let dFrac = 0;
        if (fU < 0.20) {
          const u = fU / 0.20;
          finisherExtraZ = Math.sin(u * Math.PI * 0.5) * 0.11;
          dFrac = u * 0.75;
          sx *= 0.94;
          sy *= 1.09;
        } else if (fU < 0.32) {
          const u = (fU - 0.20) / 0.12;
          finisherExtraZ = 0.11 * (1 - u * u);
          dFrac = 0.75 + 0.25 * u;
          sx *= 1 + 0.16 * u;
          sy *= 1 - 0.10 * u;
        } else if (fU < 0.76) {
          dFrac = 1.0;
          const settle = Math.max(0, 1 - (fU - 0.32) / 0.16);
          sx *= 1 + 0.14 * settle;
          sy *= 1 - 0.09 * settle;
        } else {
          const u = (fU - 0.76) / 0.24;
          dFrac = 1 - u;
          finisherExtraZ = Math.sin(u * Math.PI) * 0.024;
        }
        finisherDashOffX = fDx * dFrac;
        finisherDashOffY = fDy * dFrac;
      } else if (fCls === 'sunstone_artificer') {
        // Sunstone Artificer: firms stance, then shoulder-cannon recoil pushback during beam!
        if (fU < 0.16) {
          const u = fU / 0.16;
          finisherLungePx = h.facing * (4 * u);
          sx *= 1 + 0.05 * u;
        } else if (fU < 0.72) {
          const recoil = Math.sin(Math.min(1, (fU - 0.16) / 0.12) * Math.PI * 0.5);
          finisherLungePx = -h.facing * (9 * recoil);
          rot -= h.facing * 0.07 * recoil;
          sx *= 1.08;
          sy *= 0.96;
        } else {
          const u = (fU - 0.72) / 0.28;
          finisherLungePx = -h.facing * (9 * (1 - u));
        }
      } else if (fCls === 'silk_ranger') {
        // Silk Ranger: playful springy ribbon-whip hop!
        const hopU = Math.min(1, fU / 0.78);
        finisherExtraZ = Math.sin(hopU * Math.PI) * 0.048;
        finisherLungePx = h.facing * (10 * Math.sin(hopU * Math.PI));
        rot += h.facing * Math.sin(hopU * Math.PI * 2) * 0.10;
        sx *= 1.06;
        sy *= 1.04;
      } else if (fCls === 'astral_mystic') {
        // Astral Mystic: graceful starry levitation!
        finisherExtraZ = Math.sin(fU * Math.PI) * 0.046;
        finisherLungePx = h.facing * (6 * Math.sin(fU * Math.PI));
        sx *= 1.04;
        sy *= 1.06;
      } else {
        const pop = fU < 0.25 ? Math.sin((fU / 0.25) * Math.PI * 0.5) : 1 - Math.max(0, (fU - 0.65) / 0.35);
        sx *= 1 + pop * 0.11;
        sy *= 1 + pop * 0.06;
        finisherLungePx = h.facing * (14 * pop);
      }
    }
    const hurtDur = h.hurtDuration || 0.52;
    const hurtElapsed = usingHurtFlinch ? Math.max(0, hurtDur - (h.hurtTimer || 0)) : 0;
    const hurtU = usingHurtFlinch ? Math.max(0, Math.min(1, (h.hurtTimer || 0) / Math.max(0.1, hurtDur))) : 0;
    let hurtOffsetPx = 0;
    if (usingHurtFlinch) {
      const dir = h.hurtDir || -(h.facing || 1);
      if (hurtElapsed < 0.16) {
        const u = hurtElapsed / 0.16;
        const kick = Math.sin(u * Math.PI * 0.5);
        sx *= 1 + kick * 0.16;
        sy *= 1 - kick * 0.15;
        rot += dir * kick * 0.24;
        hurtOffsetPx = dir * kick * 10.5;
      } else {
        const wobble = Math.sin(hurtElapsed * 44) * hurtU;
        sx *= 1 + hurtU * 0.06;
        sy *= 1 - hurtU * 0.05;
        rot += dir * (0.18 * hurtU) + wobble * 0.09;
        hurtOffsetPx = dir * (7.5 * hurtU) + wobble * 5.5;
      }
    }
    const blockDur = h.blockDuration || 1.05;
    const blockElapsed = usingBlockPose ? Math.max(0, blockDur - (h.blockTimer || 0)) : 0;
    let blockBracePx = 0;
    if (usingBlockPose) {
      if (blockElapsed < 0.18) {
        const u = blockElapsed / 0.18;
        const kick = Math.sin(u * Math.PI * 0.5);
        sx *= 1 + kick * 0.13;
        sy *= 1 - kick * 0.12;
        rot -= h.facing * kick * 0.14;
        blockBracePx = -h.facing * kick * 9.5;
      } else if (blockElapsed < blockDur - 0.25) {
        const holdU = (blockElapsed - 0.18) / Math.max(0.1, blockDur - 0.43);
        sx *= 1.05 - holdU * 0.03;
        sy *= 0.95 + holdU * 0.03;
        rot -= h.facing * (0.09 - holdU * 0.04);
        blockBracePx = -h.facing * (6.5 - holdU * 3.5);
      } else {
        const outU = Math.min(1, (blockElapsed - (blockDur - 0.25)) / 0.25);
        rot -= h.facing * (0.05 * (1 - outU));
        blockBracePx = -h.facing * (3.0 * (1 - outU));
      }
    }
    const usingAtkPose = !usingBlockPose && !usingHurtFlinch && !usingFinisherPose && (atkMotion.useAtkPose || h.spinTimer > 0);
    // Melee normal-hit dash-in (Star Knight & Jade Brawler dash right up to the monster!)
    let meleeDashOffX = 0;
    let meleeDashOffY = 0;
    let meleeDashFrac = 0;
    if (usingAtkPose && atkMotion.active && ((h.attackDashDx || 0) !== 0 || (h.attackDashDy || 0) !== 0)) {
      const mp = atkMotion.progress || 0;
      if (mp < 0.08) {
        meleeDashFrac = 0.18 * (mp / 0.08);
      } else if (mp < 0.24) {
        const u = (mp - 0.08) / 0.16;
        meleeDashFrac = 0.18 + 0.82 * (1 - Math.pow(1 - u, 3));
      } else if (mp < 0.64) {
        meleeDashFrac = 1.0;
      } else {
        meleeDashFrac = Math.max(0, 1 - (mp - 0.64) / 0.36);
      }
      meleeDashOffX = (h.attackDashDx || 0) * meleeDashFrac;
      meleeDashOffY = (h.attackDashDy || 0) * meleeDashFrac;
    }
    const lungeX = usingBlockPose
      ? (blockBracePx * scale) / Math.max(400, World.camera.mapW || 1600)
      : usingHurtFlinch
      ? (hurtOffsetPx * scale) / Math.max(400, World.camera.mapW || 1600)
      : usingFinisherPose
      ? finisherDashOffX + (finisherLungePx * scale) / Math.max(400, World.camera.mapW || 1600)
      : atkMotion.active
      ? meleeDashOffX + (meleeDashFrac > 0.05 ? 0 : h.facing * ((atkMotion.lungePx * scale) / Math.max(400, World.camera.mapW || 1600)))
      : 0;
    const lungeY = usingFinisherPose ? finisherDashOffY : meleeDashOffY;
    const shopVis =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals()
        : null;
    const hasCustomCape = !!(
      shopVis &&
      shopVis.cape &&
      (shopVis.cape.color || shopVis.cape.rainbow)
    );
    const hasCustomSword = !!(
      shopVis &&
      shopVis.equipped &&
      shopVis.equipped.sword &&
      shopVis.equipped.sword !== 'default' &&
      shopVis.sword
    );

    // Split-Layer Z-Sorting: Both Wings & Flowing Cape cleanly BEHIND Hero (never obstructs Hero!)
    const worldSpread = getHeroCosmeticSpread(activeHeroCls.id, false);
    const charScale = World && World.getCharacterScaleMultiplier ? World.getCharacterScaleMultiplier(false) : 1;
    const depthScale = World && World.getDepthScale ? World.getDepthScale(h.y) : 1;
    const cosmeticScale = scale * charScale * depthScale;
    const heroSpriteKey = usingBlockPose
      ? (data.getActiveHeroBlockSpriteKey ? data.getActiveHeroBlockSpriteKey() : data.getActiveHeroSpriteKey())
      : usingFinisherPose
      ? (data.getActiveHeroFinisherSpriteKey ? data.getActiveHeroFinisherSpriteKey() : data.getActiveHeroAttackSpriteKey())
      : usingAtkPose
      ? data.getActiveHeroAttackSpriteKey()
      : data.getActiveHeroSpriteKey();
    const sporeHopZ = h.sporeHopTimer > 0 ? Math.sin((h.sporeHopTimer / 0.42) * Math.PI) * 0.055 : 0;
    const finisherHopZ = finisherExtraZ > 0 ? finisherExtraZ : (h.finisherHopTimer > 0 ? Math.sin((h.finisherHopTimer / 0.42) * Math.PI) * 0.038 : 0);
    const isArticulatedWalk =
      !usingBlockPose && !usingHurtFlinch && !usingHealCast && !usingVictoryPose && !usingFinisherPose && !usingAtkPose && moving && !h.bounceArc && h.spinTimer <= 0 && h.attackLunge <= 0;
    const smoothWalkBob =
      !usingAtkPose && !usingFinisherPose && !usingHurtFlinch && !isArticulatedWalk && moving && !h.bounceArc && h.spinTimer <= 0
        ? Math.abs(Math.cos(h.walkPhase)) * 0.0085
        : 0;
    const smoothWalkRot =
      !usingAtkPose && !usingFinisherPose && !usingHurtFlinch && !isArticulatedWalk && moving && !h.bounceArc && h.spinTimer <= 0 && h.attackLunge <= 0
        ? Math.sin(h.walkPhase) * 0.055
        : 0;
    let atkHopZ = !usingBlockPose && !usingHurtFlinch && !usingFinisherPose && atkMotion.active ? (atkMotion.hopZ || 0) : 0;
    // Extra lively Hit 2 hop for Silk Ranger & Jade Brawler leaping kick!
    if (atkHopZ > 0 && (h.attackComboStep || 1) === 2) {
      if (activeHeroCls.id === 'silk_ranger') atkHopZ *= 1.35;
      else if (activeHeroCls.id === 'jade_brawler') atkHopZ *= 1.52;
    }
    const drawZ = (h.zHeight || 0) + (h.recoilHop || 0) + sporeHopZ + finisherHopZ + spinHopZ + smoothWalkBob + atkHopZ + healFloatZ + victoryHopZ;
    const drawRot = rot + smoothWalkRot;
    const walkBodyBobPx = isArticulatedWalk ? Math.abs(Math.cos(h.walkPhase)) * 3.0 * scale : 0;
    const heroPos = World.worldToScreen(h.x + lungeX, h.y + lungeY);
    const heroZPx = drawZ * World.camera.mapH + walkBodyBobPx;
    const heroEvo = data && data.getHeroEvolution ? data.getHeroEvolution(h.level || 1) : { sizeScale: 1, auraStyle: 'none', auraColor: '#ffe066', stage: 0 };
    const evoSizeScale = heroEvo.sizeScale || 1;
    const heroBaseSize = 78 * charScale * depthScale * evoSizeScale;
    const heroDrawSize = heroBaseSize * scale;

    // Hero Level Evolution Aura (drawn cleanly behind hero: Lv 20 ring -> Lv 40 orbiting sparks -> Lv 60 halo -> Lv 80 royal aura)
    if (heroEvo.stage >= 1 && !((h.autoBlockCharges || 0) > 0) && !((h.healCastTimer || 0) > 0)) {
      const evoPulse = 0.5 + 0.5 * Math.sin((state.time || 0) * 3.8);
      const evoRx = (26 + heroEvo.stage * 3 + evoPulse * 3) * cosmeticScale * evoSizeScale;
      const evoRy = (11 + heroEvo.stage * 1.4 + evoPulse * 1.5) * cosmeticScale * evoSizeScale;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(heroPos.x, heroPos.y + 4 * cosmeticScale, evoRx, evoRy, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(2.6, 3.2 * cosmeticScale);
      ctx.stroke();
      ctx.strokeStyle = heroEvo.auraColor || '#7be8ff';
      ctx.lineWidth = Math.max(1.4, 2.0 * cosmeticScale);
      ctx.stroke();
      if (heroEvo.stage >= 2) {
        const sparkCount = heroEvo.stage >= 3 ? 4 : 3;
        for (let ei = 0; ei < sparkCount; ei++) {
          const eAng = (state.time || 0) * 1.9 + (ei * Math.PI * 2) / sparkCount;
          const ex = heroPos.x + Math.cos(eAng) * evoRx * 0.98;
          const ey = heroPos.y + 3 * cosmeticScale + Math.sin(eAng) * evoRy * 0.95 - (heroEvo.stage >= 3 ? (14 + Math.sin(eAng * 2) * 6) * cosmeticScale : 0);
          const er = (3.4 + heroEvo.stage * 0.45) * cosmeticScale;
          ctx.fillStyle = heroEvo.stage >= 4 ? '#fff3a1' : (heroEvo.auraColor || '#ffe066');
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = Math.max(0.9, 1.1 * cosmeticScale);
          ctx.beginPath();
          ctx.arc(ex, ey, er, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    if (shopVis && shopVis.wing && shopVis.wing.style !== 'none') {
      drawWingLayer(
        ctx,
        heroPos.x,
        heroPos.y - heroZPx,
        heroDrawSize,
        cosmeticScale,
        drawFacing,
        drawRot,
        state.time,
        moving || h.dashTimer > 0 || !!h.bounceArc || h.finisherHopTimer > 0 || h.spinTimer > 0,
        shopVis.wing,
        'back',
        worldSpread
      );
      drawWingLayer(
        ctx,
        heroPos.x,
        heroPos.y - heroZPx,
        heroDrawSize,
        cosmeticScale,
        drawFacing,
        drawRot,
        state.time,
        moving || h.dashTimer > 0 || !!h.bounceArc || h.finisherHopTimer > 0 || h.spinTimer > 0,
        shopVis.wing,
        'front',
        worldSpread
      );
    }
    if (hasCustomCape) {
      drawCapeVisual(ctx, heroPos.x, heroPos.y - heroZPx, cosmeticScale, drawFacing, state.time, moving || h.spinTimer > 0, shopVis.cape, worldSpread);
    }

    // Clearing Star Power warm golden ground aura (drawn behind hero, suppressed when Star Guard or Heal rings are active)
    const starPowerOn = !!(
      typeof window !== 'undefined' &&
      window.StarlightEntities &&
      window.StarlightEntities.isClearingStarPowerActive &&
      window.StarlightEntities.isClearingStarPowerActive(state)
    );
    if (starPowerOn && !((h.autoBlockCharges || 0) > 0) && !((h.healCastTimer || 0) > 0)) {
      const spPos = World.worldToScreen(h.x + lungeX, h.y + lungeY);
      const spPulse = 0.5 + 0.5 * Math.sin((state.time || 0) * 5.2);
      const spRx = (32 + spPulse * 4) * cosmeticScale;
      const spRy = (15 + spPulse * 2) * cosmeticScale;
      ctx.save();
      ctx.fillStyle = `rgba(255, 224, 92, ${(0.24 + spPulse * 0.10).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(spPos.x, spPos.y + 3 * cosmeticScale, spRx, spRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(3.6, 4.4 * cosmeticScale);
      ctx.stroke();
      ctx.strokeStyle = '#ffdf4d';
      ctx.lineWidth = Math.max(2.0, 2.5 * cosmeticScale);
      ctx.stroke();
      // 3 gently orbiting tiny 4-point golden stars around feet
      for (let si = 0; si < 3; si++) {
        const ang = (state.time || 0) * 2.2 + (si * Math.PI * 2) / 3;
        const sx0 = spPos.x + Math.cos(ang) * spRx * 0.96;
        const sy0 = spPos.y + 3 * cosmeticScale + Math.sin(ang) * spRy * 0.92;
        const sr = (4.6 + spPulse * 1.1) * cosmeticScale;
        ctx.save();
        ctx.translate(sx0, sy0);
        ctx.fillStyle = '#fff5a0';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.0, 1.3 * cosmeticScale);
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
          const rr = j % 2 === 0 ? sr : sr * 0.34;
          const ja = (j / 8) * Math.PI * 2;
          if (j === 0) ctx.moveTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
          else ctx.lineTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Lively motion-trail afterimage on melee dash-in, combo Step 2/3 & Finishers!
    const showMeleeDashTrail = meleeDashFrac > 0.22 && (atkMotion.progress || 0) < 0.56;
    if ((atkMotion.ghostAlpha > 0.04 || showMeleeDashTrail || usingFinisherPose) && !usingBlockPose && !usingHurtFlinch && !isArticulatedWalk) {
      const ghostA = usingFinisherPose ? 0.26 : Math.max(atkMotion.ghostAlpha || 0, showMeleeDashTrail ? 0.30 : 0);
      const ghostOffsetX = -drawFacing * (0.014 * Math.max(0.7, scale));
      ctx.save();
      ctx.globalAlpha = ghostA;
      drawAnimatedSprite(ctx, heroSpriteKey, h.x + lungeX * 0.42 + ghostOffsetX, h.y + lungeY * 0.42, heroBaseSize, {
        facing: drawFacing,
        zHeight: Math.max(0, drawZ * 0.72),
        rotation: drawRot * 0.65,
        scaleX: sx * 0.98,
        scaleY: sy * 0.98,
        hitFlash: 0,
      });
      ctx.restore();
    }

    const info = isArticulatedWalk
      ? drawWalkingHeroSprite(ctx, h.x + lungeX, h.y + lungeY, heroBaseSize, h.walkPhase, {
          spriteKey: heroSpriteKey,
          facing: drawFacing,
          zHeight: drawZ,
          rotation: 0,
          scaleX: sx,
          scaleY: sy,
          hitFlash: h.hitFlash,
          bootsVis: shopVis && shopVis.boots,
          cosmeticScale,
          time: state.time,
        })
      : drawAnimatedSprite(ctx, heroSpriteKey, h.x + lungeX, h.y + lungeY, heroBaseSize, {
          facing: drawFacing,
          zHeight: drawZ,
          rotation: drawRot,
          scaleX: sx,
          scaleY: sy,
          hitFlash: h.hitFlash,
        });

    // Subtle Cape Shoulder Clasp
    if (info && hasCustomCape) {
      drawCapeFrontClasp(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, drawFacing, drawRot, shopVis.cape);
    }

    // Draw Equipped Battle Gear (keep armour, boots, shield & weapon elemental aura visible during _atk frames!)
    if (info && shopVis && shopVis.armour) {
      drawHeroArmourOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, drawFacing, drawRot, state.time, shopVis.armour);
    }
    if (info && !isArticulatedWalk && shopVis && shopVis.boots) {
      drawHeroBootsOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, drawFacing, drawRot, state.time, shopVis.boots, activeHeroCls.sprite);
    }
    if (info && !usingBlockPose && shopVis && shopVis.shield) {
      const atkWorldSpread = (usingAtkPose || usingFinisherPose)
        ? Object.assign({}, worldSpread, { shieldX: (worldSpread.shieldX != null ? worldSpread.shieldX : -0.25) - 0.04, shieldY: (worldSpread.shieldY != null ? worldSpread.shieldY : -0.31) + 0.02 })
        : worldSpread;
      drawHeroShieldOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, drawFacing, drawRot, state.time, shopVis.shield, atkWorldSpread);
    }
    if (info && usingHurtFlinch && hurtElapsed < 0.42) {
      // Crisp hurt recoil impact + comic sweat-drops & ouch cue cleanly above head (never covering hero face!)
      ctx.save();
      const ringU = Math.min(1, hurtElapsed / 0.42);
      const hx = info.pos.x;
      const hy = info.pos.y - info.zPx - info.size * 0.50;
      const dir = h.hurtDir || 1;
      ctx.globalAlpha = (1 - ringU) * 0.85;
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(2.6, 4.4 * cosmeticScale);
      ctx.beginPath();
      ctx.arc(hx, hy, info.size * (0.24 + ringU * 0.28), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ff6b4a';
      ctx.lineWidth = Math.max(1.6, 2.6 * cosmeticScale);
      ctx.beginPath();
      ctx.arc(hx, hy, info.size * (0.24 + ringU * 0.28), 0, Math.PI * 2);
      ctx.stroke();
      // Animated comic sweat/shock arcs flying off crown
      ctx.strokeStyle = '#fff5b8';
      ctx.lineWidth = Math.max(1.8, 2.2 * cosmeticScale);
      for (let sp = 0; sp < 3; sp++) {
        const ang = (dir > 0 ? -0.9 : Math.PI + 0.9) + (sp - 1) * 0.35;
        const r0 = info.size * (0.36 + ringU * 0.16);
        const r1 = r0 + 8 * cosmeticScale;
        ctx.beginPath();
        ctx.moveTo(hx + Math.cos(ang) * r0, hy - info.size * 0.22 + Math.sin(ang) * r0);
        ctx.lineTo(hx + Math.cos(ang) * r1, hy - info.size * 0.22 + Math.sin(ang) * r1);
        ctx.stroke();
      }
      if (hurtElapsed < 0.26) {
        ctx.font = `700 ${Math.max(13, Math.round(17 * cosmeticScale))}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('💥', hx - dir * info.size * 0.34, hy - info.size * 0.34 - ringU * 8 * cosmeticScale);
      }
      ctx.font = `900 ${Math.max(12, Math.round(15 * cosmeticScale))}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(hurtElapsed < 0.22 ? '😖' : '💫', hx + dir * info.size * 0.32, hy - info.size * 0.56 - ringU * 6 * cosmeticScale);
      ctx.restore();
    }
    if (info && usingHealCast) {
      // HEART HEAL (pure biome colours across all heroes): warm golden glow + bright floating pink-and-red hearts!
      const healU = Math.max(0, Math.min(1, 1 - (h.healCastTimer || 0) / 1.05));
      const fadeEnv = healU < 0.14 ? healU / 0.14 : healU > 0.78 ? Math.max(0, 1 - (healU - 0.78) / 0.22) : 1;
      const hx = info.pos.x;
      const hy = info.pos.y - info.zPx;
      const bodyY = hy - info.size * 0.42;
      ctx.save();
      // Warm golden radiant glow around hero
      const glowR = info.size * (0.72 + Math.sin(healU * Math.PI) * 0.16);
      const gg = ctx.createRadialGradient(hx, bodyY, info.size * 0.08, hx, bodyY, glowR);
      gg.addColorStop(0, `rgba(255, 240, 150, ${(0.52 * fadeEnv).toFixed(3)})`);
      gg.addColorStop(0.55, `rgba(255, 198, 92, ${(0.32 * fadeEnv).toFixed(3)})`);
      gg.addColorStop(1, 'rgba(255, 180, 96, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(hx, bodyY, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Soft warm golden uplift halo rings & casting rune arcs (unmistakable active healing cast!)
      ctx.globalAlpha = 0.85 * fadeEnv;
      ctx.strokeStyle = '#ffe259';
      ctx.lineWidth = Math.max(2.4, 3.4 * cosmeticScale);
      ctx.beginPath();
      ctx.ellipse(hx, hy - healU * info.size * 0.52, info.size * (0.44 - healU * 0.08), info.size * 0.15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ff8cc8';
      ctx.lineWidth = Math.max(1.8, 2.4 * cosmeticScale);
      const castSpin = healU * Math.PI * 3.5;
      ctx.beginPath();
      ctx.ellipse(hx, hy - info.size * (0.24 + healU * 0.44), info.size * 0.36, info.size * 0.11, 0, castSpin, castSpin + Math.PI * 1.15);
      ctx.stroke();

      // 7 bright floating pink-and-red storybook hearts rising around the hero!
      const hearts = [
        { ox: -0.42, phase: 0.00, sz: 11.5, col: '#ff4769' },
        { ox: 0.40, phase: 0.12, sz: 12.0, col: '#ff6eb4' },
        { ox: -0.18, phase: 0.24, sz: 13.0, col: '#ff5277' },
        { ox: 0.22, phase: 0.34, sz: 10.5, col: '#ff82c4' },
        { ox: -0.48, phase: 0.46, sz: 9.5, col: '#ff96cc' },
        { ox: 0.46, phase: 0.54, sz: 10.5, col: '#ff4769' },
        { ox: 0.02, phase: 0.18, sz: 14.0, col: '#ff5c8a' },
      ];
      hearts.forEach((ht, idx) => {
        const hu = Math.max(0, Math.min(1, (healU - ht.phase * 0.45) / 0.72));
        if (hu <= 0 || hu >= 1) return;
        const hAlpha = (hu < 0.18 ? hu / 0.18 : hu > 0.74 ? Math.max(0, 1 - (hu - 0.74) / 0.26) : 1) * fadeEnv;
        const sway = Math.sin(hu * Math.PI * 3 + idx * 1.4) * 5 * cosmeticScale;
        const px = hx + ht.ox * info.size + sway;
        const py = hy - info.size * (0.18 + hu * 0.96);
        const s = ht.sz * cosmeticScale * (0.72 + Math.sin(hu * Math.PI) * 0.35);
        ctx.save();
        ctx.globalAlpha = hAlpha;
        ctx.translate(px, py);
        ctx.fillStyle = ht.col;
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.8, 2.2 * cosmeticScale);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.55);
        ctx.bezierCurveTo(-s * 1.12, -s * 0.12, -s * 0.68, -s * 1.05, 0, -s * 0.32);
        ctx.bezierCurveTo(s * 0.68, -s * 1.05, s * 1.12, -s * 0.12, 0, s * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glossy white highlight dot on top-left lobe
        ctx.fillStyle = '#fff5f8';
        ctx.beginPath();
        ctx.arc(-s * 0.32, -s * 0.30, s * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    }
    if (info && (h.sunHealGlowTimer || 0) > 0) {
      // Sunstone Artificer Star Volley +15% HP heal cue: warm golden-pink glow & rising sparkles!
      const su = Math.max(0, Math.min(1, 1 - (h.sunHealGlowTimer || 0) / 1.10));
      const sFade = su < 0.15 ? su / 0.15 : su > 0.72 ? Math.max(0, 1 - (su - 0.72) / 0.28) : 1;
      const hx = info.pos.x;
      const hy = info.pos.y - info.zPx;
      const bodyY = hy - info.size * 0.42;
      ctx.save();
      const sg = ctx.createRadialGradient(hx, bodyY, info.size * 0.08, hx, bodyY, info.size * 0.74);
      sg.addColorStop(0, `rgba(255, 232, 130, ${(0.44 * sFade).toFixed(3)})`);
      sg.addColorStop(0.55, `rgba(255, 146, 202, ${(0.32 * sFade).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(255, 146, 202, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(hx, bodyY, info.size * 0.74, 0, Math.PI * 2);
      ctx.fill();
      for (let si = 0; si < 8; si++) {
        const pu = (su * 1.15 + si * 0.11) % 1;
        const pAlpha = Math.sin(pu * Math.PI) * sFade;
        const px = hx + Math.cos(si * 2.3 + su * 5) * info.size * (0.28 + (si % 3) * 0.11);
        const py = hy - info.size * (0.14 + pu * 0.92);
        const sr = (6.5 + (si % 3) * 2.2) * cosmeticScale;
        ctx.save();
        ctx.globalAlpha = pAlpha;
        ctx.translate(px, py);
        ctx.rotate(su * 4 + si);
        ctx.fillStyle = si % 2 === 0 ? '#ff82c4' : '#ffe45c';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.3, 1.7 * cosmeticScale);
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
          const rr = j % 2 === 0 ? sr : sr * 0.34;
          const ja = (j / 8) * Math.PI * 2;
          if (j === 0) ctx.moveTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
          else ctx.lineTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    if (info && usingVictoryPose) {
      // Cheerful golden Victory Celebration star crown burst above hero
      const vicU = Math.max(0, Math.min(1, 1 - (h.victoryTimer || 0) / 1.65));
      const hx = info.pos.x;
      const hy = info.pos.y - info.size * 1.04 - info.zPx;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - vicU) * 1.5);
      ctx.font = `900 ${Math.max(12, Math.round(15 * cosmeticScale))}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      const spread = (14 + Math.sin(vicU * Math.PI * 3) * 6) * cosmeticScale;
      ctx.fillText('⭐', hx - spread, hy + Math.sin(vicU * Math.PI * 6) * 4 * cosmeticScale);
      ctx.fillText('🎉', hx, hy - 8 * cosmeticScale);
      ctx.fillText('⭐', hx + spread, hy - Math.sin(vicU * Math.PI * 6) * 4 * cosmeticScale);
      ctx.restore();
    }
    if (info && usingBlockPose) {
      ctx.save();
      const hasBlockArt = typeof heroSpriteKey === 'string' && heroSpriteKey.endsWith('_block');
      const bx = info.pos.x + drawFacing * info.size * (hasBlockArt ? 0.42 : 0.28);
      const by = info.pos.y - info.zPx - info.size * 0.42;
      const bProgress = Math.max(0, Math.min(1, blockElapsed / Math.max(0.2, blockDur)));
      const fadeOut = Math.min(1, (h.blockTimer || 0) / 0.28);
      const startAng = drawFacing > 0 ? -1.08 : Math.PI - 1.08;
      const endAng = drawFacing > 0 ? 1.08 : Math.PI + 1.08;
      const baseR = info.size * (hasBlockArt ? 0.28 : 0.37);

      // 1. Crisp golden impact shockwave ring on first 0.30s (tight around contact point)
      if (blockElapsed < 0.30) {
        const ringU = blockElapsed / 0.30;
        ctx.save();
        ctx.globalAlpha = (1 - ringU) * 0.78;
        ctx.strokeStyle = '#fff9c4';
        ctx.lineWidth = Math.max(1.8, (4.2 - ringU * 2.6) * cosmeticScale);
        ctx.beginPath();
        ctx.arc(bx + drawFacing * baseR * 0.45, by, baseR * (0.55 + ringU * 0.75), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Subtle golden barrier fill only when falling back to idle sprite (keep hand-painted _block art 100% clear!)
      if (!hasBlockArt) {
        ctx.globalAlpha = 0.24 * fadeOut;
        ctx.fillStyle = '#ffe85c';
        ctx.beginPath();
        ctx.arc(bx, by, baseR, startAng, endAng);
        ctx.closePath();
        ctx.fill();
      }

      // 3. Crisp dark ink outer rim + glowing gold parry arc + bright white inner highlight
      ctx.globalAlpha = (hasBlockArt ? 0.86 : 0.92) * fadeOut;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(hasBlockArt ? 3.8 : 5.5, (hasBlockArt ? 4.8 : 7.5) * cosmeticScale);
      ctx.beginPath();
      ctx.arc(bx, by, baseR, startAng, endAng);
      ctx.stroke();

      ctx.strokeStyle = '#ffe85c';
      ctx.lineWidth = Math.max(hasBlockArt ? 2.2 : 3.5, (hasBlockArt ? 3.0 : 5.0) * cosmeticScale);
      ctx.beginPath();
      ctx.arc(bx, by, baseR, startAng, endAng);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.1, (hasBlockArt ? 1.4 : 2.2) * cosmeticScale);
      ctx.beginPath();
      ctx.arc(bx, by, baseR * 0.92, startAng + 0.22, endAng - 0.22);
      ctx.stroke();

      // 4. Sparkling 4-point parry glint at the shield's front center
      const glintX = bx + drawFacing * baseR * 0.92;
      const glintR = (9 + Math.sin(bProgress * Math.PI * 3) * 2.5) * cosmeticScale * (1 - bProgress * 0.35);
      if (glintR > 1.5) {
        ctx.globalAlpha = 0.95 * fadeOut;
        ctx.fillStyle = '#fffbe0';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.2, 1.8 * cosmeticScale);
        ctx.beginPath();
        ctx.moveTo(glintX, by - glintR);
        ctx.quadraticCurveTo(glintX + glintR * 0.22, by - glintR * 0.22, glintX + glintR, by);
        ctx.quadraticCurveTo(glintX + glintR * 0.22, by + glintR * 0.22, glintX, by + glintR);
        ctx.quadraticCurveTo(glintX - glintR * 0.22, by + glintR * 0.22, glintX - glintR, by);
        ctx.quadraticCurveTo(glintX - glintR * 0.22, by - glintR * 0.22, glintX, by - glintR);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw Persistent Elemental Weapon Overlay (hidden during _block so the guard pose shines cleanly!)
    if (info && !usingBlockPose && hasCustomSword) {
      if (usingAtkPose || usingFinisherPose) {
        drawHeroAttackWeaponAura(
          ctx,
          info.pos.x,
          info.pos.y - info.zPx,
          info.size,
          cosmeticScale,
          drawFacing,
          drawRot,
          state.time,
          shopVis.sword,
          activeHeroCls.id
        );
      } else {
        drawHeroWeaponOverlay(
          ctx,
          info.pos.x,
          info.pos.y - info.zPx,
          info.size,
          cosmeticScale,
          drawFacing,
          drawRot,
          state.time,
          shopVis.sword,
          activeHeroCls.id
        );
      }
    }

    // Draw Equipped Hero Hat / Crown right on Hero's Head!
    if (info && shopVis && shopVis.hat && shopVis.hat.style && shopVis.hat.style !== 'none') {
      drawHeroHatOverlay(
        ctx,
        info.pos.x,
        info.pos.y - info.zPx,
        info.size,
        cosmeticScale,
        drawFacing,
        drawRot,
        state.time,
        shopVis.hat
      );
    }
    // Lv 80 Royal Star Legend floating mini-crown above hero head (never blocks face)
    if (info && heroEvo && heroEvo.auraStyle === 'crown') {
      const crY = info.pos.y - info.zPx - info.size * 0.92 + Math.sin((state.time || 0) * 4.2) * 3 * cosmeticScale;
      const crS = 10 * cosmeticScale;
      ctx.save();
      ctx.translate(info.pos.x, crY);
      ctx.fillStyle = '#ffd84d';
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(1.5, 2.0 * cosmeticScale);
      ctx.beginPath();
      ctx.moveTo(-crS, crS * 0.45);
      ctx.lineTo(-crS * 0.85, -crS * 0.45);
      ctx.lineTo(-crS * 0.32, 0);
      ctx.lineTo(0, -crS * 0.72);
      ctx.lineTo(crS * 0.32, 0);
      ctx.lineTo(crS * 0.85, -crS * 0.45);
      ctx.lineTo(crS, crS * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw Floating Lucky Charm Medallion beside Hero's upper shoulder (opposite Sparky!)
    const liveCardInfo = h.cardInfo || data.getEquippedCardInfo();
    if (info && liveCardInfo) {
      const petSide = state.pet && state.pet.x >= h.x ? -1 : 1;
      drawLuckyCharmMedallion(
        ctx,
        info.pos.x + petSide * info.size * 0.44,
        info.pos.y - info.size * 0.78 - info.zPx,
        cosmeticScale,
        state.time,
        liveCardInfo
      );
    }

    // Subtle foot-level wind swirl for Star Whirlwind (only after 0.14s pose beat; hero stays 100% unobstructed!)
    if (info && h.spinTimer > 0 && h.spinTimer <= 0.72) {
      const spinU = Math.max(0, Math.min(1, 1 - h.spinTimer / 0.72));
      const spinAlpha = Math.min(1, h.spinTimer * 3.0) * 0.55;
      const sx = info.pos.x;
      const sy = info.pos.y - info.zPx;
      ctx.save();
      ctx.globalAlpha = spinAlpha;
      ctx.lineCap = 'round';
      const rx = (42 + spinU * 18) * scale;
      const ry = rx * 0.24;
      const rotA = (state.time || 0) * 14;
      ctx.strokeStyle = '#ffe247';
      ctx.lineWidth = 3.6 * scale;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 3 * scale, rx, ry, 0, rotA, rotA + Math.PI * 1.15);
      ctx.stroke();
      ctx.restore();
    }

    if (info && h.guardFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(124, 232, 255, ${Math.min(0.95, h.guardFlash * 2.5).toFixed(2)})`;
      ctx.fillStyle = `rgba(124, 232, 255, ${(h.guardFlash * 0.45).toFixed(2)})`;
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.arc(info.pos.x, info.pos.y - info.size * 0.42 - info.zPx, info.size * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (info && (h.emberGuardPct || 0) > 0) {
      const egPulse = 0.5 + 0.5 * Math.sin((state.time || 0) * 7.0);
      const egX = info.pos.x;
      const egY = info.pos.y - info.size * 0.30 - info.zPx;
      const egRx = info.size * (0.46 + egPulse * 0.03);
      const egRy = info.size * 0.16;
      ctx.save();
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 4.2 * scale;
      ctx.beginPath();
      ctx.ellipse(egX, egY, egRx, egRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ff9f43';
      ctx.lineWidth = 2.2 * scale;
      ctx.stroke();
      for (let ei = 0; ei < 3; ei++) {
        const ea = (state.time || 0) * 3.6 + (ei * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(egX + Math.cos(ea) * egRx, egY + Math.sin(ea) * egRy, 3.2 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (info && (h.autoBlockCharges || 0) > 0) {
      // Star Knight's persistent glowing golden star-shield bubble (stays until monster swings!)
      const tNow = state.time || 0;
      const abPulse = 0.5 + 0.5 * Math.sin(tNow * 6.0);
      const abX = info.pos.x;
      const abY = info.pos.y - info.size * 0.44 - info.zPx;
      const abR = info.size * (0.60 + abPulse * 0.035);
      ctx.save();
      // Luminous golden bubble interior gradient
      const bg = ctx.createRadialGradient(abX - abR * 0.22, abY - abR * 0.24, abR * 0.08, abX, abY, abR);
      bg.addColorStop(0, 'rgba(255, 252, 214, 0.28)');
      bg.addColorStop(0.62, 'rgba(255, 224, 92, 0.20)');
      bg.addColorStop(1, 'rgba(255, 190, 38, 0.42)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(abX, abY, abR, 0, Math.PI * 2);
      ctx.fill();

      // Storybook ink outer rim + glowing golden main rim + inner pale-gold shimmer
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = Math.max(4.4, 5.8 * scale);
      ctx.stroke();
      ctx.strokeStyle = '#ffe047';
      ctx.lineWidth = Math.max(2.6, 3.6 * scale);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 240, 0.85)';
      ctx.lineWidth = Math.max(1.4, 2.0 * scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(abX, abY, abR * 0.84, -Math.PI * 0.82, -Math.PI * 0.36);
      ctx.stroke();

      // 4 orbiting twinkling 4-point golden stars around the bubble rim!
      for (let si = 0; si < 4; si++) {
        const sa = tNow * 2.4 + (si * Math.PI) / 2;
        const sx = abX + Math.cos(sa) * abR * 0.98;
        const sy = abY + Math.sin(sa) * abR * 0.98;
        const sr = (6.8 + Math.sin(tNow * 8 + si * 1.7) * 1.8) * scale;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(tNow * 2 + si);
        ctx.fillStyle = '#fff5a0';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = Math.max(1.2, 1.6 * scale);
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
          const rr = j % 2 === 0 ? sr : sr * 0.32;
          const ja = (j / 8) * Math.PI * 2;
          if (j === 0) ctx.moveTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
          else ctx.lineTo(Math.cos(ja) * rr, Math.sin(ja) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    if (info && h.shieldTimer > 0 && !((h.autoBlockCharges || 0) > 0) && !((h.healCastTimer || 0) > 0)) {
      ctx.save();
      ctx.strokeStyle = 'rgba(116, 255, 160, 0.85)';
      ctx.fillStyle = 'rgba(116, 255, 160, 0.14)';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.arc(info.pos.x, info.pos.y - info.size * 0.42 - info.zPx, info.size * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (info && (h.isThinking || (h.thinkingShieldTimer || 0) > 0)) {
      drawThinkingShield(ctx, info.pos.x, info.pos.y - info.size * 0.44 - info.zPx, info.size, scale, state.time, !!h.isThinking);
    }

    // Classic RO Overhead Emote Bubble raised cleanly above hero sprite + equipped hat/horns
    if (info && h.emoteBubble) {
      const hatStyle = shopVis && shopVis.hat && shopVis.hat.style && shopVis.hat.style !== 'none'
        ? shopVis.hat.style
        : null;
      const bubbleLift = hatStyle === 'wizard' ? 1.62 : hatStyle ? 1.52 : 1.40;
      const bubbleY = Math.max(30, info.pos.y - info.size * bubbleLift - info.zPx);
      drawOverheadEmoteBubble(
        ctx,
        info.pos.x,
        bubbleY,
        scale,
        h.emoteBubble,
        state.time
      );
    }
  }

  function drawThinkingShield(ctx, cx, cy, size, scale, time, showThoughtBubble) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 5.2);
    const r = size * (0.56 + pulse * 0.04);
    ctx.save();
    ctx.fillStyle = `rgba(56, 189, 248, ${(0.16 + pulse * 0.08).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = 4.2 * scale;
    ctx.stroke();
    ctx.strokeStyle = `rgba(125, 242, 255, ${(0.82 + pulse * 0.18).toFixed(2)})`;
    ctx.lineWidth = 2.6 * scale;
    ctx.setLineDash([7 * scale, 4 * scale]);
    ctx.lineDashOffset = -time * 18 * scale;
    ctx.stroke();
    ctx.setLineDash([]);
    for (let k = 0; k < 3; k++) {
      const a = time * 2.2 + (k * Math.PI * 2) / 3;
      ctx.fillStyle = k % 2 === 0 ? '#fff7b2' : '#9ef6ff';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (r + 3 * scale), cy + Math.sin(a) * (r + 3 * scale), 3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    if (showThoughtBubble) {
      const by = cy - r - 15 * scale + Math.sin(time * 4) * 2.5 * scale;
      ctx.fillStyle = '#f0f9ff';
      ctx.strokeStyle = '#1e5b8a';
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.roundRect(cx - 17 * scale, by - 13 * scale, 34 * scale, 24 * scale, 11 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.font = `${Math.max(12, Math.round(15 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💭', cx, by - 0.5 * scale);
    }
    ctx.restore();
  }

  function drawRemotePlayerWorld(ctx, state, rp, helpers) {
    const World = typeof window !== 'undefined' ? window.StarlightWorld : null;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    if (!World || !rp) return;
    const { drawAnimatedSprite, drawClampedPillLabel, placedLabels, labelBounds, scale } = helpers;
    const cls = data.getHeroClass(rp.heroClass);
    const shopVis = typeof window !== 'undefined' && window.StarlightShop && window.StarlightShop.getEquippedVisuals
      ? window.StarlightShop.getEquippedVisuals(rp.cosmetics || {})
      : null;
    const spread = getHeroCosmeticSpread(cls.id, false);
    const facing = rp.facing < 0 ? -1 : 1;
    const moving = !!(rp.moving || rp.isVisuallyMoving);
    const atkDur = (data && data.HERO_ATTACK_POSE_DURATION) || 0.62;
    const remoteMotion = computeHeroAttackMotion(rp.atkPoseTimer || 0, atkDur);
    const usingAtk = remoteMotion.useAtkPose;
    const lungeX = remoteMotion.active
      ? facing * ((remoteMotion.lungePx * scale) / Math.max(400, World.camera.mapW || 1600))
      : 0;
    const baseKey = rp.heroSprite || cls.sprite || 'hero_swordsman';
    const atkKey = `${baseKey}_atk`;
    const spriteKey = usingAtk && Assets && Assets.get(atkKey) ? atkKey : (Assets && Assets.get(baseKey) ? baseKey : 'hero_swordsman');
    const isRemoteArticulated = !usingAtk && !remoteMotion.active && moving && !!HERO_WALK_RIGS[spriteKey];
    const walkBob = !usingAtk && !isRemoteArticulated && moving ? Math.abs(Math.cos(rp.walkPhase || 0)) * 0.0085 : 0;
    const rot = remoteMotion.active ? facing * remoteMotion.rot : (isRemoteArticulated ? 0 : (moving ? Math.sin(rp.walkPhase || 0) * 0.055 : 0));
    const walkBodyBobPx = isRemoteArticulated ? Math.abs(Math.cos(rp.walkPhase || 0)) * 3.0 * scale : 0;
    const pos = World.worldToScreen(rp.x + lungeX, rp.y);
    const charScale = World && World.getCharacterScaleMultiplier ? World.getCharacterScaleMultiplier(false) : 1;
    const depthScale = World && World.getDepthScale ? World.getDepthScale(rp.y) : 1;
    const cosmeticScale = scale * charScale * depthScale;
    const remoteBaseSize = 76 * charScale * depthScale;
    const drawSize = remoteBaseSize * scale;
    const hasCape = !!(shopVis && shopVis.cape && (shopVis.cape.color || shopVis.cape.rainbow));
    const hasSword = !!(shopVis && shopVis.equipped && shopVis.equipped.sword && shopVis.equipped.sword !== 'default' && shopVis.sword);

    if (shopVis && shopVis.wing && shopVis.wing.style !== 'none') {
      drawWingLayer(ctx, pos.x, pos.y - walkBodyBobPx, drawSize, cosmeticScale, facing, rot, state.time, moving, shopVis.wing, 'back', spread);
      drawWingLayer(ctx, pos.x, pos.y - walkBodyBobPx, drawSize, cosmeticScale, facing, rot, state.time, moving, shopVis.wing, 'front', spread);
    }
    if (hasCape) drawCapeVisual(ctx, pos.x, pos.y - walkBodyBobPx, cosmeticScale, facing, state.time, moving, shopVis.cape, spread);

    const info = isRemoteArticulated
      ? drawWalkingHeroSprite(ctx, rp.x + lungeX, rp.y, remoteBaseSize, rp.walkPhase || 0, {
          spriteKey, facing, zHeight: 0, rotation: rot, scaleX: 1, scaleY: 1,
          bootsVis: shopVis && shopVis.boots, cosmeticScale, time: state.time,
        })
      : drawAnimatedSprite(ctx, spriteKey, rp.x + lungeX, rp.y, remoteBaseSize, {
          facing, zHeight: walkBob, rotation: rot, scaleX: remoteMotion.active ? remoteMotion.scaleX : 1, scaleY: remoteMotion.active ? remoteMotion.scaleY : 1,
        });
    if (!info) return;
    if (hasCape) drawCapeFrontClasp(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, facing, rot, shopVis.cape);
    if (shopVis && shopVis.armour) drawHeroArmourOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, facing, rot, state.time, shopVis.armour);
    if (!isRemoteArticulated && shopVis && shopVis.boots) drawHeroBootsOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, facing, rot, state.time, shopVis.boots, baseKey);
    if (shopVis && shopVis.shield) {
      const atkSpread = usingAtk
        ? Object.assign({}, spread, { shieldX: (spread.shieldX != null ? spread.shieldX : -0.25) - 0.04, shieldY: (spread.shieldY != null ? spread.shieldY : -0.31) + 0.02 })
        : spread;
      drawHeroShieldOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, facing, rot, state.time, shopVis.shield, atkSpread);
    }
    if (hasSword) {
      if (usingAtk) drawHeroAttackWeaponAura(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, facing, rot, state.time, shopVis.sword, cls.id);
      else drawHeroWeaponOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, facing, rot, state.time, shopVis.sword, cls.id);
    }
    if (shopVis && shopVis.hat && shopVis.hat.style && shopVis.hat.style !== 'none') drawHeroHatOverlay(ctx, info.pos.x, info.pos.y - info.zPx, info.size, cosmeticScale, facing, rot, state.time, shopVis.hat);
    if (rp.luckyCard && rp.luckyCard.sprite) {
      const petSide = (rp.petX != null ? rp.petX : rp.x - facing * 0.04) >= rp.x ? -1 : 1;
      drawLuckyCharmMedallion(ctx, info.pos.x + petSide * info.size * 0.44, info.pos.y - info.size * 0.78 - info.zPx, cosmeticScale, state.time, {
        monster: { name: rp.luckyCard.name, sprite: rp.luckyCard.sprite, isBoss: !!rp.luckyCard.isBoss },
        shiny: !!rp.luckyCard.shiny,
      });
    }
    if ((rp.shieldTimer || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(116, 255, 160, 0.85)';
      ctx.fillStyle = 'rgba(116, 255, 160, 0.14)';
      ctx.lineWidth = 2.8 * scale;
      ctx.beginPath();
      ctx.arc(info.pos.x, info.pos.y - info.size * 0.42 - info.zPx, info.size * 0.52, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (rp.thinking) drawThinkingShield(ctx, info.pos.x, info.pos.y - info.size * 0.44 - info.zPx, info.size, scale, state.time, true);
    if (rp.emoteBubble) {
      const by = Math.max(30, info.pos.y - info.size * (rp.thinking ? 1.66 : 1.44) - info.zPx);
      drawOverheadEmoteBubble(ctx, info.pos.x, by, scale, rp.emoteBubble, state.time);
    }
    if (drawClampedPillLabel) {
      const tag = `${rp.isHost ? '👑 ' : ''}${rp.name || 'Friend'}`;
      drawClampedPillLabel(ctx, tag, info.pos.x, info.pos.y + 14 * scale, {
        fontSize: Math.max(10, Math.round(11 * scale)),
        fill: '#fff9e6', stroke: '#3f1e08', strokeWidth: 2.2,
        bg: 'rgba(18, 92, 128, 0.84)', border: '#8ce8ff', borderWidth: 1.8, padX: 7, padY: 2.5, preferDown: true,
      }, placedLabels, labelBounds);
    }
  }

  function drawRemotePetWorld(ctx, state, rp, helpers) {
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    if (!rp || rp.petX == null) return;
    const { drawAnimatedSprite, scale } = helpers;
    const shopVis = typeof window !== 'undefined' && window.StarlightShop && window.StarlightShop.getEquippedVisuals
      ? window.StarlightShop.getEquippedVisuals(rp.cosmetics || {})
      : null;
    const petSpec = shopVis && shopVis.pet ? shopVis.pet : null;
    const petKey = (petSpec && petSpec.sprite) || 'pet_dragon';
    const drawKey = Assets && Assets.get(petKey) ? petKey : 'pet_dragon';
    const World = typeof window !== 'undefined' ? window.StarlightWorld : null;
    const petCharScale = World && World.getCharacterScaleMultiplier ? World.getCharacterScaleMultiplier(false) : 1;
    const petDepth = World && World.getDepthScale ? World.getDepthScale(rp.petY) : 1;
    const zH = 0.022 + Math.sin(rp.petHoverPhase || 0) * 0.008;
    const info = drawAnimatedSprite(ctx, drawKey, rp.petX, rp.petY, 50 * ((petSpec && petSpec.scale) || 1) * petCharScale * petDepth, {
      facing: rp.petFacing || 1, zHeight: zH, rotation: Math.sin(rp.petHoverPhase || 0) * 0.08, shadowWidth: 0.26,
    });
    const skId = shopVis && shopVis.equipped ? shopVis.equipped.sparky : 'default';
    if (info && shopVis && shopVis.sparky && shopVis.sparky.auraColor && skId !== 'default') {
      drawPetAuraOverlay(ctx, info.pos.x, info.pos.y - info.size * 0.44 - info.zPx, info.size, scale * petCharScale * petDepth, state.time, shopVis.sparky, skId);
    }
  }

  function drawWorldClearShowcase(ctx, width, height, time) {
    if (!ctx) return;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    ctx.clearRect(0, 0, width, height);

    // Soft warm golden glow blended seamlessly onto the cream postcard (no boxed frame!)
    const halo = ctx.createRadialGradient(
      width * 0.50,
      height * 0.54,
      10,
      width * 0.50,
      height * 0.54,
      Math.max(width, height) * 0.54
    );
    halo.addColorStop(0, 'rgba(255, 232, 128, 0.52)');
    halo.addColorStop(0.55, 'rgba(255, 220, 112, 0.18)');
    halo.addColorStop(1, 'rgba(255, 220, 112, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    // Soft floating golden stars around hero & pet
    const starSpots = [
      { x: 0.14, y: 0.22, r: 5.4, p: 0.0 },
      { x: 0.86, y: 0.20, r: 5.0, p: 1.2 },
      { x: 0.50, y: 0.12, r: 4.6, p: 2.1 },
      { x: 0.11, y: 0.58, r: 4.0, p: 3.0 },
      { x: 0.90, y: 0.54, r: 4.4, p: 4.1 },
      { x: 0.62, y: 0.26, r: 3.6, p: 5.0 },
    ];
    for (let s = 0; s < starSpots.length; s++) {
      const sp = starSpots[s];
      const sx = width * sp.x;
      const sy = height * sp.y + Math.sin(time * 2.8 + sp.p) * 4.5;
      const sr = sp.r;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(time * (s % 2 === 0 ? 1.1 : -1.0) + sp.p);
      ctx.fillStyle = s % 2 === 0 ? '#ffd84d' : '#fff7c2';
      ctx.strokeStyle = 'rgba(108, 56, 16, 0.72)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 === 0 ? sr : sr * 0.45;
        const ka = (k * Math.PI) / 5 - Math.PI / 2;
        if (k === 0) ctx.moveTo(Math.cos(ka) * rr, Math.sin(ka) * rr);
        else ctx.lineTo(Math.cos(ka) * rr, Math.sin(ka) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const shopVis =
      typeof window !== 'undefined' && window.StarlightShop
        ? window.StarlightShop.getEquippedVisuals()
        : null;
    const activeHeroCls = data.getActiveHeroClass();
    const previewSpread = getHeroCosmeticSpread(activeHeroCls.id, true);

    // Cheerful synchronized victory hops!
    const heroHopWave = Math.abs(Math.sin(time * 4.8));
    const petHopWave = Math.abs(Math.sin(time * 4.8 + 0.55));
    const heroHopPx = heroHopWave * 16;
    const petHopPx = petHopWave * 18;
    const heroSx = 1 + (0.5 - heroHopWave) * 0.09;
    const heroSy = 1 + (heroHopWave - 0.5) * 0.11;
    const petSx = 1 + (0.5 - petHopWave) * 0.10;
    const petSy = 1 + (petHopWave - 0.5) * 0.12;

    const heroX = width * 0.34;
    const heroBaseY = height * 0.85;
    const petX = width * 0.71;
    const petBaseY = height * 0.84;

    // Gentle warm ground shadows directly on the cream card
    ctx.fillStyle = 'rgba(130, 82, 34, 0.18)';
    ctx.beginPath();
    ctx.ellipse(heroX, heroBaseY + 3, 42 * (1 - heroHopWave * 0.2), 11 * (1 - heroHopWave * 0.2), 0, 0, Math.PI * 2);
    ctx.ellipse(petX, petBaseY + 3, 29 * (1 - petHopWave * 0.2), 8.5 * (1 - petHopWave * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    const scale = Math.min(1.22, Math.max(0.86, width / 225));
    const heroSize = Math.round(92 * (scale / 1.12));
    const heroY = heroBaseY - heroHopPx;
    const rot = Math.sin(time * 4.8) * 0.06;

    // 1. Wings & Cape behind Hero
    if (shopVis && shopVis.wing) {
      drawWingLayer(ctx, heroX, heroY, heroSize, scale, 1, rot, time, true, shopVis.wing, 'back', previewSpread);
      drawWingLayer(ctx, heroX, heroY, heroSize, scale, 1, rot, time, true, shopVis.wing, 'front', previewSpread);
    }
    if (shopVis && shopVis.cape) {
      drawCapeVisual(ctx, heroX, heroY, scale, 1, time, true, shopVis.cape, previewSpread);
    }

    // 2. Active Hero Sprite hopping with joyful squash & stretch
    const heroKey = data.getActiveHeroSpriteKey();
    const heroImg = Assets && (Assets.get(heroKey) || Assets.get('hero_swordsman'));
    if (heroImg) {
      const anc = Assets.getAnchor(heroKey);
      ctx.save();
      ctx.translate(heroX, heroY);
      ctx.rotate(rot);
      ctx.scale(heroSx, heroSy);
      ctx.drawImage(heroImg, -heroSize * anc.cx, -heroSize * anc.footY, heroSize, heroSize);
      ctx.restore();
    }

    // 3. Equipped Gear
    if (shopVis && shopVis.cape) {
      drawCapeFrontClasp(ctx, heroX, heroY, heroSize, scale, 1, rot, shopVis.cape);
    }
    if (shopVis && shopVis.armour) {
      drawHeroArmourOverlay(ctx, heroX, heroY, heroSize, scale, 1, rot, time, shopVis.armour);
    }
    if (shopVis && shopVis.boots) {
      drawHeroBootsOverlay(ctx, heroX, heroY, heroSize, scale, 1, rot, time, shopVis.boots, activeHeroCls.sprite);
    }
    if (shopVis && shopVis.shield) {
      drawHeroShieldOverlay(ctx, heroX, heroY, heroSize, scale, 1, rot, time, shopVis.shield, previewSpread);
    }
    if (shopVis && shopVis.equipped && shopVis.equipped.sword !== 'default' && shopVis.sword) {
      drawHeroWeaponOverlay(ctx, heroX, heroY, heroSize, scale, 1, rot, time, shopVis.sword, activeHeroCls.id);
    }
    if (shopVis && shopVis.hat) {
      drawHeroHatOverlay(ctx, heroX, heroY, heroSize, scale, 1, rot, time, shopVis.hat);
    }

    // 4. Active Companion Pet hopping right beside the hero!
    const petKey = (shopVis && shopVis.pet && shopVis.pet.sprite) || 'pet_dragon';
    const petImg = Assets && (Assets.get(petKey) || Assets.get('pet_dragon'));
    const petSize = Math.round(68 * (scale / 1.12));
    const petY = petBaseY - petHopPx - 6;
    if (petImg) {
      const pAnc = Assets.getAnchor(petKey);
      ctx.save();
      ctx.translate(petX, petY);
      ctx.rotate(Math.sin(time * 4.8 + 0.8) * 0.09);
      ctx.scale(petSx, petSy);
      ctx.drawImage(petImg, -petSize * pAnc.cx, -petSize * pAnc.footY, petSize, petSize);
      ctx.restore();
    }
    if (shopVis && shopVis.sparky && shopVis.equipped) {
      drawPetAuraOverlay(ctx, petX, petY - petSize * 0.44, petSize, scale, time, shopVis.sparky, shopVis.equipped.sparky);
    }
    if (shopVis && shopVis.petFriendship) {
      drawPetFriendshipOverlay(ctx, petX, petY - petSize * 0.44, petSize, scale, time, shopVis.petFriendship);
    }
  }

  function drawSingleTrailMotif(ctx, x, y, kind, alpha, time, scale) {
    if (!ctx || alpha <= 0.02) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const s = Math.max(0.5, scale || 1);
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = 1.6 * s;
    ctx.lineJoin = 'round';
    if (kind === 'trail_butterflies') {
      const flap = 0.65 + Math.abs(Math.sin((time || 0) * 14)) * 0.5;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.ellipse(-4.5 * s * flap, -1.5 * s, 5 * s * flap, 3.6 * s, -0.35, 0, Math.PI * 2);
      ctx.ellipse(4.5 * s * flap, -1.5 * s, 5 * s * flap, 3.6 * s, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff9ed2';
      ctx.beginPath();
      ctx.ellipse(-3.5 * s * flap, 2.5 * s, 3.4 * s * flap, 2.4 * s, 0.3, 0, Math.PI * 2);
      ctx.ellipse(3.5 * s * flap, 2.5 * s, 3.4 * s * flap, 2.4 * s, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'trail_snowflakes') {
      ctx.rotate((time || 0) * 1.8);
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineWidth = 2.6 * s;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -6.5 * s, Math.sin(a) * -6.5 * s);
        ctx.lineTo(Math.cos(a) * 6.5 * s, Math.sin(a) * 6.5 * s);
        ctx.stroke();
      }
      ctx.strokeStyle = '#bff6ff';
      ctx.lineWidth = 1.6 * s;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -6 * s, Math.sin(a) * -6 * s);
        ctx.lineTo(Math.cos(a) * 6 * s, Math.sin(a) * 6 * s);
        ctx.stroke();
      }
    } else if (kind === 'trail_music') {
      ctx.fillStyle = '#ff8ee0';
      ctx.beginPath();
      ctx.ellipse(-2 * s, 3 * s, 4.2 * s, 3.1 * s, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1.6 * s, 2 * s);
      ctx.lineTo(1.6 * s, -8 * s);
      ctx.quadraticCurveTo(7 * s, -7 * s, 6.5 * s, -2.5 * s);
      ctx.stroke();
    } else {
      // trail_starlight (golden 4-point star)
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = (i % 2 === 0 ? 7.5 : 2.8) * s;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHeroFootstepTrail(ctx, state) {
    if (!ctx || !state || !Array.isArray(state.footstepTrails) || state.footstepTrails.length === 0) return;
    const scale = World.getScale ? World.getScale() : 1;
    state.footstepTrails.forEach((tr) => {
      const pos = World.worldToScreen(tr.x, tr.y);
      const u = Math.max(0, Math.min(1, tr.life / (tr.maxLife || 0.72)));
      drawSingleTrailMotif(ctx, pos.x, pos.y, tr.kind, u * 0.95, (state.time || 0) + (tr.phase || 0), scale * (tr.size || 0.95));
    });
  }

  function drawFinisherPreview(ctx, width, height, elapsed, heroClassId) {
    if (!ctx) return;
    const Assets = typeof window !== 'undefined' ? window.StarlightAssets : null;
    const cls = (data.getHeroClass && data.getHeroClass(heroClassId)) || data.getActiveHeroClass();
    const cid = (cls && cls.id) || 'knight';
    const sig = (data.SIGNATURE_FINISHERS && data.SIGNATURE_FINISHERS[cid]) || {
      title: '⭐ STAR CROSS-SLASH!',
      color: '#ffe45c',
      accent: '#63d8ff',
    };
    const spriteBase = (cls && cls.sprite) || 'hero_swordsman';
    const finKey = `${spriteBase}_finisher`;
    const atkKey = `${spriteBase}_atk`;
    if (Assets && Assets.loadKeys) {
      const need = [];
      if (!Assets.get(spriteBase)) need.push(spriteBase);
      if (!Assets.get(atkKey)) need.push(atkKey);
      if (!Assets.get(finKey)) need.push(finKey);
      if (need.length) Assets.loadKeys(need);
    }

    const dur = 1.8;
    const t = Math.max(0, Math.min(dur, Number(elapsed) || 0));
    const u = t / dur;
    ctx.clearRect(0, 0, width, height);

    // Dramatic storybook stage sky
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    if (cid === 'astral_mystic') {
      sky.addColorStop(0, '#1e1648');
      sky.addColorStop(0.65, '#3b2574');
      sky.addColorStop(1, '#261a4f');
    } else if (cid === 'sunstone_artificer') {
      sky.addColorStop(0, '#3a1d12');
      sky.addColorStop(0.6, '#7a3b18');
      sky.addColorStop(1, '#4c2614');
    } else {
      sky.addColorStop(0, '#274c86');
      sky.addColorStop(0.65, '#4b7ec4');
      sky.addColorStop(1, '#3a6f45');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Ground glow oval
    ctx.fillStyle = 'rgba(255, 240, 170, 0.22)';
    ctx.beginPath();
    ctx.ellipse(width * 0.52, height * 0.80, width * 0.34, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Signature finisher VFX arc / beams / stars in active strike window (u in 0.22..0.92)
    const fxU = u > 0.20 ? Math.min(1, (u - 0.20) / 0.65) : 0;
    const heroX = width * (0.28 + Math.min(0.18, fxU * 0.24));
    const heroY = height * (0.78 - (u > 0.18 && u < 0.68 ? Math.sin(((u - 0.18) / 0.5) * Math.PI) * 0.14 : 0));
    const targetX = width * 0.72;
    const targetY = height * 0.68;

    if (fxU > 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, fxU - 0.75) * 4);
      ctx.strokeStyle = '#4c2b1a';
      ctx.lineCap = 'round';
      if (cid === 'sunstone_artificer') {
        // Blazing Solar Beam
        const bw = 26 * (1 - fxU * 0.35);
        ctx.lineWidth = bw + 8;
        ctx.beginPath();
        ctx.moveTo(heroX + 18, heroY - 40);
        ctx.lineTo(targetX + 36, targetY - 12);
        ctx.stroke();
        ctx.strokeStyle = sig.color || '#ffb732';
        ctx.lineWidth = bw;
        ctx.stroke();
        ctx.strokeStyle = '#fff9d4';
        ctx.lineWidth = bw * 0.45;
        ctx.stroke();
      } else if (cid === 'silk_ranger') {
        // Pink-cyan Ribbon Spiral
        for (let k = 0; k < 3; k++) {
          ctx.strokeStyle = k % 2 === 0 ? '#ff79c6' : '#6ef0ff';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(targetX, targetY - 12, 16 + k * 14 * fxU, fxU * 4 + k, fxU * 4 + k + Math.PI * 1.4);
          ctx.stroke();
        }
      } else if (cid === 'astral_mystic') {
        // Golden Constellation Ring + Shooting Stars
        ctx.strokeStyle = '#ffe56b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(targetX, targetY - 6, 36 * fxU + 8, 0, Math.PI * 2);
        ctx.stroke();
        for (let s = 0; s < 5; s++) {
          const a = (s * Math.PI * 2) / 5 + fxU * 1.8;
          drawSingleTrailMotif(ctx, targetX + Math.cos(a) * 34 * fxU, targetY - 6 + Math.sin(a) * 24 * fxU, 'trail_starlight', 1, t + s, 1.1);
        }
      } else if (cid === 'jade_brawler') {
        // Emerald Crater Impact Burst
        ctx.fillStyle = '#4ee07a';
        ctx.strokeStyle = '#4c2b1a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(targetX, targetY + 12, 52 * fxU + 8, 18 * fxU + 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Star Knight X-Slash
        const span = 44 * Math.min(1, fxU * 1.6);
        [[-1, -1, 1, 1], [-1, 1, 1, -1]].forEach(([x1, y1, x2, y2], idx) => {
          ctx.strokeStyle = '#4c2b1a';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(targetX + x1 * span, targetY - 12 + y1 * span * 0.7);
          ctx.lineTo(targetX + x2 * span, targetY - 12 + y2 * span * 0.7);
          ctx.stroke();
          ctx.strokeStyle = idx === 0 ? '#ffe45c' : '#63d8ff';
          ctx.lineWidth = 8;
          ctx.stroke();
        });
      }
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + fxU * 2.2;
        const r = 18 + fxU * 48;
        drawSingleTrailMotif(ctx, targetX + Math.cos(a) * r, targetY - 10 + Math.sin(a) * r * 0.65, 'trail_starlight', 1 - fxU * 0.7, t + i, 0.9);
      }
      ctx.restore();
    }

    // Hero sprite in _finisher -> _atk -> idle pose
    const poseKey = u >= 0.22 && u <= 0.88 ? finKey : u >= 0.10 ? atkKey : spriteBase;
    const img = Assets && (Assets.get(poseKey) || Assets.get(atkKey) || Assets.get(spriteBase) || Assets.get('hero_swordsman'));
    if (img) {
      const sz = 114;
      ctx.save();
      ctx.translate(heroX, heroY);
      ctx.drawImage(img, -sz * 0.5, -sz * 0.88, sz, sz);
      ctx.restore();
    }

    // Cheerful storybook Move Banner across top
    ctx.save();
    const bannerW = Math.min(width - 24, 270);
    const bx = (width - bannerW) * 0.5;
    ctx.fillStyle = '#fff5cc';
    ctx.strokeStyle = '#4c2b1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, 10, bannerW, 30, 15);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 13px "Fredoka", "Nunito", sans-serif';
    ctx.fillStyle = '#4c2b1a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sig.title || `${cls.name} Finisher!`, width * 0.5, 25);
    ctx.restore();
  }

  parts.cosmetics = {
    HERO_WALK_RIGS,
    computeHeroAttackMotion,
    getHeroCosmeticSpread,
    drawWingLayer,
    drawCapeVisual,
    drawCapeFrontClasp,
    drawHeroWeaponOverlay,
    drawSwordOverlay,
    drawHeroHatOverlay,
    drawBootAnkleVisual,
    drawHeroBootsOverlay,
    drawHeroArmourOverlay,
    drawHeroShieldOverlay,
    drawPetAuraOverlay,
    drawPetFriendshipOverlay,
    drawOverheadEmoteBubble,
    drawLuckyCharmMedallion,
    drawThinkingShield,
    drawRemotePlayerWorld,
    drawRemotePetWorld,
    drawWalkingHeroSprite,
    drawHeroWorld,
    drawHeroFootstepTrail,
    drawFinisherPreview,
    drawShopPreview,
    drawWorldClearShowcase,
  };
})();
