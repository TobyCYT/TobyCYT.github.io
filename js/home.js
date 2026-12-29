/* Draw something and the page finds the pictures that look like it. */
(() => {
    const TAU = Math.PI * 2;
    const $ = (id) => document.getElementById(id);
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const PENS = [['White', '#ffffff'], ['Red', '#ff453a'], ['Orange', '#ff9f0a'], ['Yellow', '#ffd60a'], ['Green', '#30d158'], ['Blue', '#0a84ff'], ['Purple', '#bf5af2']];

    /* ---------- The collection: every picture the device's own emoji font can draw ---------- */

    const T = 64;            // size of one picture in the atlas
    const G = 40, FIT = 34;  // pictures and sketches are compared on a 40 x 40 grid
    const CAP = 8;           // distances beyond this many cells count the same
    const FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

    function characters() {
        const out = [], ok = /^\p{Emoji_Presentation}$/u, plain = /^\p{Emoji}$/u;
        const skip = (c) => (c >= 0x1f1e6 && c <= 0x1f1ff) || (c >= 0x1f3fb && c <= 0x1f3ff) || (c >= 0x1f191 && c <= 0x1f251) // flags, skin tones, lettered squares
            || (c >= 0x1f550 && c <= 0x1f567 && c !== 0x1f552) || (c >= 0x1f520 && c <= 0x1f524) || c === 0x1f595;
        for (const [a, b] of [[0x231a, 0x2b55], [0x1f300, 0x1faff]]) {
            for (let c = a; c <= b; c++) if (!skip(c)) { 
                const s = String.fromCodePoint(c);
                if (ok.test(s)) out.push(s);
                else if (c >= 0x2600 && c !== 0x2640 && c !== 0x2642 && plain.test(s)) out.push(s + '\ufe0f'); // hearts, sun, cloud...: ask for the colour version
            }
        }
        return out;
    }

    // Distance from every cell to the nearest marked one (two sweeps over the grid).
    function distances(marked) {
        const d = new Float32Array(G * G).fill(99);
        for (const i of marked) d[i] = 0;
        const near = (i, j, w) => { if (d[j] + w < d[i]) d[i] = d[j] + w; };
        for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
            const i = y * G + x;
            if (x) near(i, i - 1, 1);
            if (y) { near(i, i - G, 1); if (x) near(i, i - G - 1, 1.41); if (x < G - 1) near(i, i - G + 1, 1.41); }
        }
        for (let y = G - 1; y >= 0; y--) for (let x = G - 1; x >= 0; x--) {
            const i = y * G + x;
            if (x < G - 1) near(i, i + 1, 1);
            if (y < G - 1) { near(i, i + G, 1); if (x < G - 1) near(i, i + G + 1, 1.41); if (x) near(i, i + G - 1, 1.41); }
        }
        return d;
    }

    // Move and scale points so that any two shapes can be laid over each other.
    function toGrid(pts, x0, y0, x1, y1) {
        const k = FIT / Math.max(x1 - x0, y1 - y0, 1), ox = G / 2 - (x0 + x1) / 2 * k, oy = G / 2 - (y0 + y1) / 2 * k;
        const seen = new Set();
        for (const [x, y] of pts) seen.add(clamp(Math.round(y * k + oy), 0, G - 1) * G + clamp(Math.round(x * k + ox), 0, G - 1));
        return [...seen];
    }

    // Which pen a pixel's colour is closest to; 0 for greys.
    function penOf(r, g, b) {
        const hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo;
        if (hi < 60 || c < hi * 0.35) return 0;
        let h = hi === r ? ((g - b) / c) % 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4;
        h = (h * 60 + 360) % 360;
        return h < 14 || h >= 342 ? 1 : h < 38 ? 2 : h < 68 ? 3 : h < 165 ? 4 : h < 255 ? 5 : 6;
    }

    const atlas = document.createElement('canvas');
    let COLS = 1;
    function collect() {
        const chars = characters();
        COLS = 40;
        atlas.width = COLS * T; atlas.height = Math.ceil((chars.length + 1) / COLS) * T;
        const g = atlas.getContext('2d', { willReadFrequently: true });
        g.font = `${T * 0.74}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
        const put = (s, i) => g.fillText(s, (i % COLS + 0.5) * T, (Math.floor(i / COLS) + 0.54) * T);
        chars.forEach(put);
        put('\u{1fffe}', chars.length); // what this device shows for a picture it does not have
        const px = g.getImageData(0, 0, atlas.width, atlas.height).data, AW = atlas.width;
        const sum = (i) => {
            let h = 0;
            const ox = (i % COLS) * T, oy = Math.floor(i / COLS) * T;
            for (let y = 0; y < T; y += 2) for (let x = 0; x < T; x += 2) h = (h * 31 + px[((oy + y) * AW + ox + x) * 4 + 3]) | 0;
            return h;
        };
        const missing = sum(chars.length);

        return chars.map((ch, i) => {
            const ox = (i % COLS) * T, oy = Math.floor(i / COLS) * T;
            const at = (x, y) => ((oy + y) * AW + ox + x) * 4;
            const solid = (x, y) => x >= 0 && y >= 0 && x < T && y < T && px[at(x, y) + 3] > 110;
            const light = (x, y) => { const k = at(x, y); return px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11; };
            const outline = [], inner = [], pens = new Float32Array(7);
            let x0 = T, y0 = T, x1 = 0, y1 = 0, area = 0;
            for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
                if (!solid(x, y)) continue;
                area++;
                if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
                const k = at(x, y);
                pens[penOf(px[k], px[k + 1], px[k + 2])]++;
                if (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)) outline.push([x, y]);
                else if (Math.abs(light(x + 1, y) - light(x - 1, y)) + Math.abs(light(x, y + 1) - light(x, y - 1)) > 70) inner.push([x, y]);
            }
            if (area < 60 || sum(i) === missing) return null;
            for (let c = 0; c < 7; c++) pens[c] /= area;
            const edge = toGrid(outline, x0, y0, x1, y1);
            const near = distances(edge), detail = inner.length ? toGrid(inner, x0, y0, x1, y1) : [];
            if (detail.length) {
                const d = distances(detail);
                for (let k = 0; k < near.length; k++) near[k] = Math.min(near[k], d[k] + 1.6); // lines inside count for less than the outline
            }
            for (let k = 0; k < near.length; k++) near[k] = Math.min(near[k], CAP);
            return { ch, i, edge, detail, near, pens, big: null, cost: 0, rank: 0, hx: 0, hy: 0, x: 0, y: 0, s: 0, a: 0, tx: 0, ty: 0, ts: 0, ta: 0, lag: 5 + Math.random() * 5 };
        }).filter(Boolean);
    }

    const all = collect(), N = all.length;
    const SHOW = 19; // one in the middle, 6 around it, 12 around those

    /* ---------- Finding ---------- */

    let strokes = []; // each: { pen, pts: [[x, y], ...] }

    function search() {
        const pts = [], ink = new Float32Array(7);
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, length = 0;
        for (const { pen, pts: p } of strokes) {
            for (let i = 0; i < p.length; i++) {
                const [x, y] = p[i];
                if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
                if (!i) { pts.push(p[0]); continue; }
                const [px, py] = p[i - 1], d = Math.hypot(x - px, y - py), n = Math.ceil(d / 3);
                for (let k = 1; k <= n; k++) pts.push([px + (x - px) * k / n, py + (y - py) * k / n]);
                length += d; ink[pen] += d;
            }
        }
        const size = Math.max(x1 - x0, y1 - y0);
        if (size < 12) return false;
        const mine = toGrid(pts, x0, y0, x1, y1), near = distances(mine);
        for (const e of all) {
            let a = 0, b = 0, c = 0, d = 0;
            for (const k of mine) a += e.near[k];                    // is there a line where I drew one?
            for (const k of e.edge) b += Math.min(near[k], CAP);     // did I draw one where there is a line?
            for (const k of e.detail) d += Math.min(near[k], CAP);   // a plain drawing means a plain picture
            for (let p = 1; p < 7; p++) if (ink[p]) c += ink[p] / length * (1 - Math.min(1, e.pens[p] * 1.7));
            e.cost = a / mine.length + b / e.edge.length + 0.3 * d / e.edge.length + c * 2.4;
        }
        [...all].sort((p, q) => p.cost - q.cost).forEach((e, r) => { e.rank = r; });
        // The more there is to go on, the fewer stay in.
        const sure = clamp(length / (size * 2.6), 0, 1);
        return Math.max(SHOW, Math.round(N * (SHOW / N) ** sure));
    }

    /* ---------- Where everything goes ---------- */

    const canvas = $('sky'), ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, cell = 24;
    let down = null, pause = 0, show = 0, wait = 0, seen = true;
    let mode = 'rest'; // rest, draw, found
    const spot = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }; // the page scrolls, so measure from the banner
    let mouse = null, clock = 0, note = null; // note: the sketch, tucked away under what it found

    function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1);
        if (!w || !h || (w === W && h === H && d === dpr)) return; // phones fire this when the address bar hides
        W = w; H = h; dpr = d;
        if (down || mode !== 'rest') { down = null; stopShow(); rest(); waitForShow(9000); }
        canvas.width = W * dpr; canvas.height = H * dpr;
        let cols = 1;
        for (cell = 60; cell > 8; cell -= 0.25) { cols = Math.floor(W / cell); if (cols * Math.floor(H / cell) >= N) break; }
        const rows = Math.ceil(N / cols), px = W / cols, py = H / rows;
        // Neighbours in the list look alike, so deal them out across the screen.
        const step = [977, 991, 997, 1009].find((s) => N % s) || 1;
        all.forEach((e, i) => {
            const k = (i * step) % N;
            e.hx = (k % cols + 0.5) * px; e.hy = (Math.floor(k / cols) + 0.5) * py;
            if (!e.s) { e.x = e.hx; e.y = e.hy; }
        });
        aim();
    }

    function aim(left = N) {
        const small = Math.min(W, H - 90), cx = W / 2, cy = (H - 90) / 2 + 8;
        for (const e of all) {
            e.tx = e.hx; e.ty = e.hy; e.ts = cell * 0.74; e.ta = 0.32;
            if (mode === 'draw') {
                const inn = e.rank < left;
                e.ta = inn ? 0.62 : 0.05;
                e.ts = cell * (inn ? 0.74 + 0.5 * (1 - left / N) : 0.5);
            }
            if (mode === 'found') {
                e.ta = 0.05; e.ts = cell * 0.5;
                if (e.rank < SHOW) {
                    const ring = e.rank === 0 ? 0 : e.rank < 7 ? 1 : 2, n = ring === 1 ? 6 : 12, k = ring === 1 ? e.rank - 1 : e.rank - 7;
                    const a = -Math.PI / 2 + (k + (ring === 2 ? 0.5 : 0)) * TAU / n;
                    const rx = [0, Math.min(small * 0.31, 230), Math.min(W / 2 - 26, small * 0.62)][ring], ry = [0, small * 0.29, Math.min(small * 0.6, cy - 30)][ring];
                    e.tx = cx + Math.cos(a) * rx; e.ty = cy + Math.sin(a) * Math.max(ry, ring === 2 ? small * 0.42 : 0);
                    e.ts = [clamp(small * 0.3, 52, 230), clamp(small * 0.145, 26, 104), clamp(small * 0.085, 18, 60)][ring];
                    e.ta = [1, 0.95, 0.5][ring];
                    e.big ||= enlarge(e);
                }
            }
        }
    }

    function enlarge(e) {
        const s = 320, c = document.createElement('canvas');
        c.width = c.height = s;
        const g = c.getContext('2d');
        g.font = `${s * 0.74}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
        g.fillText(e.ch, s / 2, s * 0.54);
        return c;
    }

    /* ---------- Drawing it all ---------- */

    function ink(g, list, fade = 1) {
        g.lineCap = g.lineJoin = 'round';
        for (const { pen, pts } of list) {
            g.strokeStyle = PENS[pen][1]; g.globalAlpha = fade;
            g.beginPath();
            g.moveTo(...pts[0]);
            for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
            g.lineTo(...pts[pts.length - 1]);
            g.stroke();
        }
        g.globalAlpha = 1;
    }

    function tuck() {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        strokes.forEach((s) => s.pts.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
        note = { list: strokes, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: 46 / Math.max(x1 - x0, y1 - y0, 1), t: still ? 1 : 0, out: 0 };
    }

    function frame(dt) {
        clock += dt;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const top = [], lt = still ? 1 : clock * 0.22, lx = W * (0.5 + 0.34 * Math.sin(lt * 1.3)), ly = H * (0.5 + 0.24 * Math.sin(lt * 2.1 + 1)), lr = Math.max(160, Math.min(W, H) * 0.5);
        for (const e of all) {
            const k = still ? 1 : 1 - Math.exp(-dt * e.lag);
            let ts = e.ts, ta = e.ta;
            if (mode === 'rest') {
                { // a slow light drifts over the dark
                    const d = Math.hypot(e.hx - lx, e.hy - ly) / lr;
                    if (d < 1) ta += 0.6 * (1 - d * d) ** 2;
                }
                if (mouse) { const d = Math.hypot(e.hx - mouse[0], e.hy - mouse[1]), r = cell * 3.6; if (d < r) { const n = (1 - d / r) ** 2; ts += cell * 1.1 * n; ta += 0.8 * n; } }
            }
            e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; e.s += (ts - e.s) * k; e.a += (ta - e.a) * k;
            if (e.s > cell * 1.05) { top.push(e); continue; }
            if (e.a < 0.02) continue;
            ctx.globalAlpha = Math.min(1, e.a);
            const s = e.s / 0.74;
            ctx.drawImage(atlas, (e.i % COLS) * T, Math.floor(e.i / COLS) * T, T, T, e.x - s / 2, e.y - s / 2, s, s);
        }
        top.sort((a, b) => a.s - b.s);
        for (const e of top) {
            ctx.globalAlpha = Math.min(1, e.a);
            const s = e.s / 0.74;
            if (e.big && e.s > 40) ctx.drawImage(e.big, e.x - s / 2, e.y - s / 2, s, s);
            else ctx.drawImage(atlas, (e.i % COLS) * T, Math.floor(e.i / COLS) * T, T, T, e.x - s / 2, e.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
        if (mode === 'draw' && strokes.length) { ctx.lineWidth = 7; ink(ctx, strokes); }
        if (note) {
            note.t = Math.min(1, note.t + dt / 0.55);
            if (mode !== 'found') note.out += dt / 0.25;
            if (note.out >= 1) note = null;
            else {
                const e = 1 - (1 - note.t) ** 3, k = 1 + (note.k - 1) * e;
                ctx.save();
                ctx.translate(note.cx + (W / 2 - note.cx) * e, note.cy + (H - 104 - note.cy) * e);
                ctx.scale(k, k); ctx.translate(-note.cx, -note.cy);
                ctx.lineWidth = (7 - 4 * e) / k;
                ink(ctx, note.list, (1 - note.out) * (1 - 0.25 * e));
                ctx.restore();
            }
        }
    }

    /* ---------- The pen ---------- */

    let pen = 0, stale = false;

    function begin(x, y, p) {
        clearTimeout(pause);
        if (mode !== 'draw') strokes = [];
        strokes.push({ pen: p, pts: [[x, y]] });
    }
    function line(x, y) {
        strokes[strokes.length - 1].pts.push([x, y]);
        mode = 'draw';
        stale = true; // searched once per frame, however fast the hand is
    }
    function look() { stale = false; const left = search(); if (left) aim(left); return left; }
    function gather() {
        if (!look()) return rest();
        tuck();
        mode = 'found';
        aim();
    }
    function rest() { clearTimeout(pause); strokes = []; stale = false; mode = 'rest'; aim(); }

    canvas.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        stopShow();
        const [x, y] = spot(e);
        down = { id: e.pointerId, x, y, was: mode, moved: false };
        mouse = null;
        canvas.setPointerCapture(e.pointerId);
        clearTimeout(pause);
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!down) { if (e.pointerType === 'mouse') mouse = spot(e); return; }
        if (e.pointerId !== down.id) return;
        if (!down.moved) {
            if (Math.hypot(spot(e)[0] - down.x, spot(e)[1] - down.y) < 5) return;
            down.moved = true;
            begin(down.x, down.y, pen);
        }
        for (const m of e.getCoalescedEvents?.() || [e]) line(...spot(m));
        if (!e.getCoalescedEvents?.().length) line(...spot(e));
    });
    const up = (e) => {
        if (!down || e.pointerId !== down.id) return;
        const d = down;
        down = null;
        if (d.moved || d.was === 'draw') pause = setTimeout(gather, 650); // time for another stroke
        else rest(); // a tap puts everything back
        waitForShow(14000);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => { mouse = null; });

    PENS.forEach(([name, c], i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.style.setProperty('--c', c);
        b.setAttribute('aria-label', name);
        b.addEventListener('click', () => { stopShow(); hold(i); waitForShow(14000); });
        $('pens').append(b);
    });
    function hold(i) { pen = i; [...$('pens').children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); ring(i); }
    function ring(i) { [...$('pens').children].forEach((b, k) => b.classList.toggle('on', k === i)); } // the demo rings its own pen, yours stays chosen
    hold(0);

    /* ---------- Left alone, the page shows how it is done ---------- */

    // Each drawing is a list of strokes, [pen, corners], in a box from -1 to 1.
    const trace = (f, n = 90) => Array.from({ length: n + 1 }, (_, i) => f(i / n * TAU));
    const wheel = (x, y, r) => [1, trace((a) => [x + Math.sin(a) * r, y - Math.cos(a) * r], 24)];
    const wing = [[0.97, -0.97], [0.62, -0.88], [0.2, -0.56], [-0.9, -0.88], [-1, -0.78], [-0.22, -0.12], [-0.5, 0.25], [-0.93, 0.24], [-0.97, 0.36], [-0.6, 0.55], [-0.82, 0.82]];
    const drawings = [
        [[5, [...wing, ...wing.map(([x, y]) => [-y, -x]).reverse()]]], // plane: one half, then its mirror image
        [ // steam train: engine, window, smoke, wheels
            [0, [[-0.74, 0.55], [-0.98, 0.93], [-0.74, 0.55], [-0.74, 0], [-0.58, 0], [-0.54, -0.2], [-0.68, -0.5], [-0.28, -0.5], [-0.4, -0.2], [-0.37, 0], [0.22, 0], [0.22, -0.35], [1, -0.35], [0.97, -0.2], [0.88, -0.2], [0.88, 0.55], [-0.74, 0.55]]],
            [0, [[0.34, -0.12], [0.74, -0.12], [0.74, 0.2], [0.34, 0.2], [0.34, -0.12]]],
            [0, [[-0.5, -0.64], [-0.56, -0.78], [-0.42, -0.94], [-0.2, -0.97], [-0.04, -0.82], [0.14, -0.88], [0.34, -0.85]]],
            wheel(-0.54, 0.83, 0.14), wheel(-0.24, 0.83, 0.14), wheel(0.26, 0.79, 0.19), wheel(0.66, 0.79, 0.19),
        ],
        [[1, trace((a) => [Math.sin(a) ** 3 * 0.94, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17])]], // heart
        [[3, trace((a) => { const n = Math.round(a / TAU * 10), r = n % 2 ? 0.46 : 1; return [Math.sin(a) * r, -Math.cos(a) * r]; }, 10)]], // star
    ];
    let turn = 0, acting = false; // acting: the drawing on screen is the demo's

    function waitForShow(ms) { clearTimeout(wait); if (!still) wait = setTimeout(perform, ms); }
    function stopShow() { show++; clearTimeout(wait); ring(pen); if (acting) { acting = false; rest(); } }
    async function perform() {
        if (!seen) return waitForShow(3000); // nobody is looking at the banner
        if (clock < 0.9) return waitForShow(100); // the pictures are still lighting up; a slow device takes longer
        const me = ++show, r = Math.min(W, H) * 0.23, cx = W / 2, cy = H / 2 - 16;
        const next = () => new Promise(requestAnimationFrame);
        const todo = []; // the whole drawing in small steps, so it is complete even when frames are slow
        for (const [p, pts] of drawings[turn++ % drawings.length]) pts.forEach(([x, y], i) => {
            if (!i) return todo.push([x, y, p, true]);
            const [px, py] = pts[i - 1], n = Math.ceil(Math.hypot(x - px, y - py) / 0.05);
            for (let k = 1; k <= n; k++) todo.push([px + (x - px) * k / n, py + (y - py) * k / n, p, false]);
        });
        const time = 1000 + todo.length * 8;
        rest();
        acting = true;
        const t0 = performance.now();
        for (let i = 0; i < todo.length;) {
            for (const to = Math.max(1, Math.min(1, (performance.now() - t0) / time) * todo.length); i < to; i++) {
                const [x, y, p, fresh] = todo[i];
                if (fresh) { ring(p); begin(cx + x * r, cy + y * r, p); } else line(cx + x * r, cy + y * r);
            }
            await next();
            if (me !== show) return;
        }
        await new Promise((ok) => setTimeout(ok, 350));
        if (me !== show) return;
        gather();
        await new Promise((ok) => setTimeout(ok, 3600));
        if (me !== show) return;
        acting = false;
        rest();
        ring(pen);
        waitForShow(9000);
    }

    /* ---------- Running ---------- */

    let last = 0, loop = 0;
    function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
        last = now;
        if (stale) look();
        frame(dt);
        loop = seen ? requestAnimationFrame(tick) : 0;
    }
    new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        if (seen && !loop) loop = requestAnimationFrame(tick);
    }).observe(canvas);
    resize();
    addEventListener('resize', resize);
    waitForShow(500);
})();
