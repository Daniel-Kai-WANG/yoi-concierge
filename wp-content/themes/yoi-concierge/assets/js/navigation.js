(() => {
  window.addEventListener('pageswap', (event) => {
    const destination = event.activation?.entry?.url;
    if (destination && new URL(destination).hash === '#site-footer') {
      event.viewTransition?.skipTransition();
    }
  });
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.mobile-navigation');
  if (!toggle || !menu) return;
  const english = document.documentElement.lang.startsWith('en');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let expanded = false;
  let animation;

  function setMenu(open, immediate = false) {
    const wasHidden = menu.hidden;
    const appearance = getComputedStyle(menu);
    const start = {
      opacity: wasHidden ? 0 : appearance.opacity,
      transform: wasHidden ? 'translateY(-10px)' : appearance.transform,
    };
    animation?.cancel();
    expanded = open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute(
      'aria-label',
      english ? (open ? 'Close menu' : 'Open menu') : open ? '关闭菜单' : '打开菜单',
    );
    menu.inert = !open;
    if (immediate || reducedMotion.matches || !menu.animate) {
      menu.hidden = !open;
      return;
    }
    menu.hidden = false;
    animation = menu.animate(
      [start, { opacity: open ? 1 : 0, transform: open ? 'translateY(0)' : 'translateY(-10px)' }],
      {
        duration: 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    );
    animation.onfinish = () => {
      menu.hidden = !expanded;
      animation = null;
    };
  }

  toggle.addEventListener('click', () => setMenu(!expanded));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && expanded) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (expanded && !event.target.closest('.site-header')) setMenu(false);
  });
  document.querySelector('.site-header').addEventListener('focusout', (event) => {
    if (expanded && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (event) => {
    if (event.matches) setMenu(false, true);
  });
  reducedMotion.addEventListener('change', () => setMenu(expanded, true));
})();
