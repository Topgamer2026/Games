(() => {
  const ids = ['2048','agar-io','angry-birds','asteroids','bejeweled','bloons-td','breakout','bubble-shooter','candy-crush','checkers','chess','color-switch','crossy-road','cut-the-rope','diep-io','doodle-jump','draw-climber','drive-mad','flappy-bird','fruit-ninja','geometry-dash','hole-io','krunker','mahjong','minesweeper','pac-man','paper-io','plants-vs-zombies','pong','ragdoll-archers','run-3','shell-shockers','slither-io','slope','snake-io','snake','solitaire','space-invaders','space-waves','stick-fight','stick-war','subway-surfers','sudoku','temple-run','tetris','tunnel-rush','worms-zone'];
  const icons = {'2048':'🔢','agar-io':'🟣','angry-birds':'🐦','asteroids':'☄️','bejeweled':'💎','bloons-td':'🎈','breakout':'🧱','bubble-shooter':'🫧','candy-crush':'🍬','checkers':'🔴','chess':'♟️','color-switch':'🌈','crossy-road':'🐔','cut-the-rope':'🍭','diep-io':'🔺','doodle-jump':'👾','draw-climber':'🖍️','drive-mad':'🏎️','flappy-bird':'🐤','fruit-ninja':'🍉','geometry-dash':'🔷','hole-io':'⚫','krunker':'🎯','mahjong':'🀄','minesweeper':'💣','pac-man':'🟡','paper-io':'🟦','plants-vs-zombies':'🌻','pong':'🏓','ragdoll-archers':'🏹','run-3':'🏃','shell-shockers':'🥚','slither-io':'🐍','slope':'⛰️','snake-io':'🐛','snake':'🐍','solitaire':'🃏','space-invaders':'👾','space-waves':'🌌','stick-fight':'🥷','stick-war':'⚔️','subway-surfers':'🚇','sudoku':'🔢','temple-run':'🗿','tetris':'🟪','tunnel-rush':'🌀','worms-zone':'🪱'};
  const grid = document.querySelector('#game-grid');
  const search = document.querySelector('#search');
  const filters = document.querySelector('#filters');
  if (!grid) return;
  let games = [];
  let category = 'All';
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  Promise.all(ids.map((id) => fetch(`data/games/${id}.json`).then((r) => { if (!r.ok) throw new Error(id); return r.json(); })))
    .then((items) => {
      games = items;
      const categories = ['All', ...new Set(items.map((game) => game.category).filter(Boolean).sort())];
      filters.innerHTML = categories.map((name) => `<button class="filter${name === 'All' ? ' active' : ''}" type="button" data-category="${esc(name)}">${esc(name)}</button>`).join('');
      filters.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-category]');
        if (!button) return;
        category = button.dataset.category;
        filters.querySelectorAll('.filter').forEach((item) => item.classList.toggle('active', item === button));
        render();
      });
      search.addEventListener('input', render);
      render();
    }).catch(() => {
      document.querySelector('#game-count').textContent = 'Games are taking a break';
      grid.innerHTML = '<p class="empty-state">Could not load the game library. Please refresh the page.</p>';
    });
  function render() {
    const query = search.value.trim().toLowerCase();
    const shown = games.filter((game) => (category === 'All' || game.category === category) && `${game.title} ${game.description} ${(game.tags || []).join(' ')}`.toLowerCase().includes(query));
    document.querySelector('#game-count').textContent = `${shown.length} ${shown.length === 1 ? 'game' : 'games'} to explore`;
    document.querySelector('#empty-state').hidden = shown.length > 0;
    grid.innerHTML = shown.map((game) => {
      const a = esc(game.colorA || '#8b5cf6'), b = esc(game.colorB || '#ec4899');
      const icon = icons[game.id] || '🎮';
      return `<article class="game-card"><a href="games/${encodeURIComponent(game.id)}.html" aria-label="Explore ${esc(game.title)}"><div class="game-cover" style="--a:${a};--b:${b}"><span class="cover-badge">${esc(game.category || 'ARCADE')}</span><span class="cover-orb"></span><span class="cover-glyph" aria-hidden="true">${icon}</span></div><div class="card-info"><div class="card-meta"><span class="category">${esc(game.category || 'Game')}</span><span>${esc(game.difficulty || 'Play now')}</span></div><h3>${esc(game.title)}</h3><div class="card-bottom"><span>${esc(game.players || 'Solo')} · ${esc(game.year || 'Classic')}</span><span class="play-link">LET'S PLAY <span>↗</span></span></div></div></a></article>`;
    }).join('');
  }
})();
