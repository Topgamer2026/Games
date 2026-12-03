(() => {
  'use strict';

  const GAMES = Array.isArray(window.GAMES) ? window.GAMES : [];
  const FAVORITES_KEY = 'arcadehub_favorites';
  const RECENT_KEY = 'arcadehub_recent';
  const PREVIEWS_KEY = 'arcadehub_previews';
  const RECENT_LIMIT = 8;

  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  const searchInput = $('#searchInput');
  const categoryRow = $('#categoryRow');
  const sortSelect = $('#sortSelect');
  const gameGrid = $('#gameGrid');
  const recentGrid = $('#recentGrid');
  const recentSection = $('#recentSection');
  const clearRecentBtn = $('#clearRecent');
  const emptyState = $('#emptyState');
  const resultCount = $('#resultCount');
  const gridTitle = $('#gridTitle');
  const favoritesToggle = $('#favoritesToggle');
  const statGames = $('#statGames');
  const statCategories = $('#statCategories');
  const statPlayable = $('#statPlayable');
  const heroFeatured = $('#heroFeatured');

  const modalBackdrop = $('#modalBackdrop');
  const gameModal = $('#gameModal');
  const modalClose = $('#modalClose');
  const modalFavBtn = $('#modalFavBtn');
  const modalTitle = $('#modalTitle');
  const modalCategory = $('#modalCategory');
  const modalDesc = $('#modalDesc');
  const modalControls = $('#modalControls');
  const modalDifficulty = $('#modalDifficulty');
  const modalPlayers = $('#modalPlayers');
  const modalYear = $('#modalYear');
  const modalTags = $('#modalTags');
  const playPlaceholder = $('#playPlaceholder');
  const placeholderArt = $('#placeholderArt');
  const phTitle = $('#phTitle');
  const phDesc = $('#phDesc');
  const phMeta = $('#phMeta');
  const phNote = $('#phNote');
  const playBtn = $('#playBtn');
  const gameFrame = $('#gameFrame');

  let activeCategory = 'All';
  let searchQuery = '';
  let showFavoritesOnly = false;
  let activeGame = null;
  let lastFocus = null;

  const favorites = new Set(loadList(FAVORITES_KEY));
  let recent = loadList(RECENT_KEY);
  let previews = loadPreviews();
  let previewTimer = null;

  function loadList(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(x => typeof x === 'string') : [];
    } catch { return []; }
  }
  function saveList(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* ignore */ }
  }

  function loadPreviews() {
    try {
      const raw = localStorage.getItem(PREVIEWS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch { return {}; }
  }
  function savePreview(id, dataUrl) {
    if (!id || !dataUrl) return;
    previews[id] = dataUrl;
    try { localStorage.setItem(PREVIEWS_KEY, JSON.stringify(previews)); }
    catch {
      // storage full: drop oldest-ish by clearing and keeping current
      previews = { [id]: dataUrl };
      try { localStorage.setItem(PREVIEWS_KEY, JSON.stringify(previews)); } catch { /* ignore */ }
    }
  }
  function getPreview(id) { return previews[id] || ''; }

  function capturePreview() {
    if (!activeGame || !isPlayable(activeGame)) return;
    try {
      const doc = gameFrame.contentDocument;
      if (!doc) return;
      const canvas = doc.querySelector('canvas');
      const w = 320, h = 180;
      const out = document.createElement('canvas');
      out.width = w; out.height = h;
      const ctx = out.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h);
      if (canvas) {
        const sw = canvas.width || canvas.clientWidth || w;
        const sh = canvas.height || canvas.clientHeight || h;
        const scale = Math.min(w / sw, h / sh);
        const dw = sw * scale, dh = sh * scale;
        ctx.drawImage(canvas, (w - dw) / 2, (h - dh) / 2, dw, dh);
        const url = out.toDataURL('image/jpeg', 0.65);
        if (url && url.length > 1000) { savePreview(activeGame.id, url); refreshPreviews(activeGame.id); }
        return;
      }
      // DOM fallback: try foreignObject snapshot
      const body = doc.body;
      if (!body) return;
      const vw = doc.documentElement.clientWidth || 800;
      const vh = doc.documentElement.clientHeight || 450;
      const clone = body.cloneNode(true);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="${vw}" height="${vh}" transform="scale(${Math.min(w/vw,h/vh)})">${new XMLSerializer().serializeToString(clone)}</foreignObject></svg>`;
      const img = new Image();
      img.onload = () => {
        try {
          ctx.drawImage(img, 0, 0, w, h);
          const url = out.toDataURL('image/jpeg', 0.65);
          if (url && url.length > 1000) { savePreview(activeGame.id, url); refreshPreviews(activeGame.id); }
        } catch { /* tainted */ }
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch { /* cross-origin or tainted canvas - ignore */ }
  }

  window.addEventListener('message', (e) => {
    if (!activeGame || !e.data || e.data.type !== 'arcade-preview') return;
    if (typeof e.data.dataUrl === 'string' && e.data.dataUrl.startsWith('data:image/')) {
      savePreview(activeGame.id, e.data.dataUrl);
      refreshPreviews(activeGame.id);
    }
  });

  function refreshPreviews(id) {
    const url = getPreview(id);
    if (!url) return;
    document.querySelectorAll(`[data-id="${CSS.escape(id)}"] .card-art-inner`).forEach(el => {
      el.style.backgroundImage = `url("${url}")`;
      el.style.backgroundSize = 'cover';
      el.style.backgroundPosition = 'center';
    });
    document.querySelectorAll(`[data-id="${CSS.escape(id)}"] .card-initials, [data-id="${CSS.escape(id)}"] .card-art-grid`).forEach(el => {
      el.style.opacity = '0';
    });
    document.querySelectorAll(`.feature-card[data-id="${CSS.escape(id)}"] .feature-art`).forEach(el => {
      el.style.backgroundImage = `url("${url}")`;
      el.style.backgroundSize = 'cover';
      el.style.backgroundPosition = 'center';
    });
  }

  function startPreviewCapture() {
    stopPreviewCapture();
    // capture a few times as the game renders
    previewTimer = setInterval(capturePreview, 2000);
    setTimeout(capturePreview, 800);
    setTimeout(capturePreview, 1500);
  }
  function stopPreviewCapture() {
    if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
  }

  function initials(title) {
    const parts = String(title).replace(/[^a-zA-Z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function artStyle(g) {
    const a = g.colorA || '#7cf7d4';
    const b = g.colorB || '#ff6b9d';
    return `background: linear-gradient(135deg, ${esc(a)}, ${esc(b)});`;
  }

  function isPlayable(g) {
    return typeof g.local === 'string' && g.local.length > 0;
  }

  function difficultyClass(d) {
    const v = String(d || '').toLowerCase();
    if (v === 'easy') return 'easy';
    if (v === 'medium') return 'medium';
    if (v === 'hard') return 'hard';
    if (v === 'expert') return 'expert';
    return 'medium';
  }

  function categories() {
    const set = new Set(GAMES.map(g => g.category).filter(Boolean));
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }

  function getFiltered() {
    const q = searchQuery.trim().toLowerCase();
    let list = GAMES.filter(g => {
      if (activeCategory !== 'All' && g.category !== activeCategory) return false;
      if (showFavoritesOnly && !favorites.has(g.id)) return false;
      if (q) {
        const hay = [g.title, g.category, g.description, ...(g.tags || [])].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const diffOrder = { easy: 0, medium: 1, hard: 2, expert: 3 };
    const sort = sortSelect.value;
    list.sort((a, b) => {
      if (sort === 'az') return a.title.localeCompare(b.title);
      if (sort === 'newest') return (b.year || 0) - (a.year || 0) || a.title.localeCompare(b.title);
      if (sort === 'difficulty') return (diffOrder[difficultyClass(a.difficulty)] ?? 9) - (diffOrder[difficultyClass(b.difficulty)] ?? 9) || a.title.localeCompare(b.title);
      // featured
      const fa = a.featured ? 0 : 1;
      const fb = b.featured ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return a.title.localeCompare(b.title);
    });
    return list;
  }

  function gameCard(g, { showFavBtn = true } = {}) {
    const fav = favorites.has(g.id);
    const playable = isPlayable(g);
    const prev = getPreview(g.id);
    const art = prev ? `background-image:url("${prev}");background-size:cover;background-position:center;` : artStyle(g);
    const overlayStyle = prev ? ' style="opacity:0"' : '';
    return `
      <article class="game-card" data-id="${esc(g.id)}" tabindex="0" role="button" aria-label="Open ${esc(g.title)}">
        <div class="card-art">
          <div class="card-art-inner" style="${art}"></div>
          <div class="card-art-grid"${overlayStyle}></div>
          <div class="card-initials"${overlayStyle}>${esc(initials(g.title))}</div>
          <div class="card-badges">
            <span class="badge">${esc(g.category || 'Game')}</span>
            ${playable ? '<span class="badge playable">Playable</span>' : ''}
          </div>
          ${showFavBtn ? `
          <button class="fav-btn ${fav ? 'active' : ''}" data-fav-id="${esc(g.id)}" aria-label="${fav ? 'Remove from favorites' : 'Add to favorites'}" aria-pressed="${fav ? 'true' : 'false'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.4-9.3-8.7C.8 8.7 2.2 5.5 5.4 4.6c1.8-.5 3.8 0 5.2 1.4l1.4 1.4 1.4-1.4c1.4-1.4 3.4-1.9 5.2-1.4 3.2.9 4.6 4.1 2.7 7.7C19 16.6 12 21 12 21z"/></svg>
          </button>` : ''}
        </div>
        <div class="card-body">
          <div class="card-cat">${esc(g.category || 'Game')}</div>
          <h3 class="card-title">${esc(g.title)}</h3>
          <p class="card-desc">${esc(g.description || '')}</p>
          <div class="card-meta">
            <span>${esc(String(g.year || ''))}</span>
            <span class="difficulty ${difficultyClass(g.difficulty)}">${esc(g.difficulty || 'Medium')}</span>
          </div>
        </div>
      </article>`;
  }

  function renderFeatured() {
    const featured = GAMES.filter(g => g.featured).slice(0, 3);
    heroFeatured.innerHTML = featured.map(g => {
      const prev = getPreview(g.id);
      const art = prev ? `background-image:url("${prev}");background-size:cover;background-position:center;` : artStyle(g);
      const overlayStyle = prev ? ' style="opacity:0"' : '';
      return `
      <article class="feature-card" data-id="${esc(g.id)}" tabindex="0" role="button" aria-label="Play ${esc(g.title)}">
        <div class="feature-art" style="${art}"></div>
        <div class="feature-grid"${overlayStyle}></div>
        <div class="feature-icon"${overlayStyle}>${esc(initials(g.title))}</div>
        <div class="feature-label">Featured</div>
        <h3>${esc(g.title)}</h3>
        <p>${esc(g.description || '')}</p>
        <span class="play-btn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Play</span>
      </article>`;
    }).join('');
  }

  function renderCategories() {
    const cats = categories();
    categoryRow.innerHTML = cats.map(c => `
      <button class="cat-btn ${c === activeCategory ? 'active' : ''}" role="tab" aria-selected="${c === activeCategory ? 'true' : 'false'}" data-cat="${esc(c)}">${esc(c)}</button>
    `).join('');
  }

  function renderRecent() {
    const items = recent.map(id => GAMES.find(g => g.id === id)).filter(Boolean).slice(0, RECENT_LIMIT);
    if (!items.length) {
      recentSection.hidden = true;
      recentGrid.innerHTML = '';
      return;
    }
    recentSection.hidden = false;
    recentGrid.innerHTML = items.map(g => gameCard(g)).join('');
  }

  function renderGrid() {
    const list = getFiltered();
    gameGrid.innerHTML = list.map(g => gameCard(g)).join('');
    resultCount.textContent = `${list.length} game${list.length === 1 ? '' : 's'}`;
    emptyState.hidden = list.length !== 0;
    gridTitle.textContent = showFavoritesOnly ? 'Favorites' : (activeCategory === 'All' ? 'All Games' : activeCategory);
  }

  function renderStats() {
    statGames.textContent = String(GAMES.length);
    statCategories.textContent = String(new Set(GAMES.map(g => g.category)).size);
    statPlayable.textContent = String(GAMES.filter(isPlayable).length);
  }

  function renderAll() {
    renderStats();
    renderFeatured();
    renderCategories();
    renderRecent();
    renderGrid();
  }

  function toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    saveList(FAVORITES_KEY, Array.from(favorites));
    renderRecent();
    renderGrid();
    syncModalFav();
  }

  function addRecent(id) {
    recent = [id, ...recent.filter(x => x !== id)].slice(0, RECENT_LIMIT);
    saveList(RECENT_KEY, recent);
    renderRecent();
  }

  function openModal(id) {
    const g = GAMES.find(x => x.id === id);
    if (!g) return;
    activeGame = g;
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modalTitle.textContent = g.title;
    modalCategory.textContent = g.category || 'Game';
    modalDesc.textContent = g.description || '';
    modalControls.textContent = g.controls || '—';
    modalDifficulty.textContent = g.difficulty || '—';
    modalPlayers.textContent = g.players || '—';
    modalYear.textContent = g.year ? String(g.year) : '—';
    modalTags.innerHTML = (g.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('');

    placeholderArt.style.cssText = artStyle(g);
    placeholderArt.textContent = initials(g.title);
    phTitle.textContent = g.title;
    phDesc.textContent = g.description || '';
    phMeta.textContent = [g.category, g.difficulty, g.players].filter(Boolean).join(' · ');
    phNote.textContent = isPlayable(g) ? 'Runs locally in your browser.' : 'This is a catalog entry. Add an embed URL in data/games.js to play it here.';
    playBtn.disabled = false;
    playBtn.style.display = '';

    gameFrame.removeAttribute('src');
    gameFrame.classList.remove('active');
    playPlaceholder.hidden = false;

    syncModalFav();
    modalBackdrop.hidden = false;
    gameModal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalClose.focus();
  }

  function closeModal() {
    capturePreview();
    stopPreviewCapture();
    activeGame = null;
    gameFrame.removeAttribute('src');
    gameFrame.classList.remove('active');
    playPlaceholder.hidden = false;
    modalBackdrop.hidden = true;
    gameModal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  function syncModalFav() {
    if (!activeGame) return;
    const fav = favorites.has(activeGame.id);
    modalFavBtn.classList.toggle('active', fav);
    modalFavBtn.setAttribute('aria-pressed', fav ? 'true' : 'false');
    modalFavBtn.setAttribute('aria-label', fav ? 'Remove from favorites' : 'Add to favorites');
  }

  function launchGame() {
    if (!activeGame) return;
    const g = activeGame;
    addRecent(g.id);
    if (isPlayable(g)) {
      const src = `games/${encodeURIComponent(g.local)}.html`;
      gameFrame.onload = () => { startPreviewCapture(); };
      gameFrame.src = src;
      gameFrame.classList.add('active');
      playPlaceholder.hidden = true;
      phNote.textContent = '';
    } else if (g.embedUrl && /^https?:\/\//i.test(g.embedUrl)) {
      gameFrame.src = g.embedUrl;
      gameFrame.classList.add('active');
      playPlaceholder.hidden = true;
    } else {
      phNote.textContent = 'No local build for this title yet. You can add one in /games or set embedUrl in data/games.js.';
    }
  }

  function onGridClick(e) {
    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleFavorite(favBtn.getAttribute('data-fav-id'));
      return;
    }
    const card = e.target.closest('[data-id]');
    if (card) openModal(card.getAttribute('data-id'));
  }

  function onGridKeydown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('[data-id]');
    if (!card) return;
    if (e.target.closest('[data-fav-id]')) return;
    e.preventDefault();
    openModal(card.getAttribute('data-id'));
  }

  categoryRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    activeCategory = btn.getAttribute('data-cat') || 'All';
    renderCategories();
    renderGrid();
  });

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    renderGrid();
  });

  sortSelect.addEventListener('change', renderGrid);

  favoritesToggle.addEventListener('click', () => {
    showFavoritesOnly = !showFavoritesOnly;
    favoritesToggle.setAttribute('aria-pressed', showFavoritesOnly ? 'true' : 'false');
    renderGrid();
  });

  clearRecentBtn.addEventListener('click', () => {
    recent = [];
    saveList(RECENT_KEY, recent);
    renderRecent();
  });

  [gameGrid, recentGrid, heroFeatured].forEach(el => {
    el.addEventListener('click', onGridClick);
    el.addEventListener('keydown', onGridKeydown);
  });

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);
  playBtn.addEventListener('click', launchGame);
  modalFavBtn.addEventListener('click', () => { if (activeGame) toggleFavorite(activeGame.id); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !gameModal.hidden) closeModal();
  });

  renderAll();
})();
