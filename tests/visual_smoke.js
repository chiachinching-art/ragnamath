/* ============================================================================
   tests/visual_smoke.js — Zero-Dependency Visual-Regression Smoke Runner
   Boots an ephemeral local server, launches headless Chrome/Edge via CDP,
   verifies zero console/network/image/layout errors at Desktop (1280×720) and
   Mobile Landscape (844×390), and captures screenshots + an HTML contact sheet
   for the HUD, Coin Shop, Parent Report, and all 5 Biomes.

   Usage:
     node tests/visual_smoke.js
     node tests/visual_smoke.js --out .visual-smoke
   ============================================================================ */
'use strict';

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
};

const VIEWPORTS = [
  {
    name: 'desktop',
    label: 'Desktop (1280×720)',
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
    hasTouch: false,
  },
  {
    name: 'mobile',
    label: 'Mobile Landscape (844×390)',
    width: 844,
    height: 390,
    deviceScaleFactor: 2,
    mobile: true,
    hasTouch: true,
  },
];

const SCREENS = [
  { id: '00_start_page', label: 'Start Page — Title & Profiles', kind: 'modal', modalId: 'startPage' },
  { id: '01_hud_windmill_meadow', label: 'HUD — Windmill Meadow (Map 1)', kind: 'hud', biomeId: 'windmill_meadow', session: 1 },
  { id: '01b_hud_clue_prompt', label: 'HUD — Clue Hunt Signpost Prompt', kind: 'hud_clue', biomeId: 'windmill_meadow', session: 1 },
  { id: '01c_hud_tutorial_gear_badge', label: 'HUD — Guided Tutorial + Gear Badge', kind: 'hud_tutorial', biomeId: 'windmill_meadow', session: 1 },
  { id: '01d_picture_guide', label: 'Picture Guide Book — Deep Links', kind: 'modal', modalId: 'startHowPanel' },
  { id: '01e_daily_stars', label: 'Daily Stars 1/3/5', kind: 'modal', modalId: 'dailyModal' },
  { id: '01f_story_quests', label: 'Owl & Sparky Story Quests', kind: 'modal', modalId: 'storyModal' },
  { id: '01g_spelling_missing', label: 'Spelling Battle — Missing Vowel (Picture + Say Again)', kind: 'spelling_modal', level: 1, word: 'CAT' },
  { id: '01h_spelling_fullword', label: 'Spelling Battle — Level 10 Boss Word (4-Choice)', kind: 'spelling_modal', level: 10, word: 'STRAWBERRY' },
  { id: '02_shop_modal', label: 'Coin Shop Modal', kind: 'modal', modalId: 'shopModal' },
  { id: '02d_star_booth', label: 'Star Booth — Shiny Forge, Trails & Titles', kind: 'star_booth', modalId: 'shopModal' },
  { id: '02e_story_riddle', label: 'Everyday Story Riddle Math Modal', kind: 'story_riddle' },
  { id: '02f_phonics_hint', label: 'Spelling Hint — Tappable Phonics Chunks', kind: 'phonics_hint' },
  { id: '02g_starlight_camp', label: 'Cosy Starlight Camp — Boss Buddies & Trophies', kind: 'camp_modal', modalId: 'campModal' },
  { id: '02h_penguin_pairs', label: 'Bonus Island Mini-Game — Penguin Pairs', kind: 'minigame_modal', modalId: 'miniGameModal' },
  { id: '02i_family_photo', label: 'Start Screen — 3-Sibling Family Campfire Photo', kind: 'family_photo', modalId: 'familyPhotoModal' },
  { id: '02b_card_drop', label: 'Monster Card Drop Reveal', kind: 'modal', modalId: 'cardDropModal' },
  { id: '02c_victory_summary', label: 'Session Summary — Coins/Cards/Gear Goal', kind: 'modal', modalId: 'victoryModal' },
  { id: '03_parent_report', label: 'Parent Progress Report', kind: 'modal', modalId: 'parentModal' },
  { id: '04_biome_arctic_pairs', label: 'Arctic Pairs (Map 2)', kind: 'biome', biomeId: 'arctic_pairs', session: 2 },
  { id: '05_biome_mushroom_forest', label: 'Mushroom Forest (Map 3)', kind: 'biome', biomeId: 'mushroom_forest', session: 3 },
  { id: '06_biome_crystal_cave', label: 'Crystal Cave (Map 4)', kind: 'biome', biomeId: 'crystal_cave', session: 4 },
  { id: '07_biome_dragon_castle', label: 'Dragon Castle (Map 5)', kind: 'biome', biomeId: 'dragon_castle', session: 5 },
];

