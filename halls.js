// Компактные галереи залов: ручное перелистывание и нативный свайп.
(() => {
  document.querySelectorAll('.hall-carousel').forEach(gallery => {
    const track = gallery.querySelector('.hall-carousel__track');
    const slides = Array.from(track.querySelectorAll('.collage__item'));
    const controls = gallery.querySelector('.hall-carousel__controls');
    const prev = gallery.querySelector('[data-hall-dir="-1"]');
    const next = gallery.querySelector('[data-hall-dir="1"]');
    if (!slides.length) return;

    function visible() {
      const frame = track.getBoundingClientRect();
      return slides.map((slide, i) => ({ i, bounds: slide.getBoundingClientRect() }))
        .filter(({ bounds }) => Math.min(bounds.right, frame.right) - Math.max(bounds.left, frame.left) > bounds.width / 2)
        .map(({ i }) => i);
    }
    function sync() {
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    }
    function go(direction) {
      const first = visible()[0] || 0;
      const target = slides[Math.max(0, Math.min(slides.length - 1, first + direction))];
      track.scrollTo({
        left: track.scrollLeft + target.getBoundingClientRect().left - track.getBoundingClientRect().left,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
    }
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        go(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    track.addEventListener('scroll', sync, { passive: true });
    let drag = null;
    let suppressClick = false;
    track.addEventListener('dragstart', event => event.preventDefault());
    track.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      suppressClick = false;
      drag = { id: event.pointerId, x: event.clientX, left: track.scrollLeft, moved: false };
    });
    track.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const distance = event.clientX - drag.x;
      if (!drag.moved && Math.abs(distance) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        track.setPointerCapture(event.pointerId);
        track.classList.add('is-dragging');
      }
      event.preventDefault();
      track.scrollLeft = drag.left - distance;
    });
    function finishDrag(event) {
      if (!drag || drag.id !== event.pointerId) return;
      const moved = drag.moved;
      drag = null;
      suppressClick = moved;
      track.classList.remove('is-dragging');
      if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
      if (moved) {
        const step = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth;
        track.scrollTo({
          left: Math.round(track.scrollLeft / step) * step,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        });
      }
    }
    track.addEventListener('pointerup', finishDrag);
    track.addEventListener('pointercancel', finishDrag);
    track.addEventListener('lostpointercapture', finishDrag);
    track.addEventListener('click', event => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    window.addEventListener('resize', sync);
    controls.hidden = false;
    sync();
  });
})();
