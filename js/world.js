/* ============================================================================
   js/world.js — Windmill Meadow Normalized Coordinate Space (0.0–1.0),
   Zoomed-In Look-Ahead Camera (~3x Bigger Feel), 6 Numbered Mission Clearings,
   Wooden Signposts, Owl Sage Magic Barriers, Bounce Mushroom & Debug Overlay
   ============================================================================ */
window.StarlightWorld = (function () {
  'use strict';

  const MAP_ASPECT = 16 / 9;

  const LANDMARKS = {
    heroSpawn: { x: 0.46, y: 0.57 },
    owlSage: { x: 0.36, y: 0.36, interactRadius: 0.064 },
    bounceMushroom: {
      x: 0.12,
      y: 0.56,
      radius: 0.052,
      target: { x: 0.56, y: 0.21 },
    },
    riverIsland: {
      cx: 0.59,
      cy: 0.20,
      rx: 0.068,
      ry: 0.058,
    },
    islandReturnPad: {
      x: 0.63,
      y: 0.23,
      radius: 0.032,
      target: { x: 0.67, y: 0.37 },
    },
    islandChest: {
      x: 0.59,
      y: 0.17,
      interactRadius: 0.052,
      respawnSeconds: 45,
    },
  };

  // 6 spacious, verified walkable meadow clearings (all off River Island!)
  const MISSION_ZONES = [
    { id: 'A', name: 'Crossroads Clearing', x: 0.44, y: 0.72, radius: 0.056 },
    { id: 'B', name: 'Mushroom Hollow', x: 0.22, y: 0.50, radius: 0.056 },
    { id: 'C', name: 'Windmill Path', x: 0.35, y: 0.44, radius: 0.056 },
    { id: 'D', name: 'Flower Meadow', x: 0.23, y: 0.80, radius: 0.056 },
    { id: 'E', name: 'Stone Trail', x: 0.76, y: 0.77, radius: 0.056 },
    { id: 'F', name: 'Bridge Overlook', x: 0.86, y: 0.19, radius: 0.056 },
  ];

  // Solid Windmill & Fence obstacle polygon (leaves doorway path near 0.29, 0.33 clear)
  const WINDMILL_POLYGON = [
    { x: 0.09, y: 0.00 },
    { x: 0.42, y: 0.00 },
    { x: 0.42, y: 0.31 },
    { x: 0.34, y: 0.31 },
    { x: 0.33, y: 0.27 },
    { x: 0.26, y: 0.27 },
    { x: 0.25, y: 0.35 },
    { x: 0.16, y: 0.37 },
    { x: 0.09, y: 0.32 },
  ];

  // Diagonal Turquoise River polygon (non-walkable EXCEPT bridge corridor & river island)
  const RIVER_POLYGON = [
    { x: 0.28, y: 0.00 },
    { x: 0.51, y: 0.00 },
    { x: 0.69, y: 0.14 },
    { x: 0.71, y: 0.22 },
    { x: 0.80, y: 0.35 },
    { x: 0.92, y: 0.41 },
    { x: 1.00, y: 0.45 },
    { x: 1.00, y: 0.62 },
    { x: 0.81, y: 0.50 },
    { x: 0.66, y: 0.43 },
    { x: 0.56, y: 0.31 },
    { x: 0.38, y: 0.13 },
  ];

  // Walkable Wooden Bridge diagonal corridor overlapping both dry banks cleanly
  const BRIDGE_POLYGON = [
    { x: 0.57, y: 0.37 },
    { x: 0.76, y: 0.20 },
    { x: 0.85, y: 0.31 },
    { x: 0.66, y: 0.47 },
  ];

  const CRATE_SPOTS = [
    { x: 0.40, y: 0.51 },
    { x: 0.54, y: 0.54 },
    { x: 0.31, y: 0.67 },
    { x: 0.65, y: 0.62 },
  ];

  // Ambient particles
  const petals = [];
  const sparkles = [];
  const fireflies = [];
  let ambientTime = 0;

  // Camera state (starts at 1.95x zoomed-in exploration scale!)
  const camera = {
    cx: LANDMARKS.heroSpawn.x,
    cy: LANDMARKS.heroSpawn.y,
    lookOffX: 0,
    lookOffY: 0,
    zoom: 1.95,
    shakeTime: 0,
    shakeMag: 0,
    viewX: 0,
    viewY: 0,
    mapW: 2496,
    mapH: 1404,
    canvasW: 1280,
    canvasH: 720,
  };

  function initAmbient() {
    petals.length = 0;
    sparkles.length = 0;
    fireflies.length = 0;

    for (let i = 0; i < 28; i++) {
      petals.push({
        x: Math.random(),
        y: Math.random(),
        vx: 0.0075 + Math.random() * 0.01,
        vy: 0.0065 + Math.random() * 0.009,
        phase: Math.random() * Math.PI * 2,
        size: 3.0 + Math.random() * 3.0,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.6,
      });
    }

    for (let i = 0; i < 24; i++) {
      sparkles.push({
        t: Math.random(),
        offset: (Math.random() - 0.5) * 0.055,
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
  }

  initAmbient();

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
    const isl = LANDMARKS.riverIsland;
    const dx = (px - isl.cx) / isl.rx;
    const dy = (py - isl.cy) / isl.ry;
    return dx * dx + dy * dy <= 1.0;
  }

  function pointInBridge(px, py) {
    return pointInPolygon(px, py, BRIDGE_POLYGON);
  }

  function isWalkable(px, py) {
    if (px < 0.03 || px > 0.97 || py < 0.04 || py > 0.96) return false;
    if (pointInPolygon(px, py, WINDMILL_POLYGON)) return false;
    if (pointInPolygon(px, py, RIVER_POLYGON)) {
      return pointInBridge(px, py) || pointInIsland(px, py);
    }
    return true;
  }

  function resolveMovement(curX, curY, nextX, nextY) {
    if (isWalkable(nextX, nextY)) {
      return { x: nextX, y: nextY, blocked: false };
    }

    const dx = nextX - curX;
    const dy = nextY - curY;
    const step = Math.hypot(dx, dy);
    if (step > 1e-7) {
      const baseAng = Math.atan2(dy, dx);
      // Angular slide fallback so players glide smoothly along diagonal bridge railings & riverbanks
      const slideAngles = [0.26, 0.52, 0.78, 1.05, 1.28]; // ~15°, 30°, 45°, 60°, 73°
      for (let i = 0; i < slideAngles.length; i++) {
        const off = slideAngles[i];
        const slideStep = step * Math.cos(off);
        const ax = curX + Math.cos(baseAng + off) * slideStep;
        const ay = curY + Math.sin(baseAng + off) * slideStep;
        const bx = curX + Math.cos(baseAng - off) * slideStep;
        const by = curY + Math.sin(baseAng - off) * slideStep;
        const okA = isWalkable(ax, ay);
        const okB = isWalkable(bx, by);
        if (okA && !okB) return { x: ax, y: ay, blocked: true };
        if (okB && !okA) return { x: bx, y: by, blocked: true };
        if (okA && okB) {
          const dA = Math.hypot(ax - nextX, ay - nextY);
          const dB = Math.hypot(bx - nextX, by - nextY);
          return dA <= dB ? { x: ax, y: ay, blocked: true } : { x: bx, y: by, blocked: true };
        }
      }
    }

    const canX = Math.abs(dx) > 1e-7 && isWalkable(nextX, curY);
    const canY = Math.abs(dy) > 1e-7 && isWalkable(curX, nextY);
    if (canX && !canY) return { x: nextX, y: curY, blocked: true };
    if (canY && !canX) return { x: curX, y: nextY, blocked: true };
    if (canX && canY) {
      return Math.abs(dx) >= Math.abs(dy)
        ? { x: nextX, y: curY, blocked: true }
        : { x: curX, y: nextY, blocked: true };
    }
    return { x: curX, y: curY, blocked: true };
  }

  function triggerShake(magnitude, duration) {
    camera.shakeMag = Math.max(camera.shakeMag, magnitude);
    camera.shakeTime = Math.max(camera.shakeTime, duration);
  }

  function snapCamera(targetX, targetY) {
    camera.cx = targetX;
    camera.cy = targetY;
    camera.lookOffX = 0;
    camera.lookOffY = 0;
  }

  function updateCamera(canvasW, canvasH, targetX, targetY, rawDt, lookX = 0, lookY = 0) {
    camera.canvasW = canvasW;
    camera.canvasH = canvasH;

    // Smart zoom: ~1.85x on desktop/tablet, scaled down on short ultra-wide phone screens
    // so Chrome's address bar doesn't over-crop the vertical view around the hero!
    const screenAspect = canvasW / Math.max(1, canvasH);
    let desiredZoom;
    if (canvasH < 460) {
      // Short phone landscape: keep ~1.35x width zoom (still ~2x taller than screen -> great sightlines!)
      desiredZoom = screenAspect > 2.1 ? 1.28 : 1.45;
    } else if (canvasW < 920 || canvasH < 560) {
      desiredZoom = 1.65;
    } else {
      desiredZoom = 1.9;
    }
    camera.zoom += (desiredZoom - camera.zoom) * Math.min(1, rawDt * 6);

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

    // Calm directional look-ahead & smooth camera glide for kids
    const lookLerp = Math.min(1, rawDt * 2.0);
    camera.lookOffX += (lookX * 0.03 - camera.lookOffX) * lookLerp;
    camera.lookOffY += (lookY * 0.022 - camera.lookOffY) * lookLerp;

    const goalX = targetX + camera.lookOffX;
    const goalY = targetY + camera.lookOffY;

    const followLerp = Math.min(1, rawDt * 3.6);
    camera.cx += (goalX - camera.cx) * followLerp;
    camera.cy += (goalY - camera.cy) * followLerp;

    // Strict clamping inside [0, 1] map edges (never expose empty void)
    const halfVisX = (canvasW * 0.5) / camera.mapW;
    const halfVisY = (canvasH * 0.5) / camera.mapH;

    const clampedCx =
      halfVisX >= 0.5 ? 0.5 : Math.max(halfVisX, Math.min(1 - halfVisX, camera.cx));
    const clampedCy =
      halfVisY >= 0.5 ? 0.5 : Math.max(halfVisY, Math.min(1 - halfVisY, camera.cy));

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
    // Reference width = 2048px so sprites keep cozy exploratory proportions when zoomed 2x
    return camera.mapW / 2048;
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
  }

  function drawBackground(ctx) {
    const mapImg = window.StarlightAssets && window.StarlightAssets.get('map_windmill_meadow');
    if (mapImg) {
      ctx.drawImage(mapImg, camera.viewX, camera.viewY, camera.mapW, camera.mapH);
    } else {
      ctx.fillStyle = '#5ba34f';
      ctx.fillRect(0, 0, camera.canvasW, camera.canvasH);
    }

    const scale = getScale();
    ctx.save();
    for (let i = 0; i < sparkles.length; i++) {
      const s = sparkles[i];
      const rx = 0.40 + s.t * 0.58 + s.offset;
      const ry = 0.02 + s.t * 0.50 - s.offset * 0.5;
      if (!pointInPolygon(rx, ry, RIVER_POLYGON) || pointInIsland(rx, ry) || pointInBridge(rx, ry)) continue;
      const alpha = Math.max(0, Math.sin(ambientTime * s.speed + s.phase));
      if (alpha < 0.2) continue;
      const p = worldToScreen(rx, ry);
      ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.78).toFixed(2)})`;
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

    drawInteractivePads(ctx, scale);
  }

  function drawSessionTint(ctx, tintColor) {
    if (!tintColor) return;
    ctx.save();
    ctx.fillStyle = tintColor;
    ctx.fillRect(0, 0, camera.canvasW, camera.canvasH);
    ctx.restore();
  }

  function drawInteractivePads(ctx, scale) {
    const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 3.6);

    const mb = LANDMARKS.bounceMushroom;
    const mp = worldToScreen(mb.x, mb.y);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 234, 110, ${(0.45 + pulse * 0.45).toFixed(2)})`;
    ctx.lineWidth = 3.5 * scale;
    ctx.beginPath();
    ctx.ellipse(mp.x, mp.y + 8 * scale, (44 + pulse * 8) * scale, (24 + pulse * 4) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `900 ${Math.max(11, Math.round(14 * scale))}px "Fredoka", "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(65, 26, 7, 0.85)';
    ctx.fillStyle = '#fff5b8';
    ctx.strokeText('BOUNCE! ⤴', mp.x, mp.y - 42 * scale - pulse * 3);
    ctx.fillText('BOUNCE! ⤴', mp.x, mp.y - 42 * scale - pulse * 3);

    const rp = LANDMARKS.islandReturnPad;
    const rpos = worldToScreen(rp.x, rp.y);
    const grad = ctx.createRadialGradient(rpos.x, rpos.y, 2 * scale, rpos.x, rpos.y, 32 * scale);
    grad.addColorStop(0, `rgba(180, 250, 255, ${(0.75 + pulse * 0.25).toFixed(2)})`);
    grad.addColorStop(0.55, `rgba(92, 214, 255, ${(0.35 + pulse * 0.25).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(92, 214, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(rpos.x, rpos.y, 32 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#dffbff';
    ctx.strokeStyle = 'rgba(18, 56, 86, 0.85)';
    ctx.strokeText('HOP BACK ⤵', rpos.x, rpos.y - 20 * scale - pulse * 2);
    ctx.fillText('HOP BACK ⤵', rpos.x, rpos.y - 20 * scale - pulse * 2);
    ctx.restore();
  }

  function drawMissionZones(ctx, mission, time) {
    if (!mission || !mission.zones) return;
    const scale = getScale();
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.8);

    mission.zones.forEach((z) => {
      const pos = worldToScreen(z.x, z.y);
      const rx = z.radius * camera.mapW;
      const ry = rx * 0.56;
      const isBlockedNow = mission.owlBlock && mission.owlBlock.zoneId === z.id && mission.owlBlock.timer > 0;

      ctx.save();

      // 1. Ground Magic Circle
      if (z.state === 'cleared') {
        ctx.fillStyle = 'rgba(90, 232, 120, 0.14)';
        ctx.strokeStyle = 'rgba(100, 245, 130, 0.72)';
        ctx.lineWidth = 3 * scale;
      } else if (z.state === 'active') {
        ctx.fillStyle = `rgba(82, 210, 255, ${(0.14 + pulse * 0.1).toFixed(2)})`;
        ctx.strokeStyle = `rgba(255, 232, 92, ${(0.75 + pulse * 0.25).toFixed(2)})`;
        ctx.lineWidth = 4 * scale;
      } else {
        // Locked / unvisited zones all look equally mysterious (never spoiling which one is the clue target!)
        ctx.fillStyle = `rgba(255, 206, 110, ${(0.1 + pulse * 0.06).toFixed(2)})`;
        ctx.strokeStyle = `rgba(255, 224, 132, ${(0.55 + pulse * 0.25).toFixed(2)})`;
        ctx.lineWidth = 3 * scale;
        ctx.setLineDash([10 * scale, 6 * scale]);
      }

      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Owl Sage Shimmering Barrier when child tries a wrong zone
      if (isBlockedNow) {
        ctx.fillStyle = `rgba(115, 212, 255, ${(0.22 + pulse * 0.12).toFixed(2)})`;
        ctx.strokeStyle = '#fff08a';
        ctx.lineWidth = 4.5 * scale;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, rx * 1.06, ry * 1.06, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 3. Cel-Shaded Wooden Number Signpost at upper-left rim of clearing
      const postX = pos.x - rx * 0.52;
      const postY = pos.y - ry * 0.62;
      const pw = 48 * scale;
      const ph = 34 * scale;

      // Ground shadow under post
      ctx.fillStyle = 'rgba(25, 36, 16, 0.34)';
      ctx.beginPath();
      ctx.ellipse(postX, postY + 14 * scale, 14 * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden pole
      ctx.fillStyle = '#75411c';
      ctx.strokeStyle = '#3f1e0a';
      ctx.lineWidth = 2.5 * scale;
      ctx.fillRect(postX - 4 * scale, postY - 8 * scale, 8 * scale, 22 * scale);
      ctx.strokeRect(postX - 4 * scale, postY - 8 * scale, 8 * scale, 22 * scale);

      // Signboard plaque
      const bgGrad = ctx.createLinearGradient(postX, postY - ph - 6 * scale, postX, postY - 6 * scale);
      if (z.state === 'cleared') {
        bgGrad.addColorStop(0, '#5de06d');
        bgGrad.addColorStop(1, '#218c38');
      } else if (z.state === 'active') {
        bgGrad.addColorStop(0, '#59c9ff');
        bgGrad.addColorStop(1, '#1d6fd4');
      } else {
        bgGrad.addColorStop(0, '#b56c31');
        bgGrad.addColorStop(1, '#753d16');
      }
      ctx.fillStyle = bgGrad;
      ctx.strokeStyle = '#3f1e0a';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.roundRect(postX - pw * 0.5, postY - ph - 6 * scale, pw, ph, 9 * scale);
      ctx.fill();
      ctx.stroke();

      // Bold Zone Number (or Checkmark + Number)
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
    ctx.save();

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      const pos = worldToScreen(p.x, p.y);
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = 'rgba(255, 198, 222, 0.82)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * scale, p.size * 0.58 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      const fx = f.baseX + Math.cos(ambientTime * f.speed + f.phase) * f.radius;
      const fy = f.baseY + Math.sin(ambientTime * f.speed * 1.3 + f.phase) * f.radius * 0.7;
      const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(ambientTime * 3.1 + f.phase));
      const pos = worldToScreen(fx, fy);
      ctx.fillStyle = `rgba(255, 244, 150, ${(glow * 0.78).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, (2.2 + glow * 2.2) * scale, 0, Math.PI * 2);
      ctx.fill();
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

    drawPoly(WINDMILL_POLYGON, 'rgba(255, 65, 65, 0.28)', '#ff4d4d', 'WINDMILL SOLID');
    drawPoly(RIVER_POLYGON, 'rgba(40, 155, 255, 0.28)', '#38b6ff', 'RIVER WATER');
    drawPoly(BRIDGE_POLYGON, 'rgba(72, 235, 110, 0.38)', '#4dff79', 'BRIDGE WALKABLE');

    const isl = LANDMARKS.riverIsland;
    const islp = worldToScreen(isl.cx, isl.cy);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(islp.x, islp.y, isl.rx * camera.mapW, isl.ry * camera.mapH, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(140, 255, 80, 0.30)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#9dff52';
    ctx.stroke();

    // Draw 6 Mission Zone debug tags
    const zList = mission && mission.zones ? mission.zones : MISSION_ZONES;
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

    // Bounce mushroom + flight arc
    const mb = LANDMARKS.bounceMushroom;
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

    // Live cursor & hero normalized coordinates box (clear of virtual joystick)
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
    ctx.fillText('DEBUG CALIBRATION (Press D to hide)', panelX + 10, panelY + 20);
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

  return {
    LANDMARKS,
    MISSION_ZONES,
    WINDMILL_POLYGON,
    RIVER_POLYGON,
    BRIDGE_POLYGON,
    CRATE_SPOTS,
    camera,
    isWalkable,
    pointInIsland,
    pointInBridge,
    resolveMovement,
    triggerShake,
    snapCamera,
    updateCamera,
    worldToScreen,
    screenToWorld,
    getScale,
    updateAmbient,
    drawBackground,
    drawSessionTint,
    drawMissionZones,
    drawForegroundAmbient,
    drawDebugOverlay,
  };
})();
