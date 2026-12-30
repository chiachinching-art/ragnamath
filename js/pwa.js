/* ============================================================================
   js/pwa.js — Offline Service Worker Registration & Kid-Safe Install Prompt
   Gracefully supports Chrome/Edge/Android install prompt & iOS Home Screen hint
   ============================================================================ */
window.StarlightPWA = (function () {
  'use strict';

  let deferredPrompt = null;
  let installed = false;
  let swRegistered = false;
  let swRegistration = null;
  let hadController = false;
  let updatePending = false;
  let reloadingForUpdate = false;
  let updatePollTimer = null;
  let lastUpdateCheckMs = 0;
  let controllerListenerBound = false;
  const UPDATE_CHECK_COOLDOWN_MS = 60000;
  const listeners = new Set();

  function notify() {
    const st = getStatus();
    listeners.forEach((fn) => {
      try {
        fn(st);
      } catch (_) {}
    });
  }

  function detectInstalled() {
    if (typeof window === 'undefined') return false;
    try {
      if (window.navigator && window.navigator.standalone === true) return true;
      if (
        typeof window.matchMedia === 'function' &&
        (window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches)
      ) {
        return true;
      }
    } catch (_) {}
    return installed;
  }

  function isIosSafari() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isWebKit = /WebKit/.test(ua) && !/CriOS|FxiOS/.test(ua);
    return isIos && isWebKit;
  }

  function canRegisterSw() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
    if (typeof window === 'undefined' || !window.location) return false;
    const proto = window.location.protocol;
    return proto === 'https:' || proto === 'http:';
  }

  function isSafeToAutoReload() {
    if (typeof window === 'undefined') return true;
    const UI = window.StarlightUI;
    if (UI && UI.isMathActive && UI.isMathActive()) return false;
    const debugBridge = window.__STARLIGHT__;
    const gs = debugBridge && debugBridge.state ? debugBridge.state : null;
    if (gs) {
      if (gs.counterTiming && !gs.counterTiming.resolved) return false;
      if (gs.pendingBlockFinisher) return false;
      if (gs.boss && gs.boss.alive && (gs.boss.counterTurnTimer || 0) > 0) return false;
    }
    return true;
  }

  function performUpdateReload() {
    if (reloadingForUpdate) return;
    reloadingForUpdate = true;
    updatePending = false;
    if (updatePollTimer) {
      clearInterval(updatePollTimer);
      updatePollTimer = null;
    }
    try {
      if (window.StarlightStorage && window.StarlightStorage.saveNow) {
        window.StarlightStorage.saveNow();
      }
    } catch (_) {}
    try {
      if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') {
        window.location.reload();
      }
    } catch (_) {}
  }

  function maybeReloadForUpdate() {
    if (!updatePending || reloadingForUpdate) return false;
    if (isSafeToAutoReload()) {
      performUpdateReload();
      return true;
    }
    if (!updatePollTimer && typeof setInterval === 'function') {
      try {
        if (window.StarlightUI && window.StarlightUI.showToast) {
          window.StarlightUI.showToast('✨ New update ready! Refreshing right after this battle...');
        }
      } catch (_) {}
      updatePollTimer = setInterval(() => {
        if (!updatePending || reloadingForUpdate) {
          clearInterval(updatePollTimer);
          updatePollTimer = null;
          return;
        }
        if (isSafeToAutoReload()) {
          performUpdateReload();
        }
      }, 1500);
    }
    return false;
  }

  function checkForUpdate(force) {
    if (!swRegistration || typeof swRegistration.update !== 'function') return Promise.resolve(false);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(false);
    const now = Date.now();
    if (!force && now - lastUpdateCheckMs < UPDATE_CHECK_COOLDOWN_MS) {
      return Promise.resolve(false);
    }
    lastUpdateCheckMs = now;
    try {
      return swRegistration
        .update()
        .then(() => true)
        .catch(() => false);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function registerServiceWorker() {
    if (!canRegisterSw()) return Promise.resolve(false);
    try {
      hadController = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
      if (!controllerListenerBound && navigator.serviceWorker && typeof navigator.serviceWorker.addEventListener === 'function') {
        controllerListenerBound = true;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hadController) {
            hadController = true;
            return;
          }
          updatePending = true;
          notify();
          maybeReloadForUpdate();
        });
      }
      return navigator.serviceWorker
        .register('./sw.js')
        .then((reg) => {
          swRegistration = reg || null;
          swRegistered = true;
          lastUpdateCheckMs = Date.now();
          notify();
          return true;
        })
        .catch(() => false);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function handleBeforeInstallPrompt(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    deferredPrompt = e || null;
    notify();
  }

  function handleAppInstalled() {
    installed = true;
    deferredPrompt = null;
    notify();
  }

  async function triggerInstall() {
    if (!deferredPrompt || typeof deferredPrompt.prompt !== 'function') {
      return { ok: false, outcome: 'unavailable' };
    }
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = promptEvent.userChoice ? await promptEvent.userChoice : { outcome: 'accepted' };
      const outcome = (choice && choice.outcome) || 'dismissed';
      if (outcome === 'accepted') installed = true;
      notify();
      return { ok: outcome === 'accepted', outcome };
    } catch (_) {
      notify();
      return { ok: false, outcome: 'error' };
    }
  }

  function getStatus() {
    const isInst = detectInstalled();
    return {
      installed: isInst,
      canInstall: !isInst && !!deferredPrompt,
      swRegistered,
      updatePending,
      iosHint: !isInst && !deferredPrompt && isIosSafari(),
    };
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function init() {
    installed = detectInstalled();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.addEventListener('appinstalled', handleAppInstalled);
      window.addEventListener('focus', () => {
        if (updatePending) maybeReloadForUpdate();
        checkForUpdate(false);
      });
      window.addEventListener('online', () => {
        checkForUpdate(true);
      });
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          if (updatePending) maybeReloadForUpdate();
          checkForUpdate(false);
        }
      });
    }
    registerServiceWorker();
  }

  return {
    init,
    registerServiceWorker,
    checkForUpdate,
    handleBeforeInstallPrompt,
    handleAppInstalled,
    triggerInstall,
    getStatus,
    subscribe,
  };
})();
