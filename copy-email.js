(function () {
    async function copy(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (e) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            let ok = false;
            try { ok = document.execCommand('copy'); } catch (err) {}
            ta.remove();
            return ok;
        }
    }

    document.querySelectorAll('.copy-email').forEach((btn) => {
        let timer;
        btn.addEventListener('click', async () => {
            const ok = await copy(btn.dataset.email);
            let toast = btn.querySelector('.copy-toast');
            if (!toast) {
                toast = document.createElement('span');
                toast.className = 'copy-toast';
                toast.setAttribute('role', 'status');
                btn.appendChild(toast);
            }
            toast.textContent = ok ? 'Copied!' : 'Press Ctrl+C to copy';
            toast.classList.add('show');
            clearTimeout(timer);
            timer = setTimeout(() => toast.classList.remove('show'), 750);
        });
    });
})();
