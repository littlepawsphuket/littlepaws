export function installCarePhotoViewer() {
  if (document.getElementById('care-photo-viewer')) return;
  const english = document.documentElement.lang === 'en';
  const dialog = document.createElement('dialog');
  dialog.id = 'care-photo-viewer';
  dialog.className = 'care-photo-viewer';
  dialog.setAttribute('aria-label', english ? 'Activity photo' : 'รูปกิจกรรม');
  const panel = document.createElement('div');
  panel.className = 'care-photo-panel';
  const toolbar = document.createElement('div');
  toolbar.className = 'care-photo-toolbar';
  const title = document.createElement('strong');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'care-photo-close';
  close.textContent = english ? '× Close' : '× ปิด';
  close.setAttribute('aria-label', english ? 'Close photo' : 'ปิดรูปภาพ');
  const image = document.createElement('img');
  image.className = 'care-photo-full';
  image.referrerPolicy = 'no-referrer';
  image.draggable = false;
  const navigation = document.createElement('nav');
  navigation.className = 'care-photo-navigation';
  navigation.setAttribute('aria-label', english ? 'Photos in this post' : 'รูปในโพสต์นี้');
  const previous = document.createElement('button');
  const next = document.createElement('button');
  for (const button of [previous, next]) { button.type = 'button'; button.className = 'care-photo-step'; }
  previous.textContent = '‹';
  next.textContent = '›';
  previous.setAttribute('aria-label', english ? 'Previous photo' : 'รูปก่อนหน้า');
  next.setAttribute('aria-label', english ? 'Next photo' : 'รูปถัดไป');
  const counter = document.createElement('span');
  counter.className = 'care-photo-counter';
  counter.setAttribute('role', 'status');
  counter.setAttribute('aria-live', 'polite');
  counter.setAttribute('aria-atomic', 'true');
  navigation.append(previous, counter, next);
  const error = document.createElement('p');
  error.className = 'care-photo-error';
  error.setAttribute('role', 'status');
  error.textContent = english ? 'Unable to load the photo. Please close and try again.' : 'โหลดรูปไม่สำเร็จ กรุณาปิดแล้วลองใหม่';
  error.hidden = true;
  toolbar.append(title, close);
  panel.append(toolbar, image, error, navigation);
  dialog.append(panel);
  document.body.append(dialog);
  let opened = false;
  let trigger = null;
  let previousOverflow = '';
  let photos = [];
  let position = 0;
  let swipe = null;
  function photoSource(link) {
    try {
      const url = new URL(link.href, location.href);
      return url.origin === location.origin && /^https?:$/.test(url.protocol) ? url.href : null;
    } catch { return null; }
  }
  function showPhoto(index) {
    if (index < 0 || index >= photos.length) return;
    position = index;
    const photo = photos[position];
    error.hidden = true;
    title.textContent = photo.label;
    image.alt = photo.label;
    image.src = photo.source;
    navigation.hidden = photos.length < 2;
    previous.disabled = position === 0;
    next.disabled = position === photos.length - 1;
    counter.textContent = `${position + 1} / ${photos.length}`;
    document.dispatchEvent(new CustomEvent('care-photo-change',{detail:{url:photo.source,label:photo.label,link:photo.link}}));
    // Keep keyboard focus inside the dialog when a boundary disables its button.
    if (document.activeElement === previous && previous.disabled) next.focus();
    if (document.activeElement === next && next.disabled) previous.focus();
  }
  previous.addEventListener('click', () => showPhoto(position - 1));
  next.addEventListener('click', () => showPhoto(position + 1));
  image.addEventListener('pointerdown', event => {
    swipe = event.pointerType === 'touch' && event.isPrimary
      ? {id:event.pointerId, x:event.clientX, y:event.clientY} : null;
  });
  image.addEventListener('pointercancel', () => { swipe = null; });
  image.addEventListener('pointerup', event => {
    const start = swipe;
    swipe = null;
    if (!opened || !start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.25) showPhoto(position + (dx < 0 ? 1 : -1));
  });
  function finish() {
    if (!opened) return;
    opened = false;
    photos = [];
    swipe = null;
    image.removeAttribute('src');
    document.body.style.overflow = previousOverflow;
    if (trigger?.isConnected) trigger.focus({preventScroll: true});
    trigger = null;
  }
  function dismiss() {
    if (!opened) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    finish();
  }
  close.addEventListener('click', dismiss);
  dialog.addEventListener('close', finish);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) dismiss(); });
  image.addEventListener('load', () => { error.hidden = true; });
  image.addEventListener('error', () => { if (opened) error.hidden = false; });
  document.addEventListener('keydown', event => {
    if (!opened) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    } else if (event.key === 'Tab') {
      const buttons = [...dialog.querySelectorAll('button,a[href]')].filter(button => !button.disabled && !button.closest('[hidden]') && (button !== previous && button !== next || !navigation.hidden));
      const current = buttons.indexOf(document.activeElement);
      if (event.shiftKey ? current <= 0 : current < 0 || current === buttons.length - 1) {
        event.preventDefault();
        buttons[event.shiftKey ? buttons.length - 1 : 0].focus();
      }
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      showPhoto(position + (event.key === 'ArrowRight' ? 1 : -1));
    }
  }, true);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-care-photo]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!photoSource(link)) return;
    event.preventDefault();
    if (opened) return;
    trigger = link;
    previousOverflow = document.body.style.overflow;
    opened = true;
    const gallery = link.closest('.care-media-gallery');
    const links = gallery ? [...gallery.querySelectorAll('a[data-care-photo]')] : [link];
    photos = links.map(item => ({link:item, source:photoSource(item), label:item.dataset.label || item.querySelector('img')?.alt || (english ? 'Activity photo' : 'รูปกิจกรรม')})).filter(item => item.source);
    showPhoto(photos.findIndex(item => item.link === link));
    document.body.style.overflow = 'hidden';
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else {
      dialog.classList.add('care-photo-fallback');
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('open', '');
    }
    close.focus({preventScroll: true});
  });
}

if (typeof document !== 'undefined') installCarePhotoViewer();
