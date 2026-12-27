/* ============================================================================
   js/pwa.js — Offline Service Worker Registration & Kid-Safe Install Prompt
   Gracefully supports Chrome/Edge/Android install prompt & iOS Home Screen hint
   ============================================================================ */
window.StarlightPWA = (function () {
  'use strict';

  let deferredPrompt = null;
  let installed = false;
  let swRegistered = false;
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

  function registerServiceWorker() {
    if (!canRegisterSw()) return Promise.resolve(false);
    try {
      return navigator.serviceWorker
        .register('./sw.js')
        .then(() => {
          swRegistered = true;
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
    }
    registerServiceWorker();
  }

  return {
    init,
    registerServiceWorker,
    handleBeforeInstallPrompt,
    handleAppInstalled,
    triggerInstall,
    getStatus,
    subscribe,
  };
})();
