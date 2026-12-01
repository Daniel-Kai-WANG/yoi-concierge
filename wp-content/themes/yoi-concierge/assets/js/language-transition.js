(() => {
  const STORAGE_KEY = 'yoi-language-transition';
  const COVER_DURATION = 260;
  const REVEAL_DURATION = 420;
  const RECOVERY_DELAY = 5000;
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let busy = false;
  let navigationTimer;
  let recoveryTimer;
  let cleanupTimer;

  function reset() {
    window.clearTimeout(navigationTimer);
    window.clearTimeout(recoveryTimer);
    window.clearTimeout(cleanupTimer);
    delete root.dataset.languageTransition;
    busy = false;
    const status = document.getElementById('language-transition-status');
    if (status) status.textContent = '';
  }

  function recover() {
    reset();
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  }

  try {
    const pending = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    sessionStorage.removeItem(STORAGE_KEY);
    if (
      pending?.url === location.href &&
      Date.now() - pending.time < 15000 &&
      !reducedMotion.matches
    ) {
      root.dataset.languageTransition = 'arriving';
      busy = true;
      recoveryTimer = window.setTimeout(recover, RECOVERY_DELAY);
    }
  } catch {}

  function reveal() {
    if (root.dataset.languageTransition !== 'arriving') return;
    const anchor = document.getElementById(location.hash.slice(1));
    anchor?.scrollIntoView({ behavior: 'instant', block: 'start' });
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => {
        if (root.dataset.languageTransition !== 'arriving') return;
        window.clearTimeout(recoveryTimer);
        root.dataset.languageTransition = 'revealing';
        cleanupTimer = window.setTimeout(reset, REVEAL_DURATION);
      }),
    );
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (root.dataset.languageTransition !== 'arriving') return;
    Promise.race([
      document.fonts?.ready || Promise.resolve(),
      new Promise((resolve) => window.setTimeout(resolve, 700)),
    ]).then(reveal, reveal);
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('.language-switch a');
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const destination = new URL(link.href);
    if (
      destination.origin !== location.origin ||
      destination.pathname === location.pathname ||
      reducedMotion.matches
    )
      return;
    if (busy) {
      event.preventDefault();
      return;
    }
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ url: destination.href, time: Date.now() }),
      );
    } catch {
      return;
    }
    event.preventDefault();
    busy = true;
    root.dataset.languageTransition = 'leaving';
    const status = document.getElementById('language-transition-status');
    if (status)
      status.textContent = root.lang.startsWith('en') ? 'Switching language…' : '正在切换语言…';
    navigationTimer = window.setTimeout(() => location.assign(destination.href), COVER_DURATION);
    recoveryTimer = window.setTimeout(recover, RECOVERY_DELAY);
  });

  window.addEventListener('pageswap', (event) => {
    if (root.dataset.languageTransition) event.viewTransition?.skipTransition();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) recover();
  });
})();
