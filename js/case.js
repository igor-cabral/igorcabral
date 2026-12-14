/* Interações da página de projeto (a página em si já vem pronta em HTML, para o Google ler). */
(function(){
  // Lightbox: todas as imagens com [data-lb], na ordem em que aparecem.
  const botoes = [...document.querySelectorAll('[data-lb]')];
  const itens = botoes.map(b => ({ src: b.dataset.src, alt: b.dataset.alt || '' }));
  botoes.forEach((b, i) => b.addEventListener('click', () => window.Lightbox && Lightbox.open(itens, i)));

  // Preview ao vivo do site do projeto.
  const live = document.getElementById('p-live');
  if (!live) return;
  const url = live.dataset.url, nome = live.dataset.name || 'projeto';
  const box = document.getElementById('live-browser'), wrap = document.getElementById('live-frame');
  let carregado = false;
  const carregar = () => {
    if (carregado) return; carregado = true;
    const f = document.createElement('iframe');
    f.src = url; f.title = 'Prévia ao vivo de ' + nome; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer';
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
    wrap.appendChild(f);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { carregar(); io.disconnect(); } }, { rootMargin: '400px' });
    io.observe(live);
  } else carregar();
  const modo = mobile => {
    box.classList.toggle('is-mobile', mobile);
    document.getElementById('live-mob').setAttribute('aria-pressed', mobile);
    document.getElementById('live-desk').setAttribute('aria-pressed', !mobile);
  };
  document.getElementById('live-desk').addEventListener('click', () => modo(false));
  document.getElementById('live-mob').addEventListener('click', () => modo(true));
  const fs = document.getElementById('live-full');
  fs.addEventListener('click', () => {
    carregar();
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    const req = box.requestFullscreen || box.webkitRequestFullscreen;
    if (req) req.call(box); else window.open(url, '_blank', 'noopener');
  });
  document.addEventListener('fullscreenchange', () => { fs.textContent = document.fullscreenElement ? 'Sair da tela cheia ✕' : 'Tela cheia ⤢'; });
})();
