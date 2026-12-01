(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.faq-list details').forEach((details) => {
    const summary = details.querySelector('summary');
    let expanded = details.open;
    let animation;

    function finish() {
      animation?.cancel();
      animation = null;
      details.open = expanded;
      details.style.height = '';
      details.style.overflow = '';
    }

    summary.addEventListener('click', (event) => {
      if (!details.animate) return;
      event.preventDefault();
      const startHeight = details.getBoundingClientRect().height;
      animation?.cancel();
      expanded = !expanded;
      details.dataset.expanded = String(expanded);
      summary.setAttribute('aria-expanded', String(expanded));
      if (reducedMotion.matches) {
        finish();
        return;
      }
      details.style.height = '';
      details.open = expanded;
      const endHeight = details.getBoundingClientRect().height;
      details.open = true;
      details.style.height = `${startHeight}px`;
      details.style.overflow = 'hidden';
      animation = details.animate([{ height: `${startHeight}px` }, { height: `${endHeight}px` }], {
        duration: 360,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
      animation.onfinish = finish;
    });
    reducedMotion.addEventListener('change', finish);
    window.addEventListener('resize', finish);
  });
})();
