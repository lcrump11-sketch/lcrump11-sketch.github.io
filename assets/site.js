(() => {
  const stage = document.querySelector('.stage');
  if (stage && 'ResizeObserver' in window) {
    const fit = () => {
      const scale = Math.max(stage.clientWidth / 1536, stage.clientHeight / 1024);
      stage.style.setProperty('--scale', String(scale));
      stage.classList.add('mounted');
    };
    fit();
    new ResizeObserver(fit).observe(stage);
  }

  const copy = document.querySelector('.copy');
  if (copy && navigator.clipboard?.writeText) {
    const status = document.querySelector('.copy-status');
    let timeout;
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const link = copy.previousElementSibling;
      try {
        await navigator.clipboard.writeText(link.textContent.trim());
        status.textContent = 'Email copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(link);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Email selected. Use Copy to save it.';
      }
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => { status.textContent = ''; }, 3200);
    });
  }
})();

(() => {
  // Keep every design available when JavaScript is off.
  document.querySelectorAll('[data-switch]').forEach(container => {
    const controls = container.querySelector('.switch-controls');
    const buttons = Array.from(controls.querySelectorAll('button'));
    const select = active => {
      for (const button of buttons) {
        const selected = button === active;
        button.setAttribute('aria-pressed', String(selected));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
      }
    };
    select(buttons.find(button => button.getAttribute('aria-pressed') === 'true'));
    for (const button of buttons) button.addEventListener('click', () => select(button));
    controls.hidden = false;
  });

  const links = Array.from(document.querySelectorAll('.toc a'));
  const sections = links.map(link => document.querySelector(link.hash));
  if (sections.length) {
    const highlight = () => {
      let current = 0;
      sections.forEach((section, index) => {
        if (section.getBoundingClientRect().top <= Math.max(155, innerHeight * .32)) current = index;
      });
      links.forEach((link, index) => {
        if (index === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    let queued = false;
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { highlight(); queued = false; });
    };
    highlight();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
  }

  const viewer = document.querySelector('.viewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;
  const area = viewer.querySelector('.view-area');
  const photo = document.createElement('img');
  photo.alt = '';
  area.appendChild(photo);
  const label = viewer.querySelector('.viewer-text');
  const zoomButton = viewer.querySelector('.zoom-control');
  const close = viewer.querySelector('.viewer-close');
  let lastTrigger;
  const zoom = (enabled, focusX = .5, focusY = .5) => {
    area.classList.toggle('zoomed', enabled);
    zoomButton.setAttribute('aria-pressed', String(enabled));
    zoomButton.textContent = enabled ? 'Zoom out' : 'Zoom in';
    if (enabled && photo.naturalWidth) {
      const fittedWidth = Math.min(area.clientWidth, area.clientHeight * photo.naturalWidth / photo.naturalHeight);
      const width = Math.max(fittedWidth * 1.9, Math.min(photo.naturalWidth, fittedWidth * 3.6));
      photo.style.setProperty('--zoom-width', width + 'px');
      area.scrollLeft = area.scrollWidth * focusX - area.clientWidth / 2;
      area.scrollTop = area.scrollHeight * focusY - area.clientHeight / 2;
    } else {
      area.scrollTo(0, 0);
    }
  };
  document.querySelectorAll('[data-view]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      lastTrigger = link;
      const original = link.querySelector('img');
      photo.alt = original.alt;
      photo.src = link.href;
      label.textContent = original.alt;
      zoom(false);
      viewer.showModal();
    });
  });
  zoomButton.addEventListener('click', () => zoom(!area.classList.contains('zoomed')));
  photo.addEventListener('click', event => {
    const box = photo.getBoundingClientRect();
    const fit = Math.min(box.width / photo.naturalWidth, box.height / photo.naturalHeight);
    const x = .5 + (event.clientX - box.left - box.width / 2) / (photo.naturalWidth * fit);
    const y = .5 + (event.clientY - box.top - box.height / 2) / (photo.naturalHeight * fit);
    zoom(!area.classList.contains('zoomed'), x, y);
  });
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    const r = viewer.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => { zoom(false); lastTrigger?.focus({preventScroll:true}); });
})();