function parseArgs(argv) {
  let outDir = path.join(ROOT, '.visual-smoke');
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return { outDir };
}

function findBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = process.platform === 'win32'
    ? [
        path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env.LocalAppData || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      ]
    : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
        ]
      : [
          '/usr/bin/google-chrome',
          '/usr/bin/google-chrome-stable',
          '/usr/bin/chromium',
          '/usr/bin/chromium-browser',
          '/usr/bin/microsoft-edge',
        ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  throw new Error('Could not locate Chrome or Edge executable. Set CHROME_PATH to a Chromium-based browser.');
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const serverErrors = [];
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url, 'http://127.0.0.1');
        let relPath = decodeURIComponent(reqUrl.pathname);
        if (relPath === '/') relPath = '/index.html';
        const safePath = path.normalize(path.join(ROOT, relPath));
        if (!safePath.startsWith(ROOT)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (!fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
          serverErrors.push(`404 ${reqUrl.pathname}`);
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(safePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store',
        });
        fs.createReadStream(safePath).pipe(res);
      } catch (err) {
        serverErrors.push(`500 ${req.url}: ${err.message}`);
        res.writeHead(500);
        res.end('Internal error');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}`, serverErrors });
    });
  });
}

function launchHeadlessBrowser(exePath) {
  return new Promise((resolve, reject) => {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'starlight-smoke-'));
    const args = [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-extensions',
      '--mute-audio',
      '--window-size=1280,720',
      'about:blank',
    ];
    const child = spawn(exePath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderrBuf = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill();
        reject(new Error(`Timed out waiting for DevTools endpoint. stderr:\n${stderrBuf}`));
      }
    }, 15000);

    child.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/[^\s]+)/);
      if (match && !settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ child, port: Number(match[2]), userDataDir });
      }
    });

    child.on('exit', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Browser exited prematurely (code ${code}). stderr:\n${stderrBuf}`));
      }
    });
  });
}

async function connectPageCdp(port) {
  if (typeof WebSocket !== 'function') {
    throw new Error('Node.js 22+ with built-in WebSocket is required for tests/visual_smoke.js');
  }
  const targetsResp = await fetch(`http://127.0.0.1:${port}/json/list`);
  const targets = await targetsResp.json();
  const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  if (!pageTarget) {
    throw new Error('No inspectable page target found in headless browser');
  }

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(String(event.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
    } else if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method)) fn(msg.params);
    }
  });

  return {
    send(method, params = {}) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    on(method, fn) {
      if (!listeners.has(method)) listeners.set(method, []);
      listeners.get(method).push(fn);
    },
    close() {
      try { ws.close(); } catch (_) {}
    },
  };
}

async function evaluate(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    const desc = res.exceptionDetails.exception
      ? res.exceptionDetails.exception.description
      : res.exceptionDetails.text;
    throw new Error(`Page evaluation error: ${desc}`);
  }
  return res.result ? res.result.value : undefined;
}

async function waitForCondition(cdp, fnBody, timeoutMs = 15000, label = 'condition') {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ok = await evaluate(cdp, `(() => { ${fnBody} })()`);
    if (ok) return;
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`Timed out after ${timeoutMs}ms waiting for ${label}`);
}

async function waitFrames(cdp, count = 3) {
  await evaluate(
    cdp,
    `new Promise((resolve) => {
      let n = ${count};
      const tick = () => { if (--n <= 0) resolve(true); else requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    })`
  );
}

