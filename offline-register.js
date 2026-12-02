/* Load this script from a page served over HTTPS (GitHub Pages is HTTPS). */
(() => {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js')
        .catch((error) => console.error('Offline support could not be enabled:', error));
    }, { once: true });
  }

  const storageKey = 'games-progress-v1';

  function readAll() {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '{}');
    } catch {
      return {};
    }
  }

  window.GamesProgress = Object.freeze({
    async save(gameId, progress) {
      if (typeof gameId !== 'string' || !gameId) {
        throw new TypeError('gameId must be a non-empty string');
      }
      const all = readAll();
      all[gameId] = { progress, updatedAt: new Date().toISOString() };
      localStorage.setItem(storageKey, JSON.stringify(all));
      return all[gameId];
    },
    async load(gameId) {
      return readAll()[gameId]?.progress ?? null;
    },
    async all() {
      return readAll();
    },
    async clear(gameId) {
      const all = readAll();
      if (gameId) delete all[gameId];
      else Object.keys(all).forEach((key) => delete all[key]);
      localStorage.setItem(storageKey, JSON.stringify(all));
    }
  });
})();
