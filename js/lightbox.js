/* Lightbox em tela cheia: clique para abrir, setas/ESC/deslizar para navegar, clique na foto para dar zoom. */
(function(){
  let items = [], index = 0, root, stage, img, counter, caption, btnPrev, btnNext, lastFocus, touchX = null;

  function build(){
    if (root) return;
    root = document.createElement('div');
    root.className = 'lb';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Visualizador de imagens');
    root.innerHTML = `
      <div class="lb-top">
        <span class="lb-counter" aria-live="polite"></span>
        <button type="button" class="lb-btn lb-close" aria-label="Fechar">✕</button>
      </div>
      <button type="button" class="lb-btn lb-nav lb-prev" aria-label="Imagem anterior">←</button>
      <div class="lb-stage"><img alt="" draggable="false"></div>
      <button type="button" class="lb-btn lb-nav lb-next" aria-label="Próxima imagem">→</button>
      <p class="lb-caption"></p>`;
    document.body.appendChild(root);
    stage = root.querySelector('.lb-stage');
    img = stage.querySelector('img');
    counter = root.querySelector('.lb-counter');
    caption = root.querySelector('.lb-caption');
    btnPrev = root.querySelector('.lb-prev');
    btnNext = root.querySelector('.lb-next');

    root.querySelector('.lb-close').addEventListener('click', close);
    btnPrev.addEventListener('click', () => go(-1));
    btnNext.addEventListener('click', () => go(1));
    stage.addEventListener('click', e => { if (e.target === stage) close(); });
    img.addEventListener('click', () => {
      const zoomed = root.classList.toggle('is-zoomed');
      if (zoomed){ stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = 0; }
    });
    root.addEventListener('touchstart', e => { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, {passive:true});
    root.addEventListener('touchend', e => {
      if (touchX === null || root.classList.contains('is-zoomed')) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      touchX = null;
    }, {passive:true});
    document.addEventListener('keydown', e => {
      if (root.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'Tab'){
        const f = [...root.querySelectorAll('button:not([hidden])')];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
      }
    });
  }

  function show(){
    const it = items[index];
    root.classList.remove('is-zoomed');
    root.classList.add('is-loading');
    img.onload = () => root.classList.remove('is-loading');
    img.src = it.src;
    img.alt = it.alt || '';
    counter.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
    caption.textContent = it.alt || '';
    caption.hidden = !it.alt;
    const multi = items.length > 1;
    btnPrev.hidden = btnNext.hidden = !multi;
    stage.scrollTo(0, 0);
    if (multi) [index - 1, index + 1].forEach(i => { const n = items[(i + items.length) % items.length]; if (n) new Image().src = n.src; });
  }

  function go(step){
    if (items.length < 2) return;
    index = (index + step + items.length) % items.length;
    show();
  }

  function open(list, start){
    if (!list || !list.length) return;
    build();
    items = list; index = Math.min(Math.max(start || 0, 0), list.length - 1);
    lastFocus = document.activeElement;
    root.hidden = false;
    document.body.style.overflow = 'hidden';
    show();
    root.querySelector('.lb-close').focus();
  }

  function close(){
    if (!root || root.hidden) return;
    root.hidden = true;
    img.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  window.Lightbox = { open, close };
})();