async function inspectScreenHealth(cdp, screen) {
  return evaluate(
    cdp,
    `(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const issues = [];

      // 1. Canvas rendered with valid size
      const canvas = document.getElementById('gameCanvas');
      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        issues.push('gameCanvas has zero dimensions');
      }

      // 2. No broken visible <img> elements
      const imgs = Array.from(document.querySelectorAll('img'));
      for (const img of imgs) {
        const style = window.getComputedStyle(img);
        const rect = img.getBoundingClientRect();
        if (style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0) {
          if (!img.complete || img.naturalWidth === 0) {
            issues.push('Broken image: ' + (img.getAttribute('src') || img.id));
          }
        }
      }

      // 3. No unintended horizontal document overflow
      if (document.documentElement.scrollWidth > vw + 2) {
        issues.push('Horizontal overflow: scrollWidth=' + document.documentElement.scrollWidth + ' > innerWidth=' + vw);
      }

      const rectOf = (el) => {
        if (!el) return null;
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return null;
        const r = el.getBoundingClientRect();
        return (r.width > 0 && r.height > 0) ? r : null;
      };

      const overlapArea = (a, b) => {
        const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return ox * oy;
      };

      const kind = ${JSON.stringify(screen.kind)};
      const modalId = ${JSON.stringify(screen.modalId || '')};

      if (kind === 'hud' || kind === 'hud_clue' || kind === 'biome') {
        const topLeft = rectOf(document.querySelector('.hud-top-left'));
        const topCenter = rectOf(document.querySelector('.hud-top-center'));
        const topRight = rectOf(document.querySelector('.hud-top-right'));

        [['hud-top-left', topLeft], ['hud-top-center', topCenter], ['hud-top-right', topRight]].forEach(([name, r]) => {
          if (!r) {
            issues.push('Missing visible HUD region: ' + name);
            return;
          }
          if (r.left < -2 || r.right > vw + 2 || r.top < -2 || r.bottom > vh + 2) {
            issues.push(name + ' clips outside viewport (' + Math.round(r.left) + ',' + Math.round(r.top) + ' -> ' + Math.round(r.right) + ',' + Math.round(r.bottom) + ' in ' + vw + 'x' + vh + ')');
          }
        });

        if (topLeft && topCenter && overlapArea(topLeft, topCenter) > 16) {
          issues.push('HUD overlap: .hud-top-left overlaps .hud-top-center');
        }
        if (topCenter && topRight && overlapArea(topCenter, topRight) > 16) {
          issues.push('HUD overlap: .hud-top-center overlaps .hud-top-right');
        }
        if (topLeft && topRight && overlapArea(topLeft, topRight) > 16) {
          issues.push('HUD overlap: .hud-top-left overlaps .hud-top-right');
        }

        // Mission plaque containment & full clue visibility (no hidden/ellipsis math prompts)
        const plaqueEl = document.getElementById('missionPlaque');
        const plaqueRect = rectOf(plaqueEl);
        if (plaqueRect) {
          ['missionSessionTitle', 'missionStagePips', 'feverBanner', 'missionClueText', 'clueHintBtn'].forEach((id) => {
            const el = document.getElementById(id);
            const r = rectOf(el);
            if (r && (r.right > plaqueRect.right + 2 || r.left < plaqueRect.left - 2)) {
              issues.push('Mission plaque overflow: #' + id + ' extends outside #missionPlaque (' + Math.round(r.right) + ' > ' + Math.round(plaqueRect.right) + ')');
            }
          });
        }
        const clueEl = document.getElementById('missionClueText');
        if (clueEl && rectOf(clueEl)) {
          const clueStyle = window.getComputedStyle(clueEl);
          if (clueStyle.textOverflow === 'ellipsis') {
            issues.push('#missionClueText must not truncate with text-overflow: ellipsis');
          }
          if (clueEl.scrollWidth > clueEl.clientWidth + 1) {
            issues.push('#missionClueText is horizontally clipped (scrollWidth=' + clueEl.scrollWidth + ' > clientWidth=' + clueEl.clientWidth + ')');
          }
          if (kind === 'hud_clue') {
            if (!(clueEl.textContent || '').includes('10 × 9 = ?')) {
              issues.push('#missionClueText missing full clue equation');
            }
            const isMobileHud = vw <= 960 || vh <= 520;
            if (isMobileHud) {
              if (!rectOf(document.getElementById('missionExpandBtn'))) {
                issues.push('#missionExpandBtn must be visible on mobile landscape');
              }
              if (!rectOf(document.getElementById('hudBagToggleBtn'))) {
                issues.push('#hudBagToggleBtn must be visible on mobile landscape');
              }
              if (!rectOf(document.getElementById('hudMenuToggleBtn'))) {
                issues.push('#hudMenuToggleBtn must be visible on mobile landscape');
              }
              if (!rectOf(document.getElementById('fullscreenBtn'))) {
                issues.push('#fullscreenBtn must remain always visible on mobile landscape');
              }
              if (plaqueRect && plaqueRect.height > 48) {
                issues.push('Collapsed mobile #missionPlaque too tall (' + Math.round(plaqueRect.height) + 'px > 48px)');
              }
            } else if (!rectOf(document.getElementById('clueHintBtn'))) {
              issues.push('#clueHintBtn must be visible during clue phase');
            }
          }
        }

        const expectedBiome = ${JSON.stringify(screen.biomeId || '')};
        if (expectedBiome && window.__STARLIGHT__ && window.__STARLIGHT__.state) {
          if (window.__STARLIGHT__.state.biomeId !== expectedBiome) {
            issues.push('Expected biome ' + expectedBiome + ', got ' + window.__STARLIGHT__.state.biomeId);
          }
        }
      } else if (kind === 'spelling_modal') {
        const bar = document.getElementById('mathBar');
        const barRect = rectOf(bar);
        if (!barRect) {
          issues.push('Spelling battle modal #mathBar is not visible');
        } else {
          if (barRect.left < -2 || barRect.right > vw + 2 || barRect.top < -2 || barRect.bottom > vh + 2) {
            issues.push('Spelling #mathBar overflows viewport (' + Math.round(barRect.left) + ',' + Math.round(barRect.top) + ' -> ' + Math.round(barRect.right) + ',' + Math.round(barRect.bottom) + ' in ' + vw + 'x' + vh + ')');
          }
          const badge = document.getElementById('spellingPictureBadge');
          const badgeRect = rectOf(badge);
          if (!badgeRect) issues.push('Spelling #spellingPictureBadge is not visible');
          const speakBtn = document.getElementById('voiceSpeakBtn');
          const speakRect = rectOf(speakBtn);
          if (!speakRect) issues.push('Spelling Say Again #voiceSpeakBtn is not visible');
          const btns = Array.from(document.querySelectorAll('#mathAnswersRow .answer-btn'));
          if (btns.length !== 4) issues.push('Expected 4 spelling answer buttons, found ' + btns.length);
          btns.forEach((btn, idx) => {
            const br = rectOf(btn);
            if (!br) {
              issues.push('Spelling answer button #' + (idx + 1) + ' is not visible');
              return;
            }
            if (br.right > barRect.right + 2 || br.left < barRect.left - 2) {
              issues.push('Spelling answer button #' + (idx + 1) + ' overflows #mathBar');
            }
            const val = btn.querySelector('.ans-val');
            if (val && val.scrollWidth > val.clientWidth + 2) {
              issues.push('Spelling choice #' + (idx + 1) + ' text clipped: ' + val.textContent + ' (' + val.scrollWidth + ' > ' + val.clientWidth + ')');
            }
          });
        }
      } else if (kind === 'story_riddle') {
        const bar = document.getElementById('mathBar');
        const sub = document.getElementById('mathSubHintLine');
        const barRect = rectOf(bar);
        if (!barRect) issues.push('Story Riddle #mathBar is not visible');
        else if (barRect.left < -2 || barRect.right > vw + 2 || barRect.top < -2 || barRect.bottom > vh + 2) {
          issues.push('Story Riddle #mathBar overflows viewport');
        }
        if (!sub || !rectOf(sub) || !sub.classList.contains('is-story-riddle') || (sub.textContent || '').trim().length < 12) {
          issues.push('Story Riddle prompt not visible in #mathSubHintLine');
        }
      } else if (kind === 'phonics_hint') {
        const hintCard = document.getElementById('hintCard');
        const hRect = rectOf(hintCard);
        if (!hRect) issues.push('Phonics Hint #hintCard is not visible');
        const chunkBtns = document.querySelectorAll('#hintVisual .phonics-chunk-btn');
        if (chunkBtns.length < 2) issues.push('Expected >= 2 tappable phonics chunk buttons, found ' + chunkBtns.length);
      } else if ((kind === 'modal' || kind === 'star_booth' || kind === 'camp_modal' || kind === 'minigame_modal' || kind === 'family_photo') && modalId) {
        const backdrop = document.getElementById(modalId);
        if (!backdrop || backdrop.classList.contains('hidden')) {
          issues.push('Modal #' + modalId + ' is not visible');
        } else {
          const dialog = backdrop.querySelector('.wood-panel, .modal-card, .shop-modal-card, .parent-modal-card') || backdrop.firstElementChild;
          const r = rectOf(dialog);
          if (!r) {
            issues.push('Modal #' + modalId + ' dialog body has zero size');
          } else if (r.left < -4 || r.right > vw + 4 || r.top < -4 || r.bottom > vh + 4) {
            issues.push('Modal #' + modalId + ' overflows viewport (' + Math.round(r.width) + 'x' + Math.round(r.height) + ' in ' + vw + 'x' + vh + ')');
          }
          if (modalId === 'shopModal') {
            const preview = document.getElementById('shopPreviewCanvas');
            if (!preview || preview.width === 0 || preview.height === 0) {
              issues.push('Coin Shop #shopPreviewCanvas did not initialize');
            }
            const finModal = document.getElementById('finisherPreviewModal');
            if (finModal) {
              const shopZ = parseInt(getComputedStyle(backdrop).zIndex || '0', 10);
              const finZ = parseInt(getComputedStyle(finModal).zIndex || '0', 10);
              if (!(finZ > shopZ)) {
                issues.push('Finisher Preview modal z-index (' + finZ + ') must exceed Shop modal z-index (' + shopZ + ')');
              }
            }
          }
          if (modalId === 'parentModal') {
            const text = backdrop.innerText || '';
            if (text.includes('1234')) {
              issues.push('Parent modal leaked hardcoded default PIN 1234');
            }
          }
        }
      }

      return {
        viewport: vw + 'x' + vh,
        biomeId: window.__STARLIGHT__ && window.__STARLIGHT__.state ? window.__STARLIGHT__.state.biomeId : null,
        issues,
      };
    })()`
  );
}

