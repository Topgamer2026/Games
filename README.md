# Games

## Offline support

This repository currently contains game metadata but no website HTML or game application code. The files below provide the offline foundation, but the live page must load `offline-register.js` for the service worker to install. The worker caches the site shell and game metadata on the first online visit; it cannot make third-party embedded games available offline unless their files are bundled here.

To enable the worker in the website's HTML, add this before `</body>`:

```html
<script src="./offline-register.js"></script>
```

Use the included progress helper from the game code to persist progress in this browser:

```js
await GamesProgress.save('game-id', { level: 3, score: 1200 });
const progress = await GamesProgress.load('game-id');
```

Browser storage is device- and browser-specific. Progress is not synced between devices, and clearing site data removes it.
