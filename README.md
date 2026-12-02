# Playroom

A cheerful, responsive arcade-style game library built for GitHub Pages. Browse all 48 game guides, search by title or tags, filter by category, and open a colorful, game-specific page.

## Run locally

Serve the repository root with any static HTTP server (the pages use `fetch`, so opening `index.html` directly as a file will not work):

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Publish

The site is static and can be served by GitHub Pages from the repository root on the `main` branch. Game pages and their JSON metadata stay in the repository. Add a playable game URL to a game's `embedUrl` metadata to show it in the game's page; the current metadata contains descriptions and controls, but most entries do not include playable game files or embed URLs yet.
