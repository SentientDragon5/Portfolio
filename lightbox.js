// Click a project image to see it full size. Click anywhere or press Esc to close.
(function () {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Enlarged image');
    const big = document.createElement('img');
    box.appendChild(big);
    document.body.appendChild(box);

    const close = () => { box.hidden = true; big.removeAttribute('src'); };

    document.querySelectorAll('.project-preview img').forEach((img) => {
        img.addEventListener('click', () => {
            big.src = img.currentSrc || img.src;
            big.alt = img.alt;
            box.hidden = false;
        });
    });
    box.addEventListener('click', close);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();