async function captureViewport(cdp, baseUrl, viewport, outDir) {
  const vpDir = path.join(outDir, viewport.name);
  fs.mkdirSync(vpDir, { recursive: true });

  const consoleErrors = [];
  const pageExceptions = [];
  const failedRequests = [];

  const onConsole = (p) => {
    if (p.type === 'error') {
      const msg = (p.args || []).map((a) => a.value || a.description || '').join(' ');
      consoleErrors.push(msg || 'console.error');
    }
  };
  const onException = (p) => {
    const d = p.exceptionDetails || {};
    pageExceptions.push((d.exception && d.exception.description) || d.text || 'Uncaught exception');
  };
  const onResponse = (p) => {
    if (p.response && p.response.url && p.response.url.startsWith(baseUrl) && p.response.status >= 400) {
      failedRequests.push(`${p.response.status} ${p.response.url}`);
    }
  };
  const onFailed = (p) => {
    if (p.errorText && p.errorText !== 'net::ERR_ABORTED') {
      failedRequests.push(`${p.errorText} (${p.type || 'resource'})`);
    }
  };

  cdp.on('Runtime.consoleAPICalled', onConsole);
  cdp.on('Runtime.exceptionThrown', onException);
  cdp.on('Network.responseReceived', onResponse);
  cdp.on('Network.loadingFailed', onFailed);

  await cdp.send('Storage.clearDataForOrigin', {
    origin: baseUrl,
    storageTypes: 'local_storage,session_storage,cache_storage,service_workers',
  }).catch(() => {});

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: viewport.deviceScaleFactor,
    mobile: viewport.mobile,
    screenWidth: viewport.width,
    screenHeight: viewport.height,
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', {
    enabled: viewport.hasTouch,
    maxTouchPoints: viewport.hasTouch ? 5 : 1,
  });

  await cdp.send('Page.navigate', { url: `${baseUrl}/index.html` });
  await waitForCondition(
    cdp,
    `const ov = document.getElementById('loadingOverlay');
     return !!(window.__STARLIGHT__ && window.__STARLIGHT__.state && window.StarlightUI && ov && (ov.classList.contains('hidden') || getComputedStyle(ov).display === 'none' || getComputedStyle(ov).opacity === '0'));`,
    20000,
    `${viewport.name} initial load`
  );
  // Dismiss rotate overlay if somehow visible and unlock all biomes for smoke tour
  await evaluate(
    cdp,
    `(() => {
      const rot = document.getElementById('rotateOverlay');
      if (rot) rot.classList.add('hidden');
      if (window.StarlightMath && window.StarlightMath.setUnlockAll) {
        window.StarlightMath.setUnlockAll(true);
      }
      return true;
    })()`
  );
  await waitFrames(cdp, 4);

  const results = [];
  for (const screen of SCREENS) {
    if (screen.kind === 'hud') {
      await evaluate(
        cdp,
        `(async () => {
          window.StarlightUI.closeStartPage();
          window.StarlightUI.closeAllOverlays();
          if (window.__STARLIGHT__.state.biomeId !== 'windmill_meadow') {
            await window.__STARLIGHT__.startSession(1, { biomeId: 'windmill_meadow' });
          }
          return true;
        })()`
      );
    } else if (screen.kind === 'hud_clue') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage(); window.StarlightUI.closeAllOverlays();
          const st = window.__STARLIGHT__.state;
          st.mission.phase = 'clue';
          st.mission.activeClue = { prompt: '10 × 9 = ?', answer: 90 };
          st.hero.comboCount = 2;
          return true;
        })()`
      );
    } else if (screen.kind === 'hud_tutorial') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage(); window.StarlightUI.closeAllOverlays();
          window.StarlightStorage.updateSection('profile', { tutorialDone: false, tutorialStep: 2, gearReminderItemId: null });
          const st = window.__STARLIGHT__.state;
          st.hero.coins = 20;
          window.StarlightStorage.updateHero({ coins: 20 });
          return true;
        })()`
      );
    } else if (screen.kind === 'spelling_modal') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage();
          window.StarlightUI.closeAllOverlays();
          const prob = window.StarlightSpelling.generateSpellingProblem(${JSON.stringify(screen.level)}, { forcedWord: ${JSON.stringify(screen.word)} });
          window.StarlightUI.openMathChallenge({
            context: 'encounter',
            skillType: 'encounter',
            badgeKey: 'encounter',
            badgeText: '🔤 SPELL TO STRIKE!',
            problem: prob,
          });
          return true;
        })()`
      );
      await new Promise((r) => setTimeout(r, 260));
    } else if (screen.modalId === 'startHowPanel') {
      await evaluate(cdp, 'window.StarlightUI.openGuideBook(); true;');
    } else if (screen.modalId === 'dailyModal') {
      await evaluate(cdp, 'window.StarlightUI.closeStartPage(); window.StarlightDaily.recordMathSolve(3); window.StarlightUI.openDailyModal(); true;');
    } else if (screen.modalId === 'storyModal') {
      await evaluate(cdp, 'window.StarlightUI.closeStartPage(); window.StarlightUI.openStoryModal(); true;');
    } else if (screen.kind === 'star_booth') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage();
          window.StarlightStorage.updateHero({ starCards: 12 });
          window.StarlightCollection.recordDefeat('acorn', '2 × 3 = 6', { roll: 0.01 });
          window.StarlightUI.openShopModal();
          const tab = document.querySelector('#shopCategoryTabs [data-shop-group="starbooth"]');
          if (tab) {
            tab.click();
            tab.scrollIntoView({ inline: 'end', block: 'nearest' });
          }
          return true;
        })()`
      );
      await new Promise((r) => setTimeout(r, 120));
    } else if (screen.kind === 'story_riddle') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage();
          window.StarlightUI.closeAllOverlays();
          const prob = window.StarlightMath.generateFactProblem(4, 5);
          window.StarlightMath.attachStoryRiddle(prob, { force: true });
          window.StarlightUI.openMathChallenge({
            context: 'encounter',
            skillType: 'encounter',
            badgeKey: 'encounter',
            problem: prob,
          });
          return true;
        })()`
      );
      await new Promise((r) => setTimeout(r, 260));
    } else if (screen.kind === 'phonics_hint') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage();
          window.StarlightUI.closeAllOverlays();
          const prob = window.StarlightSpelling.generateSpellingProblem(7, { forcedWord: 'BUTTERFLY' });
          window.StarlightUI.openMathChallenge({
            context: 'encounter',
            skillType: 'encounter',
            badgeKey: 'encounter',
            problem: prob,
          });
          const hintBtn = document.getElementById('hintToggleBtn');
          if (hintBtn) hintBtn.click();
          return true;
        })()`
      );
      await new Promise((r) => setTimeout(r, 260));
    } else if (screen.kind === 'camp_modal') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage();
          window.StarlightStorage.markWorldCleared('windmill_meadow');
          window.StarlightStorage.markWorldCleared('arctic_pairs');
          window.StarlightCamp.openCampModal(window.__STARLIGHT__.state);
          return true;
        })()`
      );
      await new Promise((r) => setTimeout(r, 320));
    } else if (screen.kind === 'minigame_modal') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage();
          window.StarlightUI.closeAllOverlays();
          window.StarlightCamp.openIslandMiniGame('arctic_pairs', () => {}, window.__STARLIGHT__.state);
          return true;
        })()`
      );
    } else if (screen.kind === 'family_photo') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeAllOverlays();
          window.StarlightCamp.openFamilyPhotoModal();
          return true;
        })()`
      );
    } else if (screen.modalId === 'shopModal') {
      await evaluate(cdp, 'window.StarlightUI.openShopModal(); true;');
    } else if (screen.modalId === 'cardDropModal') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage(); window.StarlightUI.closeAllOverlays();
          const st = window.__STARLIGHT__.state;
          st.pendingCardDrops = [{
            monsterId: 'acorn', name: 'Acorn Rascal', sprite: 'monster_acorn',
            isNewCard: true, isDuplicate: false, copies: 1, discovered: 1, total: 20,
          }];
          window.StarlightUI.openNextCardDrop(st);
          return true;
        })()`
      );
    } else if (screen.modalId === 'victoryModal') {
      await evaluate(
        cdp,
        `(() => {
          window.StarlightUI.closeStartPage(); window.StarlightUI.closeAllOverlays();
          const st = window.__STARLIGHT__.state;
          st.hero.coins = 502; st.hero.starCards = 11;
          st.sessionStats = {
            coinsEarned: 632, speedBonusCoins: 177, starCardsEarned: 11,
            monstersDefeated: 24, cardsCollected: 9, newCards: 5, duplicateCards: 4,
            cardNames: ['Grumpy Turnip', 'Acorn Rascal', 'Bramble Boar', 'Crystal Pebble-Shell', 'Elder Pebble-Shell'],
            correctAnswers: 32, fastAnswers: 30, hintsUsed: 1,
          };
          window.StarlightUI.openVictoryModal({
            completion: window.StarlightMath.completeSession(1, 1),
            factsMastered: [
              '1 × 1 = 1', '1 × 2 = 2', '1 × 3 = 3', '1 × 4 = 4', '1 × 5 = 5',
              '1 × 6 = 6', '1 × 7 = 7', '1 × 8 = 8', '1 × 9 = 9', '1 × 10 = 10',
            ],
          }, st, true, true);
          return true;
        })()`
      );
    } else if (screen.modalId === 'parentModal') {
      await evaluate(cdp, 'window.StarlightUI.openParentModal(); true;');
    } else if (screen.kind === 'biome') {
      await evaluate(
        cdp,
        `(async () => {
          window.StarlightUI.closeStartPage(); window.StarlightUI.closeAllOverlays();
          await window.__STARLIGHT__.startSession(${screen.session}, { biomeId: ${JSON.stringify(screen.biomeId)}, silentToast: true });
          const biome = window.StarlightBiomes.getBiome(${JSON.stringify(screen.biomeId)});
          if (biome && biome.mapAsset && window.StarlightAssets && window.StarlightAssets.loadKeys) {
            await window.StarlightAssets.loadKeys([biome.mapAsset]);
          }
          return true;
        })()`
      );
    }

    await waitFrames(cdp, 5);
    const health = await inspectScreenHealth(cdp, screen);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const filePath = path.join(vpDir, `${screen.id}.png`);
    fs.writeFileSync(filePath, Buffer.from(shot.data, 'base64'));

    results.push({
      screen,
      filePath,
      relPath: `${viewport.name}/${screen.id}.png`,
      issues: health.issues,
    });
    const badge = health.issues.length === 0 ? 'PASS' : 'FAIL';
    console.log(`  [${viewport.name}] ${badge}: ${screen.label}${health.issues.length ? ' -> ' + health.issues.join('; ') : ''}`);
  }

  return { viewport, results, consoleErrors, pageExceptions, failedRequests };
}

