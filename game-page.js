(() => {
  const slug = decodeURIComponent(location.pathname.split('/').pop().replace(/\.html$/i, ''));
  const main = document.getElementById('game');
  const jsonUrl = `../data/games/${encodeURIComponent(slug)}.json`;

  function element(tag, text, parent = main) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  }

  fetch(jsonUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`Could not load ${jsonUrl} (${response.status})`);
      return response.json();
    })
    .then((game) => {
      document.title = `${game.title ?? game.id} — Game details`;
      main.replaceChildren();
      element('p', 'Game metadata mirrored from its JSON source.');
      element('h1', game.title ?? game.id);
      const description = game.description;
      if (description !== undefined) element('p', String(description));
      const details = element('dl');
      for (const [key, value] of Object.entries(game)) {
        element('dt', key, details);
        element('dd', typeof value === 'string' ? value : JSON.stringify(value), details);
      }
      element('h2', 'Source JSON');
      const pre = element('pre');
      element('code', JSON.stringify(game, null, 2), pre);
      const link = element('a', 'Open source JSON');
      link.href = jsonUrl;
      link.rel = 'noopener';
    })
    .catch((error) => {
      main.replaceChildren();
      const message = element('p', error.message);
      message.className = 'error';
    });
})();
