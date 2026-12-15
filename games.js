// Loads games.json (refresh it with: python scripts/update_itch_games.py)
// into a looping strip that drifts on its own. Visitors can drag it, swipe it
// with a trackpad, or use the arrow buttons. Motion pauses on hover.
(async function () {
    const strip = document.getElementById('games-strip');
    const track = document.getElementById('games-track');
    if (!strip || !track) return;

    let games;
    try {
        const res = await fetch('games.json', { cache: 'no-cache' });
        games = await res.json();
    } catch (e) {
        games = [];
    }
    // Only these games are shown, in this order, each with a note on my role.
    // games.json is regenerated from itch.io, so this curation lives here.
    const FEATURED = {
        'scute-scoot': 'Game jam project. I led production and design.',
        'mushroom-mania': 'Class project, team of 4. I led production.',
        'amoeba-simulator': 'Class project, team of 4. A test of whether signed distance fields (SDFs) could work as a game mechanic.',
        'osiris': 'Personal sprint to see how polished I could get a game.'
    };
    const slug = (g) => g.url.replace(/\/+$/, '').split('/').pop();
    games = Object.keys(FEATURED)
        .map((key) => games.find((g) => slug(g) === key))
        .filter(Boolean)
        .map((g) => ({ ...g, note: FEATURED[slug(g)] }));

    if (!games.length) { strip.hidden = true; return; } // the itch.io button still works

    const card = (g, clone) => {
        const a = document.createElement('a');
        a.className = 'game-card';
        a.href = g.url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.draggable = false;
        if (clone) { a.setAttribute('aria-hidden', 'true'); a.tabIndex = -1; }

        const img = document.createElement('img');
        img.src = g.cover;
        img.alt = clone ? '' : g.title;
        img.draggable = false;
        a.appendChild(img);

        const info = document.createElement('div');
        info.className = 'game-info';
        const title = document.createElement('h4');
        title.textContent = g.title;
        info.appendChild(title);
        if (g.tagline) {
            const p = document.createElement('p');
            p.textContent = g.tagline;
            info.appendChild(p);
        }
        if (g.note) {
            const n = document.createElement('p');
            n.className = 'game-note';
            n.textContent = g.note;
            info.appendChild(n);
        }
        if (g.web) {
            const tag = document.createElement('span');
            tag.className = 'game-tag';
            tag.textContent = 'Play in browser';
            info.appendChild(tag);
        }
        a.appendChild(info);
        return a;
    };

    games.forEach((g) => track.appendChild(card(g, false)));

    // If every card fits, show them as a plain row: no looping, drifting or arrows.
    if (track.scrollWidth <= strip.clientWidth) {
        strip.classList.add('static');
        document.querySelectorAll('[data-games-nudge]').forEach((b) => { b.hidden = true; });
        return;
    }

    // Otherwise add a second copy so the strip loops without a visible jump.
    games.forEach((g) => track.appendChild(card(g, true)));

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SPEED = 30;       // px per second while drifting
    let offset = 0;         // how far the track is shifted left, in px
    let target = null;      // set when an arrow button eases to a position
    let hovering = false;
    let dragging = false;
    let resumeAt = 0;       // drifting waits until this time after interaction

    const loopWidth = () => track.scrollWidth / 2;
    const wrap = (x) => { const w = loopWidth(); return ((x % w) + w) % w; };
    const render = () => { track.style.transform = `translate3d(${-offset}px, 0, 0)`; };
    const holdDrift = (ms) => { resumeAt = performance.now() + ms; };

    // Drag with mouse, pen or finger.
    let startX = 0, startOffset = 0, moved = 0;
    strip.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true; moved = 0; target = null;
        startX = e.clientX; startOffset = offset;
        strip.setPointerCapture(e.pointerId);
        strip.classList.add('dragging');
    });
    strip.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        moved = Math.max(moved, Math.abs(dx));
        offset = wrap(startOffset - dx);
        render();
    });
    const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        strip.classList.remove('dragging');
        holdDrift(1500);
    };
    strip.addEventListener('pointerup', endDrag);
    strip.addEventListener('pointercancel', endDrag);
    // A drag should not open the game it started on.
    strip.addEventListener('click', (e) => { if (moved > 5) { e.preventDefault(); e.stopPropagation(); } }, true);

    // Horizontal trackpad swipes and shift+wheel. Plain vertical wheel still scrolls the page.
    strip.addEventListener('wheel', (e) => {
        const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
        if (!dx) return;
        e.preventDefault();
        target = null;
        offset = wrap(offset + dx);
        render();
        holdDrift(1500);
    }, { passive: false });

    strip.addEventListener('mouseenter', () => { hovering = true; });
    strip.addEventListener('mouseleave', () => { hovering = false; });
    strip.addEventListener('focusin', () => { hovering = true; });
    strip.addEventListener('focusout', () => { hovering = false; });

    // Arrow buttons move by one card and ease into place.
    const cardStep = () => {
        const first = track.firstElementChild;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        return first ? first.offsetWidth + gap : 260;
    };
    document.querySelectorAll('[data-games-nudge]').forEach((btn) => {
        btn.addEventListener('click', () => {
            target = (target ?? offset) + Number(btn.dataset.gamesNudge) * cardStep();
            holdDrift(2500);
        });
    });

    let last = performance.now();
    function frame(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (!dragging) {
            if (target !== null) {
                const diff = target - offset;
                if (Math.abs(diff) < 0.5) { offset = target; target = null; }
                else offset += diff * Math.min(1, dt * 10);
                // Keep target and offset in the same loop space.
                const w = loopWidth();
                if (offset < 0 || offset >= w) {
                    const shift = offset - wrap(offset);
                    offset -= shift;
                    if (target !== null) target -= shift;
                }
            } else if (!reduceMotion && !hovering && now >= resumeAt) {
                offset = wrap(offset + SPEED * dt);
            }
            render();
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();
