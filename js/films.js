/* Each film plays while it is on screen. Tap one to stop or start it. */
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
        v.addEventListener('click', () => {
            if (v.paused) { delete v.dataset.stopped; play(v); } else { v.dataset.stopped = 1; v.pause(); }
        });
    });
})();