function writeContactSheet(outDir, runs) {
  const byScreen = SCREENS.map((screen) => {
    const cells = runs.map((run) => {
      const hit = run.results.find((r) => r.screen.id === screen.id);
      const ok = hit && hit.issues.length === 0;
      const issueHtml = hit && hit.issues.length
        ? `<div class="issues">${hit.issues.map((i) => `<div>• ${escapeHtml(i)}</div>`).join('')}</div>`
        : '';
      return `
        <div class="shot">
          <div class="shot-meta">
            <span>${escapeHtml(run.viewport.label)}</span>
            <span class="badge ${ok ? 'pass' : 'fail'}">${ok ? 'PASS' : 'FAIL'}</span>
          </div>
          <a href="${hit.relPath}" target="_blank"><img src="${hit.relPath}" alt="${escapeHtml(screen.label)} (${escapeHtml(run.viewport.name)})" /></a>
          ${issueHtml}
        </div>`;
    }).join('');
    return `
      <section class="row">
        <h2>${escapeHtml(screen.label)}</h2>
        <div class="grid">${cells}</div>
      </section>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Starlight Meadows — Visual Smoke Contact Sheet</title>
<style>
  body { margin: 0; padding: 24px; font-family: system-ui, -apple-system, sans-serif; background: #141821; color: #f3f5fa; }
  h1 { margin: 0 0 6px; font-size: 22px; }
  .sub { margin: 0 0 24px; color: #9aa7bd; font-size: 13px; }
  .row { margin-bottom: 28px; background: #1c2331; border: 1px solid #2b354a; border-radius: 12px; padding: 16px; }
  .row h2 { margin: 0 0 12px; font-size: 16px; color: #ffd97d; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 16px; }
  .shot { background: #10151f; border-radius: 8px; padding: 10px; border: 1px solid #263044; }
  .shot-meta { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 12px; color: #c7d2e6; }
  .shot img { width: 100%; height: auto; border-radius: 6px; display: block; border: 1px solid #2e3b52; }
  .badge { padding: 2px 8px; border-radius: 999px; font-weight: 700; font-size: 11px; }
  .badge.pass { background: #1b4d33; color: #8ff0b8; }
  .badge.fail { background: #5c1f24; color: #ff9ea5; }
  .issues { margin-top: 8px; font-size: 12px; color: #ff9ea5; }
</style>
</head>
<body>
  <h1>Starlight Meadows — Visual Smoke Report</h1>
  <p class="sub">Generated ${new Date().toLocaleString()} · Desktop (1280×720) vs Mobile Landscape (844×390)</p>
  ${byScreen}
</body>
</html>`;

  const indexPath = path.join(outDir, 'index.html');
  fs.writeFileSync(indexPath, html, 'utf8');
  return indexPath;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function main() {
  const { outDir } = parseArgs(process.argv);
  fs.mkdirSync(outDir, { recursive: true });

  const browserExe = findBrowserExecutable();
  console.log(`Visual smoke starting with: ${path.basename(browserExe)}`);

  const { server, baseUrl, serverErrors } = await startStaticServer();
  const browser = await launchHeadlessBrowser(browserExe);
  let cdp = null;

  try {
    const runs = [];
    for (const vp of VIEWPORTS) {
      // Fresh CDP session per viewport avoids duplicate listeners across reloads
      if (cdp) cdp.close();
      cdp = await connectPageCdp(browser.port);
      await cdp.send('Page.enable');
      await cdp.send('Runtime.enable');
      await cdp.send('Network.enable');
      runs.push(await captureViewport(cdp, baseUrl, vp, outDir));
    }

    const reportPath = writeContactSheet(outDir, runs);
    let totalFailures = 0;

    for (const run of runs) {
      const screenIssues = run.results.reduce((acc, r) => acc + r.issues.length, 0);
      totalFailures += screenIssues + run.consoleErrors.length + run.pageExceptions.length + run.failedRequests.length;
      if (run.consoleErrors.length) {
        console.error(`  [${run.viewport.name}] Console errors:`, run.consoleErrors);
      }
      if (run.pageExceptions.length) {
        console.error(`  [${run.viewport.name}] Uncaught exceptions:`, run.pageExceptions);
      }
      if (run.failedRequests.length) {
        console.error(`  [${run.viewport.name}] Failed requests:`, run.failedRequests);
      }
    }
    if (serverErrors.length) {
      totalFailures += serverErrors.length;
      console.error('  [server] HTTP errors:', serverErrors);
    }

    const totalShots = runs.reduce((acc, r) => acc + r.results.length, 0);
    console.log(`\nContact sheet: ${reportPath}`);
    console.log(`VISUAL SMOKE SUMMARY: ${totalShots} screenshots captured, ${totalFailures} issue(s)`);
    if (totalFailures > 0) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    try { browser.child.kill(); } catch (_) {}
    server.close();
    await new Promise((r) => setTimeout(r, 250));
    try { fs.rmSync(browser.userDataDir, { recursive: true, force: true }); } catch (_) {}
  }
}

main().catch((err) => {
  console.error('Visual smoke failed:', err && err.stack ? err.stack : err);
  process.exit(1);
});
