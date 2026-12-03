# Arcade Hub

A browser-based arcade hub with 60 playable games. All games run locally in your browser with no external links or CDN dependencies.

## Run

Open `index.html` in a browser, or serve the folder with any static file server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Structure

- `index.html` - main hub UI
- `styles.css` - hub styles
- `app.js` - hub logic (search, filter, favorites, recent, modal player)
- `data/games.js` - game catalog metadata
- `games/` - self-contained HTML game files loaded in the modal iframe