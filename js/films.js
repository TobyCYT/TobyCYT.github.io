/* Each film plays while it is on screen. Tap one, or press Enter or Space on it, to stop or start it. */
(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const play = (v) => v.play().catch(() => {}); // refused (low power mode, say): the still picture stays
    const watch = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting: on }) => {
        if (!on) v.pause();
        else if (!calm && !v.dataset.stopped) play(v);
    }), { threshold: 0.35 });
    document.querySelectorAll('video').forEach((v) => {
        v.muted = true;
        watch.observe(v);
        if (v.closest('a')) return; // part of a link: the link gets the click
        const about = v.getAttribute('aria-label');
        const name = () => v.setAttribute('aria-label', `${v.paused ? 'Play' : 'Pause'} animation: ${about}`);
        const toggle = () => {
            if (v.paused) { delete v.dataset.stopped; play(v); } else { v.dataset.stopped = 1; v.pause(); }
        };
        v.tabIndex = 0;
        v.setAttribute('role', 'button');
        name();
        v.addEventListener('play', name);
        v.addEventListener('pause', name);
        v.addEventListener('click', toggle);
        v.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault(); // Space would scroll the page
            if (!e.repeat) toggle();
        });
    });
})();
