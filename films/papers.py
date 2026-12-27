"""One short silent loop per paper. Render with ./render.sh

Shown 112 to 200 px wide, where one unit is 9 to 17 px: keep lines at 9 or thicker, and use few, large shapes."""
import numpy as np
from manim import *

config.pixel_width, config.pixel_height, config.frame_rate = 1080, 720, 30
config.frame_height, config.frame_width = 8, 12
config.background_color = "#000000"

INK, SOFT, DIM, BLUE_ = "#f5f5f7", "#8e8e93", "#3a3a40", "#3d9bff"
EASE = rate_functions.ease_in_out_cubic


def shape(kind, size, color=INK, width=11):
    m = {
        "circle": lambda: Circle(radius=size * 0.5),
        "square": lambda: Square(side_length=size * 0.9),
        "triangle": lambda: Triangle().scale_to_fit_height(size * 0.95),
        "diamond": lambda: Square(side_length=size * 0.72).rotate(PI / 4),
        "line": lambda: Line(LEFT * size * 0.55, RIGHT * size * 0.55),
        "cross": lambda: VGroup(Line(UL, DR), Line(UR, DL)).scale_to_fit_height(size * 0.75),
    }[kind]()
    return m.set_stroke(color, width).set_fill(opacity=0)


def frame(w, items=(), color=SOFT, width=9, size=.5):
    """A video frame: a 3:2 box holding shapes at (x, y) in -1..1."""
    h = w * 2 / 3
    box = RoundedRectangle(width=w, height=h, corner_radius=w * 0.05).set_stroke(color, width).set_fill(BLACK, 1)
    inner = VGroup(*[shape(k, h * size, INK, width + 2).move_to([x * w * 0.25, y * h * 0.23, 0]) for k, x, y in items])
    g = VGroup(box, inner)
    g.box, g.inner = box, inner
    return g


class Captions(Scene):
    """2025. Every clip gets a written description, so words can find it."""

    def construct(self):
        kinds = ["circle", "triangle", "square"]
        words = [[2.6, 3.6], [3.9, 2.0], [1.9, 3.3]]
        rows = []
        for i, (k, ws) in enumerate(zip(kinds, words)):
            y = 2.5 - i * 2.5
            f = frame(2.9, [(k, 0, 0)]).move_to([-4.1, y, 0])
            x, line = -1.8, VGroup()
            for w in ws:
                line.add(Line([x, y, 0], [x + w, y, 0]).set_stroke(SOFT, 36))
                x += w + .65
            rows.append((f, line))
        self.add(*[f for f, _ in rows])
        self.wait(.4)
        self.play(LaggedStart(*[LaggedStart(*[Create(s) for s in line], lag_ratio=.7) for _, line in rows], lag_ratio=.28), run_time=2.2)
        self.wait(.3)
        # the query is one of the phrases, drifting down onto its description
        hit_f, hit = rows[1]
        q = Line(ORIGIN, RIGHT * 3.9).set_stroke(BLUE_, 36).move_to([hit[0].get_center()[0], 3.65, 0])
        self.play(Create(q), run_time=.5)
        self.wait(.25)
        others = [m for i, (f, l) in enumerate(rows) if i != 1 for m in (f, l)]
        self.play(q.animate.move_to(hit[0]), run_time=1.1, rate_func=EASE)
        self.play(*[m.animate.set_stroke(opacity=.25) for m in others], hit_f.box.animate.set_stroke(BLUE_, 13), hit_f.inner.animate.set_stroke(BLUE_), run_time=.6)
        self.wait(1.7)
        self.play(FadeOut(q), *[FadeOut(l) for _, l in rows], *[f.box.animate.set_stroke(SOFT, 9, 1) for f, _ in rows], *[f.inner.animate.set_stroke(INK, 11, 1) for f, _ in rows], run_time=.8)


