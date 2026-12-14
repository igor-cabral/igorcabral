(() => {
  'use strict';

  /* ---------- utilidades ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clone = v => JSON.parse(JSON.stringify(v));
  const slugify = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const PRESET_CATEGORIES = ['Site institucional', 'Landing page', 'E-commerce', 'Sistema web', 'Convite digital', 'Identidade visual'];
  const HOME_LIMIT = 3;

  let TOKEN = '';

  /* ---------- dados ---------- */
  function normalizeConfig(c = {}) {
    return {
      brand: { name: 'igor cabral.', tagline: 'design & web', domain: '', url: '', ...(c.brand || {}) },
      whatsapp: { number: '', defaultMessage: '', ...(c.whatsapp || {}) },
      instagram: { handle: '', url: '', ...(c.instagram || {}) },
      email: c.email || '',
      analytics: { measurementId: '', ...(c.analytics || {}) },
      prices: { siteMin: 0, siteMax: 0, domain: 0, currency: 'R$', ...(c.prices || {}) }
    };
  }

  function normalizeProject(p = {}) {
    const images = Array.isArray(p.images) ? p.images.filter(i => i && i.src).map(i => ({ src: i.src, alt: i.alt || '' })) : [];
    if (p.cover && !images.some(i => i.src === p.cover)) images.unshift({ src: p.cover, alt: '' });
    // a capa sempre é a primeira foto
    const coverIdx = images.findIndex(i => i.src === p.cover);
    if (coverIdx > 0) images.unshift(images.splice(coverIdx, 1)[0]);
    return {
      slug: p.slug, name: p.name || '', category: p.category || '', segment: p.segment || '',
      year: String(p.year || ''), status: p.status || 'Projeto real', featured: !!p.featured,
      description: p.description || '', cover: images[0]?.src || '', images,
      context: p.context || '', challenge: p.challenge || '', solution: p.solution || '',
      delivery: Array.isArray(p.delivery) ? [...p.delivery] : [],
      technologies: Array.isArray(p.technologies) ? [...p.technologies] : [],
      externalUrl: p.externalUrl || ''
    };
  }

  const state = {
    projects: (typeof PROJECTS !== 'undefined' ? clone(PROJECTS) : []).map(normalizeProject),
    config: normalizeConfig(typeof SITE_CONFIG !== 'undefined' ? clone(SITE_CONFIG) : {})
  };
  let cur = null; // projeto aberto no editor

  /* ---------- servidor ---------- */
  async function api(route, { method = 'GET', json, body } = {}) {
    const opt = { method, headers: { 'X-Editor-Token': TOKEN } };
    if (json !== undefined) { opt.body = JSON.stringify(json); opt.headers['Content-Type'] = 'application/json'; }
    else if (body !== undefined) opt.body = body;
    const res = await fetch('/_api/' + route, opt);
    let data = {};
    try { data = await res.json(); } catch (e) { /* sem corpo */ }
    if (!res.ok || data.error) throw new Error(data.error || `Falha (${res.status})`);
    return data;
  }

  /* ---------- salvamento automático ---------- */
  const stateEl = $('#save-state');
  let dirty = false, saving = false, again = false, timer = null;

  function setSaveState(s, text) {
    stateEl.dataset.s = s;
    $('span', stateEl).textContent = text;
  }

  function cleanProject(p) {
    return {
      slug: p.slug, name: p.name.trim(), category: p.category.trim(), segment: p.segment.trim(),
      year: p.year.trim(), status: p.status, featured: !!p.featured, description: p.description.trim(),
      cover: p.images[0]?.src || '', images: p.images.map(i => ({ src: i.src, alt: (i.alt || '').trim() })),
      context: p.context.trim(), challenge: p.challenge.trim(), solution: p.solution.trim(),
      delivery: p.delivery, technologies: p.technologies, externalUrl: p.externalUrl.trim()
    };
  }

  function touch() {
    dirty = true;
    setSaveState('saving', 'Salvando…');
    clearTimeout(timer);
    timer = setTimeout(flush, 500);
  }

  async function flush() {
    clearTimeout(timer);
    if (saving) { again = true; return; }
    saving = true; dirty = false;
    try {
      const r = await api('save', { method: 'POST', json: { projects: state.projects.map(cleanProject), config: state.config } });
      setSaveState('ok', `Tudo salvo às ${r.savedAt.slice(0, 5)}`);
    } catch (e) {
      dirty = true;
      setSaveState('error', 'Não salvou — clique para tentar de novo');
      toast(e.message, true);
    }
    saving = false;
    if (again) { again = false; flush(); }
  }

  stateEl.addEventListener('click', () => { if (stateEl.dataset.s === 'error') flush(); });
  window.addEventListener('beforeunload', e => { if (dirty || saving) { e.preventDefault(); e.returnValue = ''; } });

  function toast(msg, bad = false) {
    const el = document.createElement('div');
    el.className = 'toast' + (bad ? ' bad' : '');
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), bad ? 5000 : 2600);
  }

  /* ---------- abas ---------- */
  $$('.tab').forEach(btn => btn.addEventListener('click', () => {
    $$('.tab').forEach(b => b.classList.toggle('is-active', b === btn));
    $$('.view').forEach(v => v.classList.toggle('is-active', v.id === `view-${btn.dataset.view}`));
  }));

  /* ---------- grade de projetos ---------- */
  function featuredRank(p) {
    if (!p.featured) return -1;
    return state.projects.filter(x => x.featured).indexOf(p);
  }

  function renderGrid() {
    const grid = $('#grid');
    grid.innerHTML = '';

    const add = document.createElement('button');
    add.className = 'card-new';
    add.innerHTML = '<b>+</b><span>Novo projeto</span><small>Só pede o nome para começar</small>';
    add.onclick = openNew;
    grid.appendChild(add);

    state.projects.forEach((p, i) => {
      const rank = featuredRank(p);
      const card = document.createElement('article');
      card.className = 'pcard';
      card.draggable = true;
      card.tabIndex = 0;
      const shot = p.images[0] ? `<img src="${esc(p.images[0].src)}" alt="">` : 'Sem foto ainda';
      const meta = [p.segment, p.category].filter(Boolean).join(' · ') || 'Sem detalhes ainda';
      card.innerHTML = `
        <div class="shot">${shot}</div>
        <div class="info"><h3>${esc(p.name)}</h3><p>${esc(meta)}</p></div>
        <button class="home ${rank >= HOME_LIMIT ? 'off-limit' : rank >= 0 ? 'on' : ''}" type="button"></button>
        <div class="move"><button type="button" data-d="-1" aria-label="Mover para antes" ${i === 0 ? 'disabled' : ''}>←</button><button type="button" data-d="1" aria-label="Mover para depois" ${i === state.projects.length - 1 ? 'disabled' : ''}>→</button></div>`;
      const home = $('.home', card);
      home.textContent = rank >= HOME_LIMIT ? 'Fora da home (limite)' : rank >= 0 ? '★ Na home' : '☆ Home';
      home.title = rank >= 0 ? 'Clique para tirar da página inicial' : 'Clique para mostrar na página inicial';
      home.onclick = e => { e.stopPropagation(); p.featured = !p.featured; touch(); renderGrid(); };
      $$('.move button', card).forEach(b => b.onclick = e => { e.stopPropagation(); moveProject(i, i + Number(b.dataset.d)); });
      card.onclick = () => openProject(p.slug);
      card.onkeydown = e => { if (e.key === 'Enter' && e.target === card) openProject(p.slug); };
      card.addEventListener('dragstart', e => { e.dataTransfer.setData('text/x-project', String(i)); e.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
      card.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/x-project')) { e.preventDefault(); card.classList.add('drag-over'); } });
      card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
      card.addEventListener('drop', e => {
        e.preventDefault(); card.classList.remove('drag-over');
        const from = Number(e.dataTransfer.getData('text/x-project'));
        if (!Number.isNaN(from)) moveProject(from, i);
      });
      grid.appendChild(card);
    });
  }

  function moveProject(from, to) {
    if (from === to || to < 0 || to >= state.projects.length) return;
    state.projects.splice(to, 0, state.projects.splice(from, 1)[0]);
    touch(); renderGrid();
  }

  function esc(v = '') {
    return String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- novo projeto ---------- */
  const dlgNew = $('#dlg-new');
  function openNew() {
    $('#new-name').value = '';
    dlgNew.showModal();
    setTimeout(() => $('#new-name').focus(), 30);
  }

  function uniqueSlug(base) {
    base = base || 'projeto';
    let s = base, n = 2;
    while (state.projects.some(p => p.slug === s)) s = `${base}-${n++}`;
    return s;
  }

  $('#form-new').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#new-name').value.trim();
    if (!name) return;
    const p = normalizeProject({
      slug: uniqueSlug(slugify(name)), name, category: PRESET_CATEGORIES[0],
      year: String(new Date().getFullYear()), status: 'Projeto real', featured: true,
      delivery: ['Design de interface', 'Site responsivo'], technologies: ['HTML', 'CSS', 'JavaScript']
    });
    state.projects.unshift(p);
    dlgNew.close();
    touch(); renderGrid();
    openProject(p.slug);
  });

  /* ---------- editar projeto ---------- */
  const dlg = $('#dlg-project');

  function openProject(slug) {
    cur = state.projects.find(p => p.slug === slug);
    if (!cur) return;
    $('#pj-title').textContent = cur.name;
    $('#pj-name').value = cur.name;
    $('#pj-segment').value = cur.segment;
    $('#pj-status').value = cur.status;
    $('#pj-description').value = cur.description;
    $('#pj-year').value = cur.year;
    $('#pj-url').value = cur.externalUrl;
    $('#pj-context').value = cur.context;
    $('#pj-challenge').value = cur.challenge;
    $('#pj-solution').value = cur.solution;
    $('#pj-featured').checked = cur.featured;
    $('#pj-view').href = `/projetos/${encodeURIComponent(cur.slug)}/`;
    $('#drop-status').textContent = '';
    updateCount(); renderCategory(); renderGallery(); updateFeaturedHint();
    tags($('#pj-delivery'), 'delivery', 'Ex.: Site responsivo');
    tags($('#pj-tech'), 'technologies', 'Ex.: HTML');
    $('.more', dlg).open = !!(cur.context || cur.challenge || cur.solution || cur.externalUrl);
    dlg.showModal();
    dlg.querySelector('.dlg-body').scrollTop = 0;
  }

  function bind(id, key) {
    $(id).addEventListener('input', e => {
      if (!cur) return;
      cur[key] = e.target.value;
      if (key === 'name') $('#pj-title').textContent = cur.name || '—';
      if (key === 'year') { cur.year = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = cur.year; }
      if (key === 'description') updateCount();
      touch();
    });
  }
  bind('#pj-name', 'name'); bind('#pj-segment', 'segment'); bind('#pj-description', 'description');
  bind('#pj-year', 'year'); bind('#pj-url', 'externalUrl'); bind('#pj-context', 'context');
  bind('#pj-challenge', 'challenge'); bind('#pj-solution', 'solution');
  $('#pj-status').addEventListener('change', e => { cur.status = e.target.value; touch(); });
  $('#pj-featured').addEventListener('change', e => { cur.featured = e.target.checked; updateFeaturedHint(); touch(); });

  function updateCount() {
    $('#pj-desc-count').textContent = `${cur.description.length}/220`;
  }

  function updateFeaturedHint() {
    const rank = featuredRank(cur);
    $('#featured-hint').textContent = rank < 0
      ? 'Desligado: aparece só na página Projetos.'
      : rank >= HOME_LIMIT
        ? `A home mostra ${HOME_LIMIT} destaques; este está fora porque há outros antes dele.`
        : 'Aparece entre os destaques da home.';
  }

  function renderCategory() {
    const used = [...new Set(state.projects.map(p => p.category).filter(Boolean))];
    const options = [...new Set([...PRESET_CATEGORIES, ...used.filter(c => PRESET_CATEGORIES.includes(c))])];
    const pick = $('#pj-category-pick');
    pick.innerHTML = '';
    options.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip' + (cur.category === c ? ' on' : ''); b.textContent = c;
      b.onclick = () => { cur.category = c; touch(); renderCategory(); };
      pick.appendChild(b);
    });
    const custom = $('#pj-category');
    custom.value = options.includes(cur.category) ? '' : cur.category;
  }
  $('#pj-category').addEventListener('input', e => {
    cur.category = e.target.value;
    $$('#pj-category-pick .chip').forEach(c => c.classList.remove('on'));
    touch();
  });

  /* etiquetas (entregas, tecnologias) */
  function tags(el, key, placeholder) {
    const draw = (focus = false) => {
      el.innerHTML = '';
      cur[key].forEach((t, i) => {
        const s = document.createElement('span'); s.className = 't'; s.append(t);
        const b = document.createElement('button'); b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', 'Remover ' + t);
        b.onclick = () => { cur[key].splice(i, 1); touch(); draw(true); };
        s.appendChild(b); el.appendChild(s);
      });
      const inp = document.createElement('input');
      inp.placeholder = placeholder;
      const commit = refocus => {
        const v = inp.value.replace(/,/g, '').trim();
        if (v && !cur[key].includes(v)) { cur[key].push(v); touch(); }
        if (v) draw(refocus);
      };
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(true); }
        else if (e.key === 'Backspace' && !inp.value && cur[key].length) { cur[key].pop(); touch(); draw(true); }
      });
      inp.addEventListener('blur', () => commit(false));
      el.appendChild(inp);
      if (focus) inp.focus();
    };
    draw();
  }

  /* ---------- fotos ---------- */
  function renderGallery() {
    const box = $('#gallery');
    box.innerHTML = '';
    cur.images.forEach((img, i) => {
      const t = document.createElement('div');
      t.className = 'thumb' + (i === 0 ? ' is-cover' : '');
      t.draggable = true;
      t.innerHTML = `<img src="${esc(img.src)}" alt="">
        ${i === 0 ? '<span class="tag">Capa</span>' : ''}
        <button type="button" class="rm" aria-label="Remover foto">×</button>
        <div class="acts">${i === 0 ? '' : '<button type="button" data-a="cover">★ Capa</button>'}<button type="button" data-a="alt" title="Descrição da foto (acessibilidade e Google)">Alt</button></div>`;
      $('.rm', t).onclick = () => removeImage(i);
      $$('.acts button', t).forEach(b => b.onclick = () => {
        if (b.dataset.a === 'cover') { cur.images.unshift(cur.images.splice(i, 1)[0]); touch(); renderGallery(); }
        else {
          const v = prompt('Descreva o que aparece na foto (ajuda quem usa leitor de tela e o Google).\nDeixe vazio para o site criar uma descrição automática.', img.alt || '');
          if (v !== null) { img.alt = v.trim(); touch(); }
        }
      });
      t.addEventListener('dragstart', e => { e.dataTransfer.setData('text/x-thumb', String(i)); e.dataTransfer.effectAllowed = 'move'; t.classList.add('dragging'); });
      t.addEventListener('dragend', () => t.classList.remove('dragging'));
      t.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/x-thumb')) { e.preventDefault(); t.classList.add('drag-over'); } });
      t.addEventListener('dragleave', () => t.classList.remove('drag-over'));
      t.addEventListener('drop', e => {
        e.preventDefault(); t.classList.remove('drag-over');
        const from = Number(e.dataTransfer.getData('text/x-thumb'));
        if (Number.isNaN(from) || from === i) return;
        cur.images.splice(i, 0, cur.images.splice(from, 1)[0]);
        touch(); renderGallery();
      });
      box.appendChild(t);
    });
  }

  function referencedElsewhere(src, except) {
    return state.projects.some(p => p !== except && p.images.some(i => i.src === src));
  }

  async function trashIfOwned(src, project) {
    if (!src.startsWith(`/public/images/projects/${project.slug}/`)) return;
    if (referencedElsewhere(src, project)) return;
    try { await api('trash', { method: 'POST', json: { path: src } }); } catch (e) { /* sem problema */ }
  }

  function removeImage(i) {
    const [img] = cur.images.splice(i, 1);
    touch(); renderGallery();
    trashIfOwned(img.src, cur);
    toast('Foto removida.');
  }

  const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif'];

  async function prepareImage(file) {
    const base = file.name.replace(/\.[^.]+$/, '') || 'foto';
    if (file.type === 'image/svg+xml' || file.type === 'image/gif') return { blob: file, name: file.name };
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const scale = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
      const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', 0.86));
      if (blob && blob.type === 'image/webp' && (blob.size < file.size || scale < 1)) return { blob, name: base + '.webp' };
    } catch (e) { /* cai para o arquivo original */ }
    if (!OK_TYPES.includes(file.type)) throw new Error(`“${file.name}”: formato não suportado. Use JPG, PNG ou WebP.`);
    return { blob: file, name: file.name };
  }

  async function addFiles(files) {
    const list = [...files].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(f.name));
    if (!list.length) { toast('Escolha arquivos de imagem.', true); return; }
    const project = cur;
    const status = $('#drop-status');
    let done = 0;
    for (const file of list) {
      status.textContent = `Enviando ${done + 1} de ${list.length}…`;
      try {
        const { blob, name } = await prepareImage(file);
        const r = await api(`upload?slug=${encodeURIComponent(project.slug)}&name=${encodeURIComponent(name)}`, { method: 'POST', body: blob });
        project.images.push({ src: r.path, alt: '' });
        done++;
        touch();
        if (cur === project) renderGallery();
      } catch (e) { toast(e.message, true); }
    }
    status.textContent = done ? `✓ ${done} foto${done > 1 ? 's' : ''} adicionada${done > 1 ? 's' : ''}` : '';
    if (cur === project) renderCategory();
  }

  const drop = $('#drop');
  $('#file-input').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { if (hasFiles(e)) { e.preventDefault(); drop.classList.add('over'); } }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('over')));
  drop.addEventListener('drop', e => { if (hasFiles(e)) { e.preventDefault(); addFiles(e.dataTransfer.files); } });
  // evita que uma foto solta fora da área substitua a página do editor
  window.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener('drop', e => { if (hasFiles(e) && !drop.contains(e.target)) e.preventDefault(); });
  // colar imagem (Ctrl+V) com o editor aberto
  window.addEventListener('paste', e => {
    if (!dlg.open) return;
    const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
    if (files.length) addFiles(files);
  });

  /* ---------- excluir / duplicar ---------- */
  $('#pj-delete').onclick = async () => {
    if (!confirm(`Excluir “${cur.name}”?\n\nAs fotos vão para a pasta _editor/lixeira, então ainda dá para recuperar.`)) return;
    const gone = cur;
    state.projects = state.projects.filter(p => p !== gone);
    dlg.close();
    touch(); renderGrid();
    for (const img of gone.images) await trashIfOwned(img.src, gone);
    toast('Projeto excluído.');
  };

  $('#pj-duplicate').onclick = () => {
    const copy = clone(cur);
    copy.name = `${cur.name} (cópia)`;
    copy.slug = uniqueSlug(`${cur.slug}-copia`);
    copy.featured = false;
    const i = state.projects.indexOf(cur);
    state.projects.splice(i + 1, 0, copy);
    touch(); renderGrid();
    openProject(copy.slug);
    toast('Projeto duplicado. Pode editar a cópia.');
  };

  /* ---------- fechar diálogos ---------- */
  $$('[data-close]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); b.closest('dialog').close(); }));
  dlg.addEventListener('close', () => { cur = null; renderGrid(); });
  $$('dialog').forEach(d => d.addEventListener('click', e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (outside) d.close();
  }));

  /* ---------- dados do site ---------- */
  const normPhone = v => {
    let d = String(v).replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    if (d.length === 10 || d.length === 11) d = '55' + d;
    return d;
  };
  const fmtPhone = d => {
    if (!/^55\d{10,11}$/.test(d)) return d;
    const n = d.slice(4);
    return `+55 (${d.slice(2, 4)}) ${n.slice(0, n.length - 4)}-${n.slice(-4)}`;
  };
  const parseIg = v => {
    let h = String(v).trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^instagram\.com\//i, '')
      .split(/[/?#]/)[0].replace(/^@+/, '').replace(/\s+/g, '');
    return h ? { handle: '@' + h, url: 'https://instagram.com/' + h } : { handle: '', url: '' };
  };
  const cleanDomain = v => String(v).trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');

  function fillSettings() {
    const c = state.config;
    $('#cfg-wa').value = fmtPhone(c.whatsapp.number);
    $('#cfg-wa-msg').value = c.whatsapp.defaultMessage;
    $('#cfg-email').value = c.email;
    $('#cfg-ig').value = c.instagram.handle;
    $('#cfg-pmin').value = c.prices.siteMin;
    $('#cfg-pmax').value = c.prices.siteMax;
    $('#cfg-pdom').value = c.prices.domain;
    $('#cfg-bname').value = c.brand.name;
    $('#cfg-btag').value = c.brand.tagline;
    $('#cfg-bdomain').value = c.brand.domain;
    $('#cfg-ga').value = c.analytics.measurementId;
    waHint();
  }

  function waHint() {
    const n = state.config.whatsapp.number;
    const hint = $('#wa-hint');
    const national = n.startsWith('55') ? n.slice(2) : n;
    const ok = /^55/.test(n) && (national.length === 10 || national.length === 11);
    hint.className = ok ? '' : 'bad';
    hint.innerHTML = !n ? 'Digite com DDD. O código do Brasil (55) é adicionado sozinho.'
      : ok ? `Tudo certo. <a href="https://wa.me/${n}" target="_blank" rel="noopener">Testar o link ↗</a>`
        : 'Confira o número: precisa ter DDD + telefone (ex.: 47 99999-9999).';
  }

  function readSettings() {
    const c = state.config;
    c.whatsapp.number = normPhone($('#cfg-wa').value);
    c.whatsapp.defaultMessage = $('#cfg-wa-msg').value.trim();
    c.email = $('#cfg-email').value.trim();
    const ig = parseIg($('#cfg-ig').value);
    c.instagram.handle = ig.handle; c.instagram.url = ig.url;
    c.prices.siteMin = Number($('#cfg-pmin').value) || 0;
    c.prices.siteMax = Number($('#cfg-pmax').value) || 0;
    c.prices.domain = Number($('#cfg-pdom').value) || 0;
    c.brand.name = $('#cfg-bname').value.trim();
    c.brand.tagline = $('#cfg-btag').value.trim();
    const domain = cleanDomain($('#cfg-bdomain').value);
    c.brand.domain = domain;
    if (domain) c.brand.url = 'https://' + domain;
    c.analytics.measurementId = $('#cfg-ga').value.trim();
    waHint(); touch();
  }

  $$('#view-site input, #view-site textarea').forEach(el => el.addEventListener('input', readSettings));
  $('#cfg-wa').addEventListener('blur', () => { $('#cfg-wa').value = fmtPhone(state.config.whatsapp.number); });
  $('#cfg-ig').addEventListener('blur', () => { $('#cfg-ig').value = state.config.instagram.handle; });
  $('#cfg-bdomain').addEventListener('blur', () => { $('#cfg-bdomain').value = state.config.brand.domain; });

  /* ---------- publicar ---------- */
  const dlgPub = $('#dlg-publish');
  $('#btn-publish').onclick = async () => {
    const body = $('#pub-body');
    body.innerHTML = '<p class="muted">Verificando…</p>';
    dlgPub.showModal();
    await flush();
    let info;
    try { info = await api('git'); } catch (e) { info = { isRepo: false }; }
    const zipLink = `<a class="btn ghost" href="/_api/zip?t=${encodeURIComponent(TOKEN)}">Baixar o site em ZIP</a>`;

    if (info.isRepo && info.hasRemote) {
      body.innerHTML = `
        <p>${info.changes
          ? `Há <b>${info.changes}</b> arquivo${info.changes > 1 ? 's' : ''} com alterações. Ao publicar, tudo é enviado ao GitHub e a Vercel atualiza o site em cerca de 1 minuto.`
          : 'Não há alterações novas, mas posso conferir se tudo já foi enviado ao GitHub.'}</p>
        <div class="stack"><button class="btn" id="pub-go">Publicar agora</button>${zipLink}</div>
        <div id="pub-result"></div>`;
      $('#pub-go').onclick = async () => {
        const go = $('#pub-go'); go.disabled = true; go.textContent = 'Publicando…';
        const out = $('#pub-result');
        try {
          const r = await api('publish', { method: 'POST', json: {} });
          out.innerHTML = r.ok
            ? '<p class="pub-ok">✓ Enviado! O site atualiza em cerca de 1 minuto.</p>'
            : `<p class="pub-bad">Não consegui enviar.</p><pre>${esc(r.log || '')}</pre><p class="muted">Se pedir login do GitHub, rode <code>git push</code> uma vez no terminal e tente de novo.</p>`;
        } catch (e) { out.innerHTML = `<p class="pub-bad">${esc(e.message)}</p>`; }
        go.textContent = 'Publicar de novo'; go.disabled = false;
      };
    } else {
      body.innerHTML = `
        <p>Seu site ainda não está ligado ao GitHub, então o caminho mais simples é este:</p>
        <ol>
          <li>Baixe o ZIP do site (já sem o editor).</li>
          <li>Extraia e envie a pasta para a sua hospedagem (na Vercel ou Netlify, basta arrastar a pasta no painel).</li>
        </ol>
        <div class="stack">${zipLink}</div>
        <p class="muted">Dica: se você conectar a pasta a um repositório do GitHub, este botão passa a publicar com um clique.</p>`;
    }
  };

  /* ---------- início ---------- */
  async function init() {
    try {
      const res = await fetch('/_api/token');
      const data = await res.json();
      TOKEN = data.token;
      if (!TOKEN) throw new Error('sem token');
    } catch (e) {
      $('#offline').hidden = false;
      return;
    }
    renderGrid(); fillSettings();
  }
  init();
})();
