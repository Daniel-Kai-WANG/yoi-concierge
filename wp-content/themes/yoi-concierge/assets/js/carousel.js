(() => {
  const INTERVAL = 6000;
  const TRANSITION = 900;
  const SWIPE_DISTANCE = 50;
  const hero = document.querySelector('.hero');
  const track = hero?.querySelector('.hero-slides');
  const slides = Array.from(track?.querySelectorAll('.hero-slide') || []);
  const controls = hero?.querySelector('.carousel-controls');
  if (slides.length < 2 || !controls) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const announcement = controls.querySelector('.slide-announcement');
  const english = document.documentElement.lang.startsWith('en');
  let current = 0;
  let busy = false;
  let paused = reducedMotion.matches;
  let hovering = false;
  let focused = false;
  let timer;
  let touchStart;
  let pending = null;

  const dots = slides.map((slide, index) => {
    slide.setAttribute('aria-hidden', String(index !== 0));
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', english ? `Show slide ${index + 1}` : `显示第 ${index + 1} 张`);
    dot.setAttribute('aria-pressed', String(index === 0));
    dot.addEventListener('click', () => {
      if (index === current && !busy) {
        paused = !paused;
        updateLabels();
        schedule();
      } else show(index, true);
    });
    controls.querySelector('.carousel-dots').append(dot);
    return dot;
  });

  function schedule() {
    window.clearTimeout(timer);
    if (!paused && !hovering && !focused && !document.hidden && !reducedMotion.matches) {
      timer = window.setTimeout(() => show((current + 1) % slides.length), INTERVAL);
    }
  }

  async function decodeSlide(index) {
    const image = slides[index].querySelector('img');
    if (!image) return false;
    image.loading = 'eager';
    try {
      await image.decode();
      return image.naturalWidth > 0;
    } catch {
      return false;
    }
  }

  function updateLabels() {
    dots.forEach((dot, index) => {
      const position = english
        ? `Slide ${index + 1} of ${slides.length}`
        : `第 ${index + 1} 张，共 ${slides.length} 张`;
      const action =
        paused || reducedMotion.matches
          ? english
            ? 'Resume slideshow'
            : '继续轮播'
          : english
            ? 'Pause slideshow'
            : '暂停轮播';
      const label =
        index === current && !reducedMotion.matches ? `${position} · ${action}` : position;
      dot.setAttribute('aria-label', label);
      dot.setAttribute('title', label);
    });
  }

  function finishTransition() {
    busy = false;
    const next = pending;
    pending = null;
    if (next !== null && next !== current) show(next, true);
    else schedule();
  }

  async function show(index, manual = false) {
    if (busy) {
      if (manual) pending = index;
      return;
    }
    if (index === current) return;
    busy = true;
    window.clearTimeout(timer);
    const ready = await decodeSlide(index);
    if (!ready) {
      if (manual)
        announcement.textContent = english
          ? 'Image unavailable. Please try another slide.'
          : '图片暂时无法加载，请切换其他图片。';
      finishTransition();
      return;
    }
    if (!manual && (paused || hovering || focused || document.hidden || reducedMotion.matches)) {
      finishTransition();
      return;
    }
    slides[current].classList.remove('is-active');
    slides[current].setAttribute('aria-hidden', 'true');
    dots[current].setAttribute('aria-pressed', 'false');
    current = index;
    slides[current].classList.add('is-active');
    slides[current].setAttribute('aria-hidden', 'false');
    dots[current].setAttribute('aria-pressed', 'true');
    updateLabels();
    if (manual)
      announcement.textContent = english
        ? `Slide ${current + 1} of ${slides.length}`
        : `第 ${current + 1} 张，共 ${slides.length} 张`;
    await new Promise((resolve) =>
      window.setTimeout(resolve, reducedMotion.matches ? 0 : TRANSITION),
    );
    finishTransition();
    decodeSlide((current + 1) % slides.length);
  }

  hero.addEventListener('mouseenter', () => {
    hovering = true;
    schedule();
  });
  hero.addEventListener('mouseleave', () => {
    hovering = false;
    schedule();
  });
  hero.addEventListener('focusin', () => {
    focused = true;
    schedule();
  });
  hero.addEventListener('focusout', (event) => {
    focused = hero.contains(event.relatedTarget);
    schedule();
  });
  hero.addEventListener('keydown', (event) => {
    if (!controls.contains(event.target)) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      show((current + (event.key === 'ArrowRight' ? 1 : slides.length - 1)) % slides.length, true);
    }
  });
  hero.addEventListener(
    'touchstart',
    (event) => {
      const touch = event.changedTouches[0];
      touchStart = { x: touch.clientX, y: touch.clientY };
    },
    { passive: true },
  );
  hero.addEventListener(
    'touchend',
    (event) => {
      if (!touchStart) return;
      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - touchStart.x;
      const deltaY = touch.clientY - touchStart.y;
      if (Math.abs(deltaX) > SWIPE_DISTANCE && Math.abs(deltaX) > Math.abs(deltaY)) {
        show((current + (deltaX < 0 ? 1 : slides.length - 1)) % slides.length, true);
      }
      touchStart = null;
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => {
    paused = reducedMotion.matches;
    updateLabels();
    schedule();
  });
  slides[0].classList.add('is-active');
  track.classList.add('is-ready');
  controls.hidden = false;
  updateLabels();
  schedule();
  decodeSlide(1);
})();