class Sketch(Scene):
    """2026. Place objects on a grid; the frame laid out that way comes forward."""

    def construct(self):
        w, h = 2.1, 1.4
        cells = VGroup(*[Rectangle(width=w, height=h).set_stroke(SOFT, 9).move_to([-3.5 + x * w / 2, y * h / 2, 0]) for y in (1, -1) for x in (-1, 1)])
        # corners as (x, y); wanted: a circle top right and a triangle bottom left
        layouts = [
            [("square", -1, 1), ("circle", 1, -1)],
            [("circle", 1, 1), ("diamond", -1, -1)],
            [("square", 1, 1), ("triangle", -1, -1)],
            [("circle", 1, 1), ("triangle", -1, -1)],
            [("circle", 1, 1), ("square", -1, -1)],
            [("diamond", -1, 1), ("triangle", 1, -1)],
        ]
        frames = [frame(3.0, k, size=.34).move_to([.8 + (i % 2) * 3.35, 2.45 - (i // 2) * 2.45, 0]) for i, k in enumerate(layouts)]
        self.add(cells, *frames)
        self.wait(.5)
        c = shape("circle", .85, BLUE_, 15).move_to(cells[1])
        t = shape("triangle", .85, BLUE_, 15).move_to(cells[2])
        self.play(GrowFromCenter(c), run_time=.6)
        self.play(*[frames[i].animate.set_stroke(opacity=.22) for i in (0, 2, 5)], run_time=.7)
        self.wait(.35)
        self.play(GrowFromCenter(t), run_time=.6)
        self.play(*[frames[i].animate.set_stroke(opacity=.22) for i in (1, 4)], frames[3].box.animate.set_stroke(BLUE_, 13), frames[3].inner.animate.set_stroke(BLUE_, 13), run_time=.7)
        self.wait(2)
        self.play(FadeOut(c), FadeOut(t), *[f.box.animate.set_stroke(SOFT, 9, 1) for f in frames], *[f.inner.animate.set_stroke(INK, 11, 1) for f in frames], run_time=.8)


class Questions(Scene):
    """2026. Each answer rules out about half, until one is left."""

    def construct(self):
        rng = np.random.default_rng(11)
        pts = []
        while len(pts) < 48:  # evenly loose, never touching
            p = rng.uniform(-1, 1, 2)
            if np.hypot(*p) < 1 and all(np.hypot(*(p - q)) > .21 for q in pts):
                pts.append(p)
        pts = np.array(pts)
        home = np.c_[pts * [5.2, 3.4], np.zeros(len(pts))]
        target = int(np.argmin(np.hypot(pts[:, 0] - .3, pts[:, 1] + .22)))
        dots = [Dot(p, radius=.17, color=INK) for p in home]
        self.add(*dots)
        self.wait(.5)
        alive, pos = np.arange(len(pts)), home.copy()
        for n, ang in enumerate([90, 0, 52, 128, 15, 80]):
            if len(alive) == 1:
                break
            def gap(g):  # room for the line between the two halves
                o = np.sort(pos[alive] @ np.array([np.sin(g * DEGREES), -np.cos(g * DEGREES), 0]))
                return o[len(o) // 2] - o[len(o) // 2 - 1]
            ang = max(range(ang - 35, ang + 36, 5), key=gap)
            d = np.array([np.sin(ang * DEGREES), -np.cos(ang * DEGREES), 0])
            along = np.array([np.cos(ang * DEGREES), np.sin(ang * DEGREES), 0])
            v = pos[alive] @ d
            order = np.sort(v)
            cut = (order[len(v) // 2 - 1] + order[len(v) // 2]) / 2
            side = np.sign(pos[target] @ d - cut)
            keep, drop = alive[np.sign(v - cut) == side], alive[np.sign(v - cut) != side]
            line = Line(d * cut - along * 9, d * cut + along * 9).set_stroke(BLUE_, 13)
            fast = max(.3, .55 - n * .05)
            self.play(Create(line), run_time=fast)
            self.play(*[dots[i].animate.set_opacity(0).shift(-d * side * .5) for i in drop], run_time=fast)
            # what is left spreads out to fill the space again
            c = pos[keep].mean(0) if len(keep) > 1 else pos[keep][0]
            r = np.abs(pos[keep] - c).max(0)[:2] if len(keep) > 1 else np.array([1, 1])
            k = min(4.6 / max(r[0], .4), 3.1 / max(r[1], .4), 2.0) if len(keep) > 1 else 1
            pos[keep] = (pos[keep] - c) * k
            size = .17 * (1.2 ** (n + 1))
            self.play(FadeOut(line), *[dots[i].animate.move_to(pos[i]).scale_to_fit_width(size * 2) for i in keep], run_time=fast + .1, rate_func=EASE)
            alive = keep
        for i in alive:
            if i != target:
                dots[i].set_opacity(0)
        self.play(dots[target].animate.set_color(BLUE_).move_to(ORIGIN).scale_to_fit_width(1.3), run_time=.5)
        ring = Circle(radius=.65, color=BLUE_, stroke_width=13)
        self.play(ring.animate.scale(3).set_stroke(opacity=0), run_time=.8)
        self.wait(1)
        fresh = [Dot(p, radius=.17, color=INK) for p in home]
        self.play(dots[target].animate.move_to(home[target]).scale_to_fit_width(.34).set_color(INK), *[FadeIn(f) for i, f in enumerate(fresh) if i != target], run_time=.9)


class Moments(Scene):
    """2026. Name it, recognise it, then find when it happens."""

    def construct(self):
        self.add(frame(3.9, [("triangle", 0, 0)]).move_to([0, 2.2, 0]))
        self.wait(.4)
        low, step = -1.75, 3.85
        # 1. which name
        names = VGroup(*[Line(ORIGIN, RIGHT * w).set_stroke(SOFT, 36).move_to([(i - 1) * step, low, 0]) for i, w in enumerate((1.9, 2.8, 2.3))])
        self.play(LaggedStart(*[Create(m) for m in names], lag_ratio=.2), run_time=.7)
        self.play(names[1].animate.set_stroke(BLUE_), run_time=.35)
        self.wait(.5)
        # 2. which clip
        opts = [frame(3.4, [(k, 0, 0)]).move_to([(i - 1) * step, low, 0]) for i, k in enumerate(["square", "circle", "triangle"])]
        self.play(FadeOut(names, shift=UP * .4), LaggedStart(*[FadeIn(o, shift=UP * .4) for o in opts], lag_ratio=.1), run_time=.7)
        self.play(opts[2].box.animate.set_stroke(BLUE_, 13), opts[2].inner.animate.set_stroke(BLUE_), run_time=.35)
        self.wait(.5)
        # 3. when, along the whole video
        ks = ["circle", "square", "triangle", "triangle", "circle"]
        strip = [frame(2.1, [(k, 0, 0)], size=.55).move_to([(i - 2) * 2.3, -1.4, 0]) for i, k in enumerate(ks)]
        bar = Line([-5.65, -2.9, 0], [5.65, -2.9, 0]).set_stroke(DIM, 20)
        self.play(*[FadeOut(o, shift=UP * .4) for o in opts], *[FadeIn(s, shift=UP * .4) for s in strip], FadeIn(bar), run_time=.7)
        x0, x1 = strip[2].get_left()[0], strip[3].get_right()[0]
        found = Line([x0, -2.9, 0], [x1, -2.9, 0]).set_stroke(BLUE_, 36)
        self.play(Create(found), *[strip[i].animate.set_stroke(BLUE_) for i in (2, 3)], run_time=.9)
        self.wait(1.7)
        self.play(*[FadeOut(m) for m in (*strip, bar, found)], run_time=.7)


class Anomaly(Scene):
    """2023. The score stays low until something does not belong."""

    def construct(self):
        n, gap, odd = 14, 3.6, 5
        reel = VGroup(*[frame(3.2, [("cross" if i == odd else "circle", 0, 0)]) for i in range(n)])
        for i, f in enumerate(reel):
            f.move_to([(i - 1) * gap - 4.3, 2.3, 0])
        t = ValueTracker(0)
        span = 8 * gap  # ends on plain frames, exactly as it began
        start = [f.get_center() for f in reel]
        for f, s in zip(reel, start):
            f.add_updater(lambda m, s=s: m.move_to(s - RIGHT * t.get_value()))

        def score(x):  # x: place along the film
            return .12 * np.sin(x * 7 * TAU / span) + 3.0 * np.exp(-((x - start[odd][0]) / 1.0) ** 2)

        def curve():
            now, xs = t.get_value(), np.linspace(-6.2, 0, 150)
            p = np.array([[x, -2.8 + score(x + now), 0] for x in xs])
            g = VGroup()
            hot = p[:, 1] > -2.2
            i = 0
            while i < len(p) - 1:
                j = i
                while j < len(p) - 1 and hot[j] == hot[i]:
                    j += 1
                g.add(VMobject().set_points_as_corners(p[i:j + 1]).set_stroke(BLUE_ if hot[i] else SOFT, 15))
                i = j
            g.add(Dot(p[-1], radius=.3, color=BLUE_ if hot[-1] else INK))
            return g

        def mark(m):
            on = m.get_center()[0] < 1.6
            m.box.set_stroke(BLUE_ if on else SOFT, 13 if on else 9)
            m.inner.set_stroke(BLUE_ if on else INK, 13 if on else 11)

        reel[odd].add_updater(mark)
        self.add(reel, always_redraw(curve))
        at = start[odd][0]
        self.play(t.animate.set_value(at), run_time=3.6, rate_func=rate_functions.ease_in_out_sine)
        self.wait(1.1)
        self.play(t.animate.set_value(span), run_time=3.4, rate_func=rate_functions.ease_in_out_sine)


class Lab(Scene):
    """Home page, shown small, so the lines are bold. A lab that runs itself: test a sample, look closer, guess again, until one is a crystal."""

    def construct(self):
        rng = np.random.default_rng(5)
        cols, rows, pitch = 3, 4, 1.5
        well = lambda c, r: np.array([-3.7 + (c - (cols - 1) / 2) * pitch, ((rows - 1) / 2 - r) * pitch, 0])
        eye, big, small = np.array([2.56, 0, 0]), 2.85, .7

        # atoms of a perfect crystal, and jumbled versions of the same atoms
        gap = 1.2
        crystal = np.array([[(i + (j % 2) / 2) * gap, j * gap * .866] for j in range(-4, 5) for i in range(-4, 5)])
        crystal = crystal[np.hypot(*crystal.T) < big - .45]

        def jumble(mess):
            p = crystal + rng.normal(0, mess, crystal.shape)
            for _ in range(80):  # push apart any that overlap, and keep them inside the lens
                d = p[:, None] - p[None]
                far = np.hypot(d[..., 0], d[..., 1]) + np.eye(len(p)) * 9
                p = p + (d / far[..., None] * np.clip(.75 - far, 0, None)[..., None]).sum(1) * .4
                r = np.hypot(*p.T)
                p = p * np.minimum(1, (big - .42) / r)[:, None]
            return p

        # each guess lands nearer the right sample and looks more orderly
        tests = [((0, 0), .7), ((2, 3), .55), ((0, 2), .4), ((2, 0), .22), ((1, 2), .1), ((1, 1), 0)]
        looks = [jumble(m) if m else crystal for _, m in tests]
        at = lambda p: np.array([*(eye[:2] + p), 0])

        tray = VGroup(*[Circle(radius=.42, color=SOFT, stroke_width=9).move_to(well(c, r)).set_stroke(opacity=.8) for c in range(cols) for r in range(rows)])
        atoms = VGroup(*[Dot(at(p), radius=.23, color=INK) for p in looks[0]])
        lens = Circle(radius=big, color=INK, stroke_width=13).move_to(eye)
        spot = Circle(radius=small, color=INK, stroke_width=13).move_to(well(*tests[0][0]))

        def beam():
            """The two lines that touch both circles, so the lens reads as a close-up."""
            a = spot.get_center()
            d = eye - a
            dist = np.hypot(d[0], d[1])
            base, tilt = np.arctan2(d[1], d[0]), np.arccos((small - big) / dist)
            out = VGroup()
            for sign in (1, -1):
                n = np.array([np.cos(base + sign * tilt), np.sin(base + sign * tilt), 0])
                out.add(Line(a + n * small, eye + n * big).set_stroke(SOFT, 8, .7))
            return out

        lines = always_redraw(beam)
        self.add(tray, lines, lens, atoms, spot)
        self.wait(.7)
        done = VGroup()
        for i, (((c, r), _), look) in enumerate(zip(tests, looks)):
            if i:
                self.play(spot.animate.move_to(well(c, r)), *[a.animate.move_to(at(p)) for a, p in zip(atoms, look)], run_time=.75, rate_func=EASE)
            if i < len(tests) - 1:  # tested, not it
                mark = Dot(well(c, r), radius=.17, color=SOFT)
                done.add(mark)
                self.play(FadeIn(mark), run_time=.2)
                self.wait(.2)

        bonds = VGroup(*[
            Line(at(p), at(q)).set_stroke(BLUE_, 10, .7)
            for n, p in enumerate(crystal) for q in crystal[n + 1:] if np.hypot(*(p - q)) < gap * 1.05
        ])
        hit = Dot(well(*tests[-1][0]), radius=.42, color=BLUE_)
        self.bring_to_front(atoms)
        self.add(bonds, atoms)
        self.play(FadeIn(bonds), FadeIn(hit), atoms.animate.set_color(BLUE_), lens.animate.set_color(BLUE_), spot.animate.set_color(BLUE_), run_time=.5)
        self.wait(1.7)
        # clear the tray and start on the next material
        self.play(FadeOut(bonds), FadeOut(hit), FadeOut(done), atoms.animate.set_color(INK), lens.animate.set_color(INK), spot.animate.set_color(INK), run_time=.5)
        self.play(spot.animate.move_to(well(*tests[0][0])), *[a.animate.move_to(at(p)) for a, p in zip(atoms, looks[0])], run_time=.9, rate_func=EASE)
