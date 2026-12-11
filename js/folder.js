/**
 * Case-file folder: the cover swings open, then pages are taken off the pile
 * (going forward) or put back on it (going back).
 * State = 0 closed, 1 Profile on top, 2 Research on top, ...
 */
(() => {
    const book = document.getElementById('book');
    if (!book) return;

    const cover = book.querySelector('.cover');
    const pages = Array.from(book.querySelectorAll('.leaf.page'));
    const MAX = pages.length; // the last page stays on the pile
    const prev = document.getElementById('prev');
    const next = document.getElementById('next');
    const navs = Array.from(document.querySelectorAll('.sections [data-go], .contents [data-go]'));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let current = 0;
    let target = 0;
    let stepping = false;

    // The cover sits above everything; earlier pages sit above later ones.
    cover.style.zIndex = '100';
    pages.forEach((p, i) => { p.style.zIndex = String(10 + pages.length - i); });

    function update() {
        const open = current >= 1;
        cover.classList.toggle('is-flipped', open);
        cover.querySelector('.front').inert = open; // hidden faces shouldn't take focus
        cover.querySelector('.back').inert = !open;

        const top = Math.max(current, 1); // 1-based number of the page on top
        pages.forEach((p, i) => {
            const n = i + 1;
            p.classList.toggle('is-removed', n < top);
            p.style.setProperty('--d', String(Math.max(0, n - top)));
            p.inert = !(open && n === top);
        });

        book.dataset.state = open ? 'open' : 'closed';
        prev.disabled = current <= 1;
        next.disabled = current >= MAX;
        navs.forEach((t) => t.setAttribute('aria-current', String(Number(t.dataset.go) === current)));
    }

    // Move one step at a time toward the target, so jumping several sections
    // takes pages off (or puts them back) one after another.
    async function step() {
        if (stepping) return;
        stepping = true;
        while (current !== target) {
            current += target > current ? 1 : -1;
            update();
            await new Promise((r) => setTimeout(r, reduceMotion ? 0 : 130));
        }
        stepping = false;
    }

    function goTo(n) {
        target = Math.max(0, Math.min(MAX, n));
        step();
    }

    update();

    document.querySelectorAll('[data-go]').forEach((el) => {
        el.addEventListener('click', () => goTo(Number(el.dataset.go)));
    });
    prev.addEventListener('click', () => goTo(target - 1));
    next.addEventListener('click', () => goTo(target + 1));

    window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') goTo(target + 1);
        else if (e.key === 'ArrowLeft' && target > 1) goTo(target - 1);
    });

    // Swipe on touch screens
    let sx = null, sy = null;
    book.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    book.addEventListener('pointerup', (e) => {
        if (sx === null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = sy = null;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < 0) goTo(target + 1);
        else if (target > 1) goTo(target - 1);
    });

    // Open by itself shortly after load.
    setTimeout(() => { if (target === 0) goTo(1); }, reduceMotion ? 0 : 900);

    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
})();
