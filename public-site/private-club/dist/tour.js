(() => {
  const viewer = document.querySelector('.tour-viewer');
  if (!viewer?.showModal) return;
  const open = document.querySelector('.tour-open');
  const image = viewer.querySelector('.tour-stage img');
  const strip = viewer.querySelector('.tour-strip');
  const photos = [...strip.querySelectorAll('a')];
  const caption = viewer.querySelector('.tour-controls span');
  const count = viewer.querySelector('.tour-controls b');
  let index = 0;

  function select(next) {
    index = (next + photos.length) % photos.length;
    const link = photos[index];
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    caption.textContent = image.alt;
    count.textContent = (index + 1) + ' / ' + photos.length;
    strip.querySelector('[aria-current]')?.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    strip.scrollLeft = link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2;
  }

  open.hidden = false;
  open.addEventListener('click', () => {
    viewer.showModal();
    select(0);
  });
  for (const link of document.querySelectorAll('#spaces [data-photo]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!viewer.open) viewer.showModal();
      select(photos.findIndex(photo => photo.href === link.href));
    });
  }
  viewer.querySelector('.tour-close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.tour-prev').addEventListener('click', () => select(index - 1));
  viewer.querySelector('.tour-next').addEventListener('click', () => select(index + 1));
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      select(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  let start;
  image.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  image.addEventListener('touchend', event => {
    if (!start || event.touches.length || window.visualViewport?.scale > 1) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.5)) select(index + (dx < 0 ? 1 : -1));
    start = null;
  });
})();
