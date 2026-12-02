const CACHE_NAME = 'games-offline-v1';
const BASE_URL = self.registration.scope;
const OFFLINE_URL = new URL('offline.html', BASE_URL).href;
const HOME_URL = BASE_URL;

const GAME_DATA = [
  '2048', 'agar-io', 'angry-birds', 'asteroids', 'bejeweled', 'bloons-td',
  'breakout', 'bubble-shooter', 'candy-crush', 'checkers', 'chess',
  'color-switch', 'crossy-road', 'cut-the-rope', 'diep-io', 'doodle-jump',
  'draw-climber', 'drive-mad', 'flappy-bird', 'fruit-ninja', 'geometry-dash',
  'hole-io', 'krunker', 'mahjong', 'minesweeper', 'pac-man', 'paper-io',
  'plants-vs-zombies', 'pong', 'ragdoll-archers', 'run-3', 'shell-shockers',
  'slither-io', 'slope', 'snake-io', 'snake', 'solitaire', 'space-invaders',
  'space-waves', 'stick-fight', 'stick-war', 'subway-surfers', 'sudoku',
  'temple-run', 'tetris', 'tunnel-rush', 'worms-zone'
].map((id) => new URL(`data/games/${id}.json`, BASE_URL).href);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // The offline fallback is essential; the home page may not exist yet in
    // this repository, so cache it best-effort rather than failing install.
    await cache.add(OFFLINE_URL);
    await cache.add(HOME_URL).catch(() => undefined);
    await Promise.all(GAME_DATA.map((url) => cache.add(url).catch(() => undefined)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('games-offline-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request))
          || (await cache.match(HOME_URL))
          || (await cache.match(OFFLINE_URL));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return Response.error();
    }
  })());
});
