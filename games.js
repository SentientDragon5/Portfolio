(async function () {
    const grid = document.getElementById('games-grid');
    if (!grid) return;

    let games = [];
    try {
        games = await (await fetch('games.json')).json();
    } catch (e) {
        grid.hidden = true;
        return;
    }

    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    };

    games.forEach((g) => {
        const card = el('a', 'game-card');
        card.href = g.url;
        card.target = '_blank';
        card.rel = 'noopener';

        const img = el('img');
        img.src = g.cover;
        img.alt = g.title;
        card.appendChild(img);

        const info = el('div', 'game-info');
        info.appendChild(el('h4', '', g.title));
        if (g.tagline) info.appendChild(el('p', '', g.tagline));
        if (g.note) info.appendChild(el('p', 'game-note', g.note));
        if (g.web) info.appendChild(el('span', 'game-tag', 'Play in browser'));
        card.appendChild(info);

        grid.appendChild(card);
    });
})();
