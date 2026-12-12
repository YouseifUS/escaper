/* Figures for the handbook "Essence of Linear Algebra".
   Each HB.fig(id, spec) is drawn where the page has data-fig="id".
   A 2×2 matrix is [a, b, c, d], read row by row. */
(function () {
  "use strict";
  const { fig, INK, I2, ap, mul, mix, det, inv, add, sub, scale, dot, len, clamp, chain, n, col, mat, tint } = window.HB;

  const WIDE = [-5, 5, -3.5, 3.5];
  const SMALL = [-3, 3, -3, 3];
  const PLAY = { t: { min: 0, max: 1, step: 0.01, play: true } };
  const ROT = [0, -1, 1, 0];
  const SHEAR = [1, 1, 0, 1];
  const unit = (v) => scale(v, 1 / (len(v) || 1));
  const sign = (x) => (x < 0 ? "-" : "+");

  /** The picture used all through the book: the old grid in grey, the moved
      grid in blue, and where the two basis vectors land. */
  function moved(g, M, o = {}) {
    g.bg({ nums: o.nums });
    g.grid(M, o.grid);
    if (o.under) o.under();
    g.vec(ap(M, [1, 0]), { color: INK.i, label: o.plain ? null : "\\hat{\\imath}", far: o.far });
    g.vec(ap(M, [0, 1]), { color: INK.j, label: o.plain ? null : "\\hat{\\jmath}", far: o.far });
  }

  // ═════════════ 1. Vectors ═════════════
  fig("c1-coords", {
    alt: "An arrow from the origin. Dotted steps show the walk along x and then along y that its two coordinates describe.",
    view: WIDE,
    handles: { v: { at: [3, 2], color: INK.v } },
    draw(g, s) {
      const [x, y] = s.v;
      g.bg({ nums: true });
      g.seg([0, 0], [x, 0], { color: INK.i, w: 4, dash: "1 9" });
      g.seg([x, 0], [x, y], { color: INK.j, w: 4, dash: "1 9" });
      if (x) g.label([x / 2, 0], n(x), { color: INK.i, dy: y >= 0 ? 30 : -30, bg: true });
      if (y) g.label([x, y / 2], n(y), { color: INK.j, dx: x >= 0 ? 26 : -26, bg: true });
      g.vec([x, y], { color: INK.v, label: "\\vv", far: 32 });
      g.readout(`\\cv{\\vv} = ${col([tint(n(x), INK.i), tint(n(y), INK.j)])} \\qquad \\text{walk } \\ci{${n(x)}} \\text{ along } x \\text{, then } \\cj{${n(y)}} \\text{ along } y`);
    },
  });

  fig("c1-add", {
    alt: "Two arrows v and w. A copy of w starts at the tip of v. The arrow from the origin to the end of that copy is the sum.",
    view: [-4, 8, -4.2, 4.2],
    handles: { v: { at: [1, 2], color: INK.v }, w: { at: [3, -1], color: INK.w } },
    draw(g, s) {
      const v = s.v, w = s.w, sum = add(v, w);
      g.bg({ nums: 2 });
      g.vec(w, { color: INK.w, o: 0.38, label: "\\ww", far: 32 });
      g.vec(sum, { color: INK.bone, label: "\\vv + \\ww", lp: "mid", side: -1 });
      g.vec(v, { color: INK.v, label: "\\vv", lp: "mid" });
      g.vec(sum, { from: v, color: INK.w, label: "\\ww", lp: "mid" });
      g.readout(`${col(v, INK.v)} + ${col(w, INK.w)} = ${col([`${n(v[0])} ${sign(w[0])} ${n(Math.abs(w[0]))}`, `${n(v[1])} ${sign(w[1])} ${n(Math.abs(w[1]))}`])} = ${col(sum)}`);
    },
  });

  fig("c1-scale", {
    alt: "An arrow v and a scaled copy of it on the same line through the origin.",
    view: [-5, 7, -3.5, 3.5],
    params: { c: { min: -2, max: 3, step: 0.1, value: 2, tex: "c" } },
    draw(g, s) {
      const v = [2, 1], c = s.c, cv = scale(v, c);
      g.bg({ nums: 2 });
      g.line([0, 0], v, { color: INK.v, w: 1.4, o: 0.4, dash: "3 7" });
      g.vec(cv, { color: INK.v, label: `${n(c)}\\,\\vv`, dy: -20, dx: -6 });
      g.vec(v, { color: INK.bone, w: 2.4, o: 0.75, label: "\\vv", lp: "mid", side: -1 });
      const what = c < 0 ? (Math.abs(c) === 1 ? "flipped" : "flipped, then " + (Math.abs(c) > 1 ? "stretched" : "squished")) : c === 1 ? "unchanged" : c === 0 ? "shrunk to the origin" : c > 1 ? "stretched" : "squished";
      g.readout(`${n(c)} \\cdot ${col(v)} = ${col([`${n(c)} \\cdot 2`, `${n(c)} \\cdot 1`])} = ${col(cv, INK.v)} \\qquad \\text{${what}}`);
    },
  });

  // ═════════════ 2. Linear combinations, span, basis ═════════════
  fig("c2-basis", {
    alt: "The vector with coordinates x and y drawn as x copies of i-hat followed by y copies of j-hat.",
    view: WIDE,
    handles: { v: { at: [3, -2], color: INK.v } },
    draw(g, s) {
      const [x, y] = s.v;
      g.bg({ nums: true });
      g.vec([x, 0], { color: INK.i, w: 3, o: 0.55 });
      g.vec([x, y], { from: [x, 0], color: INK.j, w: 3, o: 0.55 });
      if (x) g.label([x / 2, 0], `${n(x)}\\,\\hat{\\imath}`, { color: INK.i, dy: y >= 0 ? 30 : -24, bg: true });
      if (y) g.label([x, y / 2], `${n(y)}\\,\\hat{\\jmath}`, { color: INK.j, dx: x >= 0 ? 36 : -36, bg: true });
      g.vec([x, y], { color: INK.v, w: 3, label: "\\vv", far: 32 });
      g.vec([1, 0], { color: INK.i, w: 4.6 });
      g.vec([0, 1], { color: INK.j, w: 4.6 });
      g.readout(`\\cv{\\vv} = ${col([tint(n(x), INK.i), tint(n(y), INK.j)])} = \\ci{${n(x)}}\\,\\ihat + \\cj{${y < 0 ? `(${n(y)})` : n(y)}}\\,\\jhat`);
    },
  });

  fig("c2-combo", {
    alt: "Two fixed arrows v and w. Two sliders scale them, and the scaled arrows are added tip to tail.",
    view: [-6, 6, -4.2, 4.2],
    params: {
      a: { min: -2, max: 2, step: 0.1, value: 1.5, tex: "a" },
      b: { min: -2, max: 2, step: 0.1, value: -1, tex: "b" },
    },
    draw(g, s) {
      const v = [1, 1], w = [2, -1], av = scale(v, s.a), bw = scale(w, s.b), r = add(av, bw);
      g.bg();
      g.grid([v[0], w[0], v[1], w[1]], { color: INK.p, o: 0.22, n: 8 });
      g.vec(av, { color: INK.v, w: 3, o: 0.6 });
      g.vec(r, { from: av, color: INK.w, w: 3, o: 0.6 });
      g.vec(v, { color: INK.v, label: "\\vv" });
      g.vec(w, { color: INK.w, label: "\\ww" });
      g.vec(r, { color: INK.bone, w: 3 });
      g.dot(r, { color: INK.bone, r: 6 });
      g.readout(`a\\,\\cv{\\vv} + b\\,\\cw{\\ww} = ${n(s.a)}${col(v, INK.v)} + ${s.b < 0 ? `(${n(s.b)})` : n(s.b)}${col(w, INK.w)} = ${col(r)}`);
    },
  });

  fig("c2-span-plane", {
    alt: "Two arrows pointing in different directions. Their span is shaded: it covers the whole plane.",
    view: SMALL, w: 420,
    draw(g) {
      const v = [1.6, 0.8], w = [-0.8, 1.5];
      g.poly([[-3, -3], [3, -3], [3, 3], [-3, 3]], { fill: INK.p, fo: 0.16 });
      g.bg();
      g.grid([v[0], w[0], v[1], w[1]], { color: INK.p, o: 0.3, n: 6 });
      g.vec(v, { color: INK.v, label: "\\vv" });
      g.vec(w, { color: INK.w, label: "\\ww" });
    },
  });
  fig("c2-span-line", {
    alt: "Two arrows on the same line through the origin. Their span is only that line.",
    view: SMALL, w: 420,
    draw(g) {
      const v = [1.6, 0.8], w = [-1, -0.5];
      g.bg();
      g.line([0, 0], v, { color: INK.p, w: 7, o: 0.45 });
      g.vec(v, { color: INK.v, label: "\\vv", dy: -14 });
      g.vec(w, { color: INK.w, label: "\\ww", dy: 16 });
    },
  });

  fig("c2-span3d", {
    alt: "Two arrows in 3D span a flat sheet through the origin. A third arrow either lies in the sheet or sticks out of it.",
    view: WIDE,
    params: {
      h: { min: 0, max: 1.6, step: 0.05, value: 1.2, label: "Lift the third vector" },
      az: { min: -30, max: 110, step: 1, value: 32, label: "Turn the view", out: false },
    },
    draw(g, s) {
      const P = g.cam(s.az, 20, { s: 1.25, at: [0, -0.4] });
      const v = [1.6, 0.6, 0.2], w = [-0.6, 1.6, 0.7];
      // The normal to the sheet, used to lift the third vector off it.
      let nrm = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
      const nl = Math.hypot(...nrm);
      nrm = nrm.map((x) => x / nl);
      const comb = (a, b, c = 0) => [0, 1, 2].map((i) => a * v[i] + b * w[i] + c * nrm[i]);
      const axis = (p, name) => { g.seg(P(p.map((x) => -x)), P(p), { color: INK.ash, w: 1.3, o: 0.6 }); g.label(P(p), name, { color: INK.ash, size: "s", dx: 10, dy: -6 }); };
      axis([2.6, 0, 0], "x"); axis([0, 2.6, 0], "y"); axis([0, 0, 2.1], "z");
      g.poly([comb(-1.4, -1.4), comb(1.4, -1.4), comb(1.4, 1.4), comb(-1.4, 1.4)].map(P), { fill: INK.p, fo: 0.2, color: INK.p, w: 1.2, o: 0.6 });
      for (let k = -1; k <= 1; k += 0.5) {
        g.seg(P(comb(k, -1.4)), P(comb(k, 1.4)), { color: INK.p, w: 1, o: 0.35 });
        g.seg(P(comb(-1.4, k)), P(comb(1.4, k)), { color: INK.p, w: 1, o: 0.35 });
      }
      const foot = comb(0.75, 0.6), u = comb(0.75, 0.6, s.h);
      if (s.h > 0.02) g.seg(P(foot), P(u), { color: INK.bone, w: 1.4, dash: "3 6", o: 0.7 });
      g.vec(P(v), { from: P([0, 0, 0]), color: INK.v, label: "\\vv" });
      g.vec(P(w), { from: P([0, 0, 0]), color: INK.w, label: "\\ww" });
      g.vec(P(u), { from: P([0, 0, 0]), color: INK.bone, label: "\\uu" });
      g.readout(s.h > 0.02
        ? "\\uu \\text{ points out of the sheet} \\qquad \\text{independent: the span is all of 3D}"
        : "\\uu \\text{ lies in the sheet} \\qquad \\text{redundant: the span is still the sheet}");
    },
  });

  // ═════════════ 3. Linear transformations and matrices ═════════════
  fig("c3-curvy", {
    alt: "A grid whose lines have been bent into curves.",
    view: SMALL, w: 420,
    draw(g) {
      g.bg();
      const f = (x, y) => [x + 0.45 * Math.sin(1.3 * y), y + 0.45 * Math.sin(1.3 * x)];
      for (let k = -5; k <= 5; k++) {
        const a = [], b = [];
        for (let t = -5; t <= 5.001; t += 0.2) { a.push(f(k, t)); b.push(f(t, k)); }
        const st = { color: INK.k, w: k === 0 ? 2 : 1.25, o: k === 0 ? 0.85 : 0.36 };
        g.path(a, st); g.path(b, st);
      }
    },
  });
  fig("c3-shifted", {
    alt: "A grid with straight lines whose center has moved away from the origin.",
    view: SMALL, w: 420,
    draw(g) {
      g.bg();
      const M = [1, 0.4, 0.2, 1], c = [0.9, 0.7];
      for (let k = -8; k <= 8; k++) {
        const st = { color: INK.k, w: k === 0 ? 2 : 1.25, o: k === 0 ? 0.85 : 0.36 };
        g.seg(add(ap(M, [k, -8]), c), add(ap(M, [k, 8]), c), st);
        g.seg(add(ap(M, [-8, k]), c), add(ap(M, [8, k]), c), st);
      }
      g.vec(c, { color: INK.bone, w: 2.6 });
      g.dot([0, 0], { color: INK.ash, r: 5 });
    },
  });
  fig("c3-linear", {
    alt: "A grid whose lines are still straight, parallel and evenly spaced, with its center at the origin.",
    view: SMALL, w: 420,
    draw(g) {
      g.bg();
      g.grid([1, 0.6, 0.3, 1.1]);
      g.dot([0, 0], { color: INK.bone, r: 5 });
    },
  });

  fig("c3-follow", {
    alt: "A transformation that sends i-hat to (1, −2) and j-hat to (3, 0). The vector (−1, 2) lands on (5, 2).",
    view: [-4.5, 7.5, -4.2, 4.2],
    params: PLAY,
    draw(g, s) {
      const M = mix(I2, [1, 3, -2, 0], s.t), i = ap(M, [1, 0]), j = ap(M, [0, 1]), v = ap(M, [-1, 2]);
      moved(g, M, {
        nums: 2,
        under() {
          g.vec(scale(i, -1), { color: INK.i, w: 2.4, o: 0.5 });
          g.vec(v, { from: scale(i, -1), color: INK.j, w: 2.4, o: 0.5 });
        },
      });
      g.vec(v, { color: INK.v, label: "\\vv" });
      g.readout(`\\cv{\\vv} = -1\\,\\ihat + 2\\,\\jhat = -1${col(i, INK.i)} + 2${col(j, INK.j)} = ${col(v, INK.v)}`);
    },
  });

  fig("c3-rot", {
    alt: "The plane turned a quarter turn counterclockwise: i-hat lands on (0, 1) and j-hat on (−1, 0).",
    view: SMALL, w: 420,
    params: PLAY,
    draw(g, s) { moved(g, mix(I2, ROT, s.t)); },
  });
  fig("c3-shear", {
    alt: "A shear: i-hat stays put and j-hat leans over to (1, 1).",
    view: SMALL, w: 420,
    params: PLAY,
    draw(g, s) { moved(g, mix(I2, SHEAR, s.t)); },
  });

  fig("c3-lab", {
    alt: "A grid that follows two movable arrows, the landing places of i-hat and j-hat.",
    view: WIDE,
    handles: {
      i: { at: [1, 2], color: INK.i, name: "Where i-hat lands. Use the arrow keys." },
      j: { at: [3, 1], color: INK.j, name: "Where j-hat lands. Use the arrow keys." },
    },
    draw(g, s) {
      const M = [s.i[0], s.j[0], s.i[1], s.j[1]];
      moved(g, M, { nums: true, far: 32 });
      const d = det(M);
      g.readout(`${mat(M)}\\begin{bmatrix}x\\\\y\\end{bmatrix} = x${col(s.i, INK.i)} + y${col(s.j, INK.j)}` + (Math.abs(d) < 1e-9 ? "\\qquad \\text{the columns line up: space is flat}" : ""));
    },
  });

  fig("c3-squish", {
    alt: "A transformation whose two columns lie on one line: the whole plane is flattened onto that line.",
    view: WIDE,
    params: PLAY,
    draw(g, s) {
      const M = mix(I2, [2, -2, 1, -1], s.t);
      g.bg();
      if (s.t > 0.98) g.line([0, 0], [2, 1], { color: INK.k, w: 6, o: 0.3 });
      g.grid(M);
      g.vec(ap(M, [1, 0]), { color: INK.i, label: "\\hat{\\imath}", dy: -12 });
      g.vec(ap(M, [0, 1]), { color: INK.j, label: "\\hat{\\jmath}", dy: 12 });
      g.readout(`${mat(M)} \\qquad \\text{${s.t > 0.98 ? "all of 2D lands on one line" : "the columns are closing in on one line"}}`);
    },
  });

  // ═════════════ 4. Matrix multiplication as composition ═════════════
  fig("c4-compose", {
    alt: "The plane is first turned a quarter turn, then sheared. Together: i-hat lands on (1, 1) and j-hat on (−1, 0).",
    view: WIDE,
    params: { t: { min: 0, max: 2, step: 0.01, play: true, stages: 2 } },
    draw(g, s) {
      const M = chain([ROT, SHEAR], s.t);
      moved(g, M);
      const step = s.t <= 0 ? "\\text{start}" : s.t <= 1 ? "\\text{step 1: rotate}" : "\\text{step 2: then shear}";
      g.readout(`${step} \\qquad ${mat(M)}` + (s.t >= 2 ? ` = \\underbrace{${mat(SHEAR, true)}}_{\\text{shear}}\\underbrace{${mat(ROT, true)}}_{\\text{rotation}}` : ""));
    },
  });
  fig("c4-order-a", {
    alt: "Shear first, then rotate: i-hat ends on (0, 1) and j-hat on (−1, 1).",
    view: SMALL, w: 420,
    params: { t: { min: 0, max: 2, step: 0.01, play: true, stages: 2 } },
    draw(g, s) { moved(g, chain([SHEAR, ROT], s.t)); },
  });
  fig("c4-order-b", {
    alt: "Rotate first, then shear: i-hat ends on (1, 1) and j-hat on (−1, 0).",
    view: SMALL, w: 420,
    params: { t: { min: 0, max: 2, step: 0.01, play: true, stages: 2 } },
    draw(g, s) { moved(g, chain([ROT, SHEAR], s.t)); },
  });

  // ───────────── Shared 3D pieces ─────────────
  const TURN = { min: -30, max: 110, step: 1, value: 32, label: "Turn the view", out: false };
  const sum3 = (...vs) => vs.reduce((p, v) => [p[0] + v[0], p[1] + v[1], p[2] + v[2]], [0, 0, 0]);
  const scale3 = (v, c) => [v[0] * c, v[1] * c, v[2] * c];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Determinant of the 3×3 matrix whose columns are a, b, c. */
  const det3 = (a, b, c) => dot3(a, cross(b, c));

  function axes3(g, P, L = 2.4) {
    [[[L, 0, 0], "x"], [[0, L, 0], "y"], [[0, 0, L], "z"]].forEach(([p, name]) => {
      g.seg(P(scale3(p, -1)), P(p), { color: INK.ash, w: 1.3, o: 0.55 });
      g.label(P(p), name, { color: INK.ash, size: "s", dx: 10, dy: -6 });
    });
  }
  /** The slanted box with edges a, b, c from the origin. */
  function box(g, P, a, b, c, o = {}) {
    const V = [[0, 0, 0], a, b, c, sum3(a, b), sum3(a, c), sum3(b, c), sum3(a, b, c)];
    const F = [[0, 1, 4, 2], [0, 1, 5, 3], [0, 2, 6, 3], [3, 5, 7, 6], [2, 4, 7, 6], [1, 4, 7, 5]];
    const E = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 4], [2, 6], [3, 5], [3, 6], [4, 7], [5, 7], [6, 7]];
    if (o.fill) F.forEach((f) => g.poly(f.map((k) => P(V[k])), { fill: o.fill, fo: o.fo ?? 0.09 }));
    E.forEach(([p, q]) => g.seg(P(V[p]), P(V[q]), { color: o.color || INK.ash, w: o.w ?? 1.3, o: o.o ?? 0.7, dash: o.dash }));
  }
  /** Arrows from the origin, the far ones first so near ones cover them. */
  function arrows3(g, P, list) {
    const O = P([0, 0, 0]);
    list.slice().sort((p, q) => P.depth(p[0]) - P.depth(q[0])).forEach(([v, color, label, extra]) => g.vec(P(v), { from: O, color, label, ...extra }));
  }
  const mat3 = (i, j, k) => `\\begin{bmatrix}${[0, 1, 2].map((r) => `${tint(n(i[r]), INK.i)} & ${tint(n(j[r]), INK.j)} & ${tint(n(k[r]), INK.k)}`).join("\\\\")}\\end{bmatrix}`;

  // ═════════════ 5. Three-dimensional linear transformations ═════════════
  fig("c5-rot", {
    alt: "Three basis vectors in 3D and a unit cube. Space turns a quarter turn about the y-axis: i-hat lands on (0, 0, −1), j-hat stays, k-hat lands on (1, 0, 0).",
    view: WIDE,
    params: { t: { min: 0, max: 1, step: 0.01, play: true }, az: TURN },
    draw(g, s) {
      const P = g.cam(s.az, 20, { s: 1.75, at: [0, -0.2] });
      const th = s.t * Math.PI / 2, c = Math.cos(th), sn = Math.sin(th);
      const R = (p) => [p[0] * c + p[2] * sn, p[1], -p[0] * sn + p[2] * c];
      const i = R([1, 0, 0]), j = R([0, 1, 0]), k = R([0, 0, 1]);
      axes3(g, P, 1.8);
      box(g, P, [1, 0, 0], [0, 1, 0], [0, 0, 1], { o: 0.4, dash: "3 5" });
      box(g, P, i, j, k, { fill: INK.k, fo: 0.07, color: INK.k, o: 0.65 });
      arrows3(g, P, [[i, INK.i, "\\hat{\\imath}"], [j, INK.j, "\\hat{\\jmath}"], [k, INK.k, "\\hat{k}"]]);
      g.readout(`${mat3(i, j, k)} \\qquad \\text{columns: where } \\ihat,\\ \\jhat,\\ \\khat \\text{ land}`);
    },
  });

  // ═════════════ 6. The determinant ═════════════
  /** A shaded region: purple when its signed area is positive, grey with a
      dashed edge when it is negative (orientation flipped). */
  function signedArea(g, pts, d) {
    if (d < 0) g.poly(pts, { fill: INK.ash, fo: 0.34, color: INK.bone, w: 1.5, dash: "5 5", o: 0.8 });
    else g.poly(pts, { fill: INK.p, fo: 0.4, color: INK.p, w: 1.6 });
  }
  /** A moved grid with the unit square's image shaded and its area written on it. */
  function areaScene(g, M, o = {}) {
    const i = ap(M, [1, 0]), j = ap(M, [0, 1]), d = det(M);
    g.bg({ nums: o.nums });
    g.grid(M);
    signedArea(g, [[0, 0], i, add(i, j), j], d);
    g.vec(i, { color: INK.i, label: "\\hat{\\imath}", far: o.far });
    g.vec(j, { color: INK.j, label: "\\hat{\\jmath}", far: o.far });
    // A small shape has no room for its label: write it underneath instead.
    const big = Math.abs(d) >= 2, low = Math.min(0, i[1], j[1], i[1] + j[1]);
    const at = big ? scale(add(i, j), 0.5) : [(i[0] + j[0]) / 2, low];
    if (Math.abs(d) > 0.02) g.label(at, `\\text{area } ${n(Math.abs(d))}`, { bg: true, size: "s", dy: big ? 0 : 24 });
    return d;
  }
  fig("c6-scale", {
    alt: "The unit square is stretched into a 3 by 2 rectangle: its area goes from 1 to 6.",
    view: [-1.5, 4.5, -2, 4], w: 420,
    params: PLAY,
    draw(g, s) { areaScene(g, mix(I2, [3, 0, 0, 2], s.t)); },
  });
  fig("c6-shear", {
    alt: "The unit square is sheared into a slanted parallelogram with the same base and height: its area stays 1.",
    view: [-1.5, 4.5, -2, 4], w: 420,
    params: PLAY,
    draw(g, s) { areaScene(g, mix(I2, SHEAR, s.t)); },
  });
  fig("c6-lab", {
    alt: "A parallelogram spanned by two movable arrows, with its signed area shown as the determinant.",
    view: WIDE,
    handles: {
      i: { at: [3, 1], color: INK.i, name: "Where i-hat lands. Use the arrow keys." },
      j: { at: [1, 2], color: INK.j, name: "Where j-hat lands. Use the arrow keys." },
    },
    draw(g, s) {
      const M = [s.i[0], s.j[0], s.i[1], s.j[1]];
      const d = areaScene(g, M, { far: 32 });
      const neg = (x) => (x < 0 ? `(${n(x)})` : n(x));
      const what = Math.abs(d) < 1e-9 ? "squished onto a line: area 0" : d < 0 ? "negative: space has been flipped over" : "positive: same orientation as before";
      g.readout(`\\det${mat(M)} = ${tint(neg(M[0]), INK.i)}\\cdot${tint(neg(M[3]), INK.j)} - ${tint(neg(M[1]), INK.j)}\\cdot${tint(neg(M[2]), INK.i)} = ${n(d)} \\qquad \\text{${what}}`);
    },
  });
  fig("c6-flip", {
    alt: "i-hat swings round toward j-hat. The shaded area shrinks to nothing when they line up, then grows again on the other side with the opposite sign.",
    view: [-3, 3, -1.2, 3],
    params: { th: { min: 0, max: 180, step: 1, value: 35, label: "Swing î", fmt: (v) => `${Math.round(v)}°` } },
    draw(g, s) {
      const a = s.th * Math.PI / 180, M = [Math.cos(a), 0, Math.sin(a), 1];
      const d = areaScene(g, M);
      g.arc([0, 0], 0.45, 0, a, { color: INK.i, o: 0.7 });
      const what = Math.abs(d) < 0.02 ? "\\ihat \\text{ lines up with } \\jhat \\text{: everything is squished onto a line}"
        : d > 0 ? "\\jhat \\text{ is on the left of } \\ihat \\text{: orientation kept}"
        : "\\jhat \\text{ is now on the right of } \\ihat \\text{: space is flipped}";
      g.readout(`\\det = ${n(d)} \\qquad ${what}`);
    },
  });
  fig("c6-adbc", {
    alt: "A parallelogram inside a rectangle of width a plus b and height c plus d. The rectangle minus two small rectangles and four triangles leaves the parallelogram.",
    view: [-1.1, 5.1, -0.75, 3.75],
    draw(g) {
      const tri = { fill: INK.ash, fo: 0.3, color: INK.ash, w: 1, o: 0.6 };
      const rect = { fill: INK.k, fo: 0.3, color: INK.k, w: 1, o: 0.6 };
      g.poly([[0, 0], [3, 0], [3, 1]], tri);
      g.poly([[4, 3], [1, 3], [1, 2]], tri);
      g.poly([[3, 1], [4, 1], [4, 3]], tri);
      g.poly([[0, 0], [0, 2], [1, 2]], tri);
      g.poly([[3, 0], [4, 0], [4, 1], [3, 1]], rect);
      g.poly([[0, 2], [1, 2], [1, 3], [0, 3]], rect);
      g.poly([[0, 0], [3, 1], [4, 3], [1, 2]], { fill: INK.p, fo: 0.45, color: INK.p, w: 1.6 });
      g.vec([3, 1], { color: INK.i, label: "\\begin{bmatrix}a\\\\c\\end{bmatrix}", lp: "mid", side: 1, dx: 4, dy: -14 });
      g.vec([1, 2], { color: INK.j, label: "\\begin{bmatrix}b\\\\d\\end{bmatrix}", lp: "mid", side: -1, dx: 22, dy: 6 });
      g.label([1.5, 0], "a", { dy: 18, color: INK.i });
      g.label([3.5, 0], "b", { dy: 18, color: INK.j });
      g.label([4, 0.5], "c", { dx: 16, color: INK.i });
      g.label([4, 2], "d", { dx: 16, color: INK.j });
      g.label([0.5, 3], "b", { dy: -16, color: INK.j });
      g.label([2.5, 3], "a", { dy: -16, color: INK.i });
      g.label([0, 1], "d", { dx: -16, color: INK.j });
      g.label([0, 2.5], "c", { dx: -16, color: INK.i });
      g.label([3.5, 0.5], "bc", { size: "s" });
      g.label([0.5, 2.5], "bc", { size: "s" });
      g.label([2.2, 0.3], "\\tfrac12 ac", { size: "s" });
      g.label([1.8, 2.7], "\\tfrac12 ac", { size: "s" });
      g.label([3.7, 1.7], "\\tfrac12 bd", { size: "s" });
      g.label([0.3, 1.3], "\\tfrac12 bd", { size: "s" });
      g.label([2, 1.5], "ad - bc", { bg: true });
      g.readout("(a+b)(c+d) \\;-\\; 2\\cdot bc \\;-\\; 2\\cdot\\tfrac12 ac \\;-\\; 2\\cdot\\tfrac12 bd \\;=\\; ad - bc");
    },
  });
  fig("c6-3d", {
    alt: "A unit cube, dashed, and the slanted box that a 3D transformation turns it into. The volume of the slanted box is the determinant.",
    view: WIDE,
    params: { az: TURN },
    draw(g, s) {
      const P = g.cam(s.az, 20, { s: 1.45, at: [0, -0.7] });
      const i = [1.5, 0.2, 0.2], j = [0.3, 1.3, 0], k = [0.4, 0.4, 1.4];
      axes3(g, P, 2.2);
      box(g, P, [1, 0, 0], [0, 1, 0], [0, 0, 1], { o: 0.45, dash: "3 5" });
      box(g, P, i, j, k, { fill: INK.p, fo: 0.11, color: INK.p, o: 0.85, w: 1.5 });
      arrows3(g, P, [[i, INK.i, "\\hat{\\imath}"], [j, INK.j, "\\hat{\\jmath}"], [k, INK.k, "\\hat{k}"]]);
      g.readout(`\\det${mat3(i, j, k)} = ${n(det3(i, j, k))} \\qquad \\text{volume 1 becomes volume } ${n(det3(i, j, k))}`);
    },
  });

  // ═════════════ 7. Inverse matrices, column space, null space ═════════════
  fig("c7-system", {
    alt: "A transformation carries the unknown vector x at (−2.5, 0.5) onto the known vector v at (−4, −1). Played backwards, it carries v back to x.",
    view: [-6.5, 3.5, -3.5, 3.5],
    params: PLAY,
    draw(g, s) {
      const A = [2, 2, 1, 3], M = mix(I2, A, s.t), x = [-2.5, 0.5], v = ap(A, x);
      moved(g, M, { nums: 2 });
      g.ring(x, 0.2, { color: INK.w, fill: INK.w });
      g.ring(v, 0.2, { color: INK.v, fill: INK.v });
      g.label(x, "\\xx = \\,?", { color: INK.w, dy: -26, dx: -8, bg: true });
      g.label(v, "\\vv", { color: INK.v, dy: 26, bg: true });
      g.vec(ap(M, x), { color: INK.bone, w: 3 });
      g.readout(`\\underbrace{${mat(A)}}_{A}\\underbrace{\\cw{\\begin{bmatrix}x\\\\y\\end{bmatrix}}}_{\\xx} = \\underbrace{${col(v, INK.v)}}_{\\vv} \\qquad\\Longrightarrow\\qquad \\cw{\\xx} = A^{-1}\\cv{\\vv} = ${col(x, INK.w)}`);
    },
  });
  fig("c7-undo", {
    alt: "A shear to the right followed by the opposite shear to the left. Space ends up exactly where it started.",
    view: WIDE,
    params: { t: { min: 0, max: 2, step: 0.01, play: true, stages: 2 } },
    draw(g, s) {
      const A = SHEAR, M = chain([A, inv(A)], s.t);
      moved(g, M);
      const step = s.t <= 0 ? "\\text{start}" : s.t <= 1 ? "\\text{step 1: apply } A" : s.t < 2 ? "\\text{step 2: apply } A^{-1}" : "\\text{back where it started}";
      g.readout(`${step} \\qquad ${mat(M)}` + (s.t >= 2 ? ` \\qquad \\underbrace{${mat(inv(A), true)}}_{A^{-1}}\\underbrace{${mat(A, true)}}_{A} = \\underbrace{${mat(I2, true)}}_{I}` : ""));
    },
  });
  fig("c7-rank", {
    alt: "A transformation with determinant zero squishes the plane onto one line, the column space. A second line of inputs, the null space, is squished onto the origin.",
    view: WIDE,
    params: PLAY,
    draw(g, s) {
      const A = [2, -2, 1, -1], M = mix(I2, A, s.t), done = s.t > 0.98;
      g.bg();
      g.line([0, 0], [2, 1], { color: INK.k, w: 9, o: done ? 0.4 : 0.14 });
      g.grid(M);
      // The null space: every input on the line through (1, 1) ends on the origin.
      g.seg(ap(M, [-4, -4]), ap(M, [4, 4]), { color: INK.v, w: 3.4 });
      for (let k = -3; k <= 3; k++) if (k) g.dot(ap(M, [k, k]), { color: INK.v, r: 5.5 });
      g.dot([0, 0], { color: INK.bone, r: 5 });
      g.label([3.6, 1.8], "\\text{column space}", { color: INK.k, dy: 24, dx: 10, size: "s", bg: true });
      if (!done) g.label(ap(M, [2.6, 2.6]), "\\text{null space}", { color: INK.v, dx: -56, dy: -6, size: "s", bg: true });
      else g.label([0, 0], "\\text{null space lands here}", { color: INK.v, dx: -78, dy: -26, size: "s", bg: true });
      g.ring([-1, 2], 0.16, { color: INK.bone, fill: INK.bone });
      g.label([-1, 2], "\\text{off the line: no solution}", { dy: -24, size: "s", bg: true, o: done ? 1 : 0.45 });
      g.readout(`${mat(M)} \\qquad \\det = ${n(det(M))} \\qquad \\text{${done ? "rank 1: the outputs fill only a line" : "rank 2 so far: the outputs still fill the plane"}}`);
    },
  });

  // ═════════════ 8. Nonsquare matrices ═════════════
  fig("c8-2to3", {
    alt: "A flat 2D grid placed in 3D space as a tilted sheet through the origin. i-hat lands on (2, −1, −2) and j-hat on (0, 1, 1).",
    view: WIDE,
    params: { az: { ...TURN, value: 50 } },
    draw(g, s) {
      const P = g.cam(s.az, 22, { s: 0.78, at: [0, 0] });
      const a = [2, -1, -2], b = [0, 1, 1];
      const at = (x, y) => P(sum3(scale3(a, x), scale3(b, y)));
      axes3(g, P, 3.6);
      g.poly([at(-1.6, -3), at(1.6, -3), at(1.6, 3), at(-1.6, 3)], { fill: INK.k, fo: 0.13 });
      for (let k = -3; k <= 3; k++) g.seg(at(-1.6, k), at(1.6, k), { color: INK.k, w: k ? 1.2 : 2, o: k ? 0.4 : 0.85 });
      for (let k = -1.5; k <= 1.5; k += 0.5) g.seg(at(k, -3), at(k, 3), { color: INK.k, w: k ? 1.2 : 2, o: k ? 0.4 : 0.85 });
      arrows3(g, P, [[a, INK.i, "\\hat{\\imath}"], [b, INK.j, "\\hat{\\jmath}"]]);
      g.readout(`\\begin{bmatrix}\\ci{2} & \\cj{0}\\\\ \\ci{-1} & \\cj{1}\\\\ \\ci{-2} & \\cj{1}\\end{bmatrix} \\qquad \\text{2 columns: the input is 2D} \\qquad \\text{3 rows: the output is 3D}`);
    },
  });
  fig("c8-2to1", {
    alt: "Points of the plane are sent to a number line drawn underneath. A row of evenly spaced dots in the plane lands as evenly spaced dots on the number line.",
    view: [-5, 5, -4.5, 3.1],
    handles: { v: { at: [3, 2], color: INK.v, fit: (p) => [p[0], Math.max(p[1], -2)] } },
    draw(g, s) {
      const L = (p) => p[0] - 2 * p[1], k = 0.75, y0 = -3.6;
      const onLine = (t) => [clamp(t, -6.4, 6.4) * k, y0];
      g.bg();
      g.poly([[-5, -4.5], [5, -4.5], [5, -2.6], [-5, -2.6]], { fill: "#0b0b0a", fo: 1 });
      g.seg([-5, -2.6], [5, -2.6], { color: INK.seam, w: 1.5 });
      g.vec([1, 0], { color: INK.i, label: "\\hat{\\imath}", lp: "mid", side: -1 });
      g.vec([0, 1], { color: INK.j, label: "\\hat{\\jmath}", lp: "mid" });
      g.seg([-4.9, y0], [4.9, y0], { color: INK.ash, w: 1.6 });
      for (let t = -6; t <= 6; t++) {
        g.seg([t * k, y0 - 0.1], [t * k, y0 + 0.1], { color: INK.ash, w: 1.4 });
        if (t % 2 === 0) g.num([t * k, y0], String(t).replace("-", "−"), { dy: 17 });
      }
      for (let i = 0; i <= 4; i++) {
        const p = [-2 + i, 1.5 - 0.25 * i];
        g.seg(p, onLine(L(p)), { color: INK.ash, w: 1, o: 0.4, dash: "2 6" });
        g.dot(p, { color: INK.bone, r: 5 });
        g.dot(onLine(L(p)), { color: INK.bone, r: 5 });
      }
      g.dot(onLine(1), { color: INK.i, r: 6 });
      g.dot(onLine(-2), { color: INK.j, r: 6 });
      g.label(onLine(1), "\\hat{\\imath}", { color: INK.i, dy: -17, size: "s" });
      g.label(onLine(-2), "\\hat{\\jmath}", { color: INK.j, dy: -17, size: "s" });
      g.seg(s.v, onLine(L(s.v)), { color: INK.v, w: 1.4, o: 0.6, dash: "2 6" });
      g.vec(s.v, { color: INK.v, label: "\\vv", far: 32 });
      g.dot(onLine(L(s.v)), { color: INK.v, r: 7 });
      g.readout(`\\begin{bmatrix}\\ci{1} & \\cj{-2}\\end{bmatrix}${col(s.v, INK.v)} = \\ci{1}\\cdot ${n(s.v[0])} + \\cj{(-2)}\\cdot ${s.v[1] < 0 ? `(${n(s.v[1])})` : n(s.v[1])} = ${tint(n(L(s.v)), INK.v)}`);
    },
  });

  // ═════════════ 9. Dot products and duality ═════════════
  /** v, w and the shadow of w on the line through v. Returns the dot product. */
  function projScene(g, v, w, o = {}) {
    const vv = dot(v, v) || 1, k = dot(v, w) / vv, p = scale(v, k);
    g.bg();
    g.line([0, 0], v, { color: INK.v, w: 1.4, o: 0.45, dash: "3 7" });
    g.seg(w, p, { color: INK.ash, w: 1.5, dash: "4 5" });
    if (len(sub(w, p)) > 0.25 && len(p) > 0.25) g.square(p, sub(w, p), scale(p, -1));
    g.vec(v, { color: INK.v, label: "\\vv", far: o.far });
    g.vec(p, { color: INK.bone, w: 5.2 });
    g.vec(w, { color: INK.w, label: "\\ww", far: o.far });
    return dot(v, w);
  }
  fig("c9-proj", {
    alt: "Two arrows v and w. The shadow of w on the line through v is drawn in white. The dot product is the length of the shadow times the length of v.",
    view: WIDE,
    handles: { v: { at: [3, 1], color: INK.v }, w: { at: [1, 2.5], color: INK.w } },
    draw(g, s) {
      const v = s.v, w = s.w, d = projScene(g, v, w, { far: 32 });
      const L = len(v), shadow = L ? d / L : 0;
      const neg = (x) => (x < 0 ? `(${n(x)})` : n(x));
      const what = Math.abs(d) < 1e-9 ? "perpendicular" : d > 0 ? "pointing the same general way" : "pointing opposite ways";
      g.readout(`\\cv{\\vv}\\cdot\\cw{\\ww} = ${tint(neg(v[0]), INK.v)}\\cdot${tint(neg(w[0]), INK.w)} + ${tint(neg(v[1]), INK.v)}\\cdot${tint(neg(w[1]), INK.w)} = ${n(d)} = \\underbrace{${n(shadow)}}_{\\text{shadow of } \\ww} \\times \\underbrace{${n(L)}}_{\\text{length of } \\vv} \\qquad \\text{${what}}`);
    },
  });
  [["c9-pos", [1.2, 1.9]], ["c9-zero", [-0.6, 1.8]], ["c9-neg", [-2, 1]]].forEach(([id, w]) => {
    fig(id, {
      alt: "An arrow w and its shadow on the line through v.",
      view: SMALL, w: 420,
      draw(g) { projScene(g, [2.4, 0.8], w); },
    });
  });

  /** A number line laid along the unit vector u, with a tick and a number at each whole step. */
  function slantedLine(g, u, o = {}) {
    const N = o.n ?? 5, nrm = [-u[1], u[0]];
    g.line([0, 0], u, { color: INK.p, w: 2.2, o: 0.9 });
    for (let k = -N; k <= N; k++) {
      const c = scale(u, k);
      g.seg(add(c, scale(nrm, 0.09)), sub(c, scale(nrm, 0.09)), { color: INK.p, w: 1.6 });
      if (o.nums !== false) g.num(c, String(k).replace("-", "−"), { dx: -nrm[0] * 15, dy: nrm[1] * 15, color: INK.p });
    }
  }
  fig("c9-uhat", {
    alt: "A slanted number line through the origin with the unit vector u-hat on it. The shadow of i-hat on the slanted line has the same length as the shadow of u-hat on the x-axis.",
    view: [-1.9, 2.5, -1.2, 1.88],
    params: { th: { min: 5, max: 85, step: 1, value: 32, label: "Turn the number line", fmt: (v) => `${Math.round(v)}°` } },
    draw(g, s) {
      const a = s.th * Math.PI / 180, u = [Math.cos(a), Math.sin(a)];
      g.bg({ step: 1 });
      g.ring([0, 0], 1, { color: INK.ash, o: 0.5, fo: 0 });
      slantedLine(g, u, { n: 3 });
      const pi = scale(u, u[0]), pj = scale(u, u[1]);
      // The two mirror-image shadows.
      g.seg([1, 0], pi, { color: INK.i, w: 1.5, dash: "4 5" });
      g.seg(u, [u[0], 0], { color: INK.p, w: 1.5, dash: "4 5" });
      g.seg([0, 1], pj, { color: INK.j, w: 1.5, dash: "4 5", o: 0.7 });
      g.seg([0, 0], [u[0], 0], { color: INK.i, w: 6, o: 0.5 });
      g.seg([0, 0], pi, { color: INK.i, w: 6, o: 0.5 });
      g.vec([1, 0], { color: INK.i, label: "\\hat{\\imath}", dy: 14 });
      g.vec([0, 1], { color: INK.j, label: "\\hat{\\jmath}" });
      g.vec(u, { color: INK.p, label: "\\hat{u}" });
      g.dot(pi, { color: INK.i, r: 6 });
      g.dot(pj, { color: INK.j, r: 6 });
      g.label([u[0] / 2, 0], "u_x", { color: INK.i, dy: 17, size: "s" });
      g.readout(`\\ihat \\text{ lands on } \\ci{u_x} = ${tint(n(u[0]), INK.i)} \\qquad \\jhat \\text{ lands on } \\cj{u_y} = ${tint(n(u[1]), INK.j)} \\qquad \\text{matrix: } \\begin{bmatrix}${tint(n(u[0]), INK.i)} & ${tint(n(u[1]), INK.j)}\\end{bmatrix}`);
    },
  });
  fig("c9-dual", {
    alt: "A vector v is dropped at a right angle onto a slanted number line. The number it lands on is the dot product of v with the unit vector along the line.",
    view: WIDE,
    handles: { v: { at: [1, 3], color: INK.v } },
    params: { k: { min: 1, max: 3, step: 0.5, value: 1, label: "Stretch û", fmt: (v) => `× ${v}` } },
    draw(g, s) {
      const u = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], v = s.v, t = dot(u, v), p = scale(u, t), uk = scale(u, s.k);
      g.bg();
      slantedLine(g, u);
      g.seg(v, p, { color: INK.ash, w: 1.5, dash: "4 5" });
      if (len(sub(v, p)) > 0.3) g.square(p, sub(v, p), scale(u, t >= 0 ? -1 : 1));
      g.vec(uk, { color: INK.p, w: 4.6, label: s.k === 1 ? "\\hat{u}" : `${n(s.k)}\\hat{u}`, dy: 20, dx: -6 });
      g.vec(v, { color: INK.v, label: "\\vv", far: 32 });
      g.dot(p, { color: INK.bone, r: 7 });
      g.label(p, n(t), { dy: -22, dx: -10, bg: true, size: "s" });
      g.readout(`\\begin{bmatrix}${tint(n(uk[0]), INK.p)} & ${tint(n(uk[1]), INK.p)}\\end{bmatrix}${col(v, INK.v)} = ${col(uk, INK.p)}\\cdot${col(v, INK.v)} = ` +
        (s.k === 1 ? `${n(t)} \\qquad \\text{the number } \\vv \\text{ lands on}` : `${n(s.k)} \\times ${n(t)} = ${n(s.k * t)} \\qquad \\text{project, then multiply by the length } ${n(s.k)}`));
    },
  });

  // ═════════════ 10. Cross products ═════════════
  fig("c10-2d", {
    alt: "Two arrows v and w and the parallelogram they span. Its signed area is the 2D cross product.",
    view: WIDE,
    handles: { v: { at: [-3, 1], color: INK.v }, w: { at: [2, 1], color: INK.w } },
    draw(g, s) {
      const v = s.v, w = s.w, d = v[0] * w[1] - w[0] * v[1];
      g.bg({ nums: true });
      signedArea(g, [[0, 0], v, add(v, w), w], d);
      g.seg(v, add(v, w), { color: INK.w, w: 2, o: 0.5 });
      g.seg(w, add(v, w), { color: INK.v, w: 2, o: 0.5 });
      g.vec(v, { color: INK.v, label: "\\vv", far: 32 });
      g.vec(w, { color: INK.w, label: "\\ww", far: 32 });
      const neg = (x) => (x < 0 ? `(${n(x)})` : n(x));
      const what = Math.abs(d) < 1e-9 ? "\\text{they line up: no area}" : d > 0 ? "\\vv \\text{ is on the right of } \\ww \\text{: positive}" : "\\vv \\text{ is on the left of } \\ww \\text{: negative}";
      g.readout(`\\cv{\\vv}\\times\\cw{\\ww} = \\det\\begin{bmatrix}${tint(n(v[0]), INK.v)} & ${tint(n(w[0]), INK.w)}\\\\${tint(n(v[1]), INK.v)} & ${tint(n(w[1]), INK.w)}\\end{bmatrix} = ${neg(v[0])}\\cdot${neg(w[1])} - ${neg(w[0])}\\cdot${neg(v[1])} = ${n(d)} \\qquad ${what}`);
    },
  });
  fig("c10-3d", {
    alt: "Two arrows v and w in 3D and the parallelogram between them. A third arrow, their cross product, stands at right angles to the parallelogram.",
    view: WIDE,
    params: {
      tilt: { min: 0, max: 80, step: 1, value: 0, label: "Tilt w toward v", fmt: (v) => `${Math.round(v)}°` },
      az: TURN,
    },
    draw(g, s) {
      const P = g.cam(s.az, 20, { s: 1.02, at: [-1.3, -1] });
      const f = s.tilt * Math.PI / 180;
      const v = [0, 0, 2], w = [0, 2 * Math.cos(f), 2 * Math.sin(f)], p = cross(v, w);
      axes3(g, P, 2.9);
      g.poly([[0, 0, 0], v, sum3(v, w), w].map(P), { fill: INK.p, fo: 0.34, color: INK.p, w: 1.4 });
      arrows3(g, P, [[v, INK.v, "\\vv"], [w, INK.w, "\\ww"], [p, INK.bone, "\\vv\\times\\ww"]]);
      const area = Math.hypot(...p);
      g.readout(`\\cv{\\vv}\\times\\cw{\\ww} = ${col(p)} \\qquad \\text{length} = \\text{area of the parallelogram} = ${n(area)}`);
    },
  });

  // ═════════════ 11. Cross products as a transformation ═════════════
  fig("c11-volume", {
    alt: "A slanted box built on the parallelogram of v and w, with a third edge that can lean and change height. Only its height above the parallelogram changes the volume.",
    view: WIDE,
    params: {
      h: { min: -1, max: 2, step: 0.05, value: 1.3, label: "Height above the base" },
      lean: { min: -1, max: 1.5, step: 0.05, value: 0.9, label: "Slide sideways" },
      az: TURN,
    },
    draw(g, s) {
      const P = g.cam(s.az, 22, { s: 1.12, at: [-0.4, -0.75] });
      const v = [1.6, 0.3, 0], w = [0.2, 1.8, 0], p = cross(v, w);
      const u = [0.15 * s.lean, 0.9 * s.lean, s.h];
      const vol = det3(u, v, w), area = Math.hypot(...p);
      axes3(g, P, 2.6);
      g.poly([[0, 0, 0], v, sum3(v, w), w].map(P), { fill: INK.p, fo: 0.36, color: INK.p, w: 1.4 });
      box(g, P, u, v, w, { fill: INK.bone, fo: 0.045, color: INK.bone, o: 0.6 });
      // The height: the part of the third edge that is perpendicular to the base.
      g.seg(P(u), P([0, 0, s.h]), { color: INK.ash, w: 1.5, dash: "4 5" });
      g.seg(P([0, 0, 0]), P([0, 0, s.h]), { color: INK.bone, w: 5.5, o: 0.9 });
      arrows3(g, P, [[v, INK.v, "\\vv"], [w, INK.w, "\\ww"], [p, INK.p, "\\pp"], [u, INK.bone, null]]);
      g.label(P(u), "\\begin{bmatrix}x\\\\y\\\\z\\end{bmatrix}", { dx: 22, dy: -16, size: "s" });
      g.readout(`\\det\\begin{bmatrix}x & \\cv{v_1} & \\cw{w_1}\\\\ y & \\cv{v_2} & \\cw{w_2}\\\\ z & \\cv{v_3} & \\cw{w_3}\\end{bmatrix} = \\underbrace{${n(area)}}_{\\text{area of base}} \\times \\underbrace{${n(s.h)}}_{\\text{height}} = ${n(vol)} = \\cp{\\pp}\\cdot\\begin{bmatrix}x\\\\y\\\\z\\end{bmatrix}`);
    },
  });

  // ═════════════ 12. Cramer's rule ═════════════
  fig("c12-coords", {
    alt: "A vector with two parallelograms: one spanned with i-hat, whose area is the vector's y coordinate, and one spanned with j-hat, whose area is its x coordinate.",
    view: [-3, 5, -2.3, 3.3],
    handles: { x: { at: [3, 2], color: INK.v } },
    draw(g, s) {
      const x = s.x;
      g.bg({ nums: true });
      g.poly([[0, 0], [1, 0], add(x, [1, 0]), x], { fill: INK.i, fo: 0.2, color: INK.i, w: 1.3, o: 0.7 });
      g.poly([[0, 0], x, add(x, [0, 1]), [0, 1]], { fill: INK.j, fo: 0.2, color: INK.j, w: 1.3, o: 0.7 });
      g.seg(x, [x[0], 0], { color: INK.ash, w: 1.4, dash: "3 6" });
      g.vec([1, 0], { color: INK.i, label: "\\hat{\\imath}", dy: 16, dx: -18 });
      g.vec([0, 1], { color: INK.j, label: "\\hat{\\jmath}", dx: -16, dy: 14 });
      g.vec(x, { color: INK.v, label: "\\begin{bmatrix}x\\\\y\\end{bmatrix}", far: 40 });
      g.label(add(scale(x, 0.5), [0.5, 0]), `\\text{area} = y`, { color: INK.i, size: "s", bg: true, dy: 12 });
      g.label(add(scale(x, 0.5), [0, 0.5]), `\\text{area} = x`, { color: INK.j, size: "s", bg: true, dy: -12 });
      g.readout(`\\ci{\\text{base } 1 \\times \\text{height } y} = ${tint(n(x[1]), INK.i)} \\qquad\\qquad \\cj{\\text{base } 1 \\times \\text{height } x} = ${tint(n(x[0]), INK.j)}`);
    },
  });
  fig("c12-after", {
    alt: "The same two parallelograms after the transformation. Both areas have been multiplied by the determinant.",
    view: [-2.5, 7.5, -2.5, 4.5],
    params: PLAY,
    draw(g, s) {
      const A = [2, -1, 0, 1], M = mix(I2, A, s.t), x = [3, 2];
      const i = ap(M, [1, 0]), j = ap(M, [0, 1]), v = ap(M, x), d = det(M);
      g.bg({ nums: 2 });
      g.grid(M);
      g.poly([[0, 0], i, add(v, i), v], { fill: INK.i, fo: 0.22, color: INK.i, w: 1.3, o: 0.7 });
      g.poly([[0, 0], v, add(v, j), j], { fill: INK.j, fo: 0.22, color: INK.j, w: 1.3, o: 0.7 });
      g.vec(i, { color: INK.i, label: "\\hat{\\imath}", dy: 16 });
      g.vec(j, { color: INK.j, label: "\\hat{\\jmath}" });
      g.vec(v, { color: INK.v, label: s.t > 0.98 ? "\\vv" : null });
      g.readout(`\\ci{\\text{area}} = \\det(A)\\cdot y = ${n(d)} \\times 2 = ${tint(n(d * 2), INK.i)} \\qquad\\qquad \\cj{\\text{area}} = \\det(A)\\cdot x = ${n(d)} \\times 3 = ${tint(n(d * 3), INK.j)}`);
    },
  });

  // ═════════════ 13. Change of basis ═════════════
  const JEN = [2, -1, 1, 1]; // Jennifer's basis vectors (2, 1) and (−1, 1), as columns
  fig("c13-grids", {
    alt: "One vector on two grids: our square grid, and Jennifer's slanted grid built from her basis vectors b1 and b2. The vector is 3, 2 for us and five thirds, one third for her.",
    view: [-5, 5, -3.5, 3.5],
    handles: { x: { at: [3, 2], color: INK.v } },
    draw(g, s) {
      const x = s.x, c = ap(inv(JEN), x), b1 = [2, 1], b2 = [-1, 1];
      g.bg({ nums: true });
      g.grid(JEN, { o: 0.3 });
      g.vec(scale(b1, c[0]), { color: INK.w, w: 2.4, o: 0.55 });
      g.vec(x, { from: scale(b1, c[0]), color: INK.p, w: 2.4, o: 0.7 });
      g.vec(b1, { color: INK.w, label: "\\bb_1", dy: 16 });
      g.vec(b2, { color: INK.p, label: "\\bb_2" });
      g.vec(x, { color: INK.v, w: 3, far: 32 });
      g.readout(`\\text{in our language: } ${col(x, INK.v)} \\qquad \\text{in Jennifer's: } ${col(c, INK.v)} \\qquad \\text{because } ${tint(n(c[0]), INK.w)}\\,\\cw{\\bb_1} + ${tint(c[1] < 0 ? `(${n(c[1])})` : n(c[1]), INK.p)}\\,\\cp{\\bb_2} \\text{ gets there}`);
    },
  });
  fig("c13-translate", {
    alt: "Our grid is moved onto Jennifer's grid. The vector we would wrongly read as (−1, 2) is carried to (−4, 1), the vector she really means.",
    view: [-6.5, 3.5, -3.5, 3.5],
    params: PLAY,
    draw(g, s) {
      const M = mix(I2, JEN, s.t), mis = [-1, 2], v = ap(M, mis);
      g.bg({ nums: true });
      g.grid(M);
      g.vec(mis, { color: INK.ash, w: 2.4, dash: "5 6", o: 0.9 });
      g.label(mis, "\\text{what we would think } (-1, 2) \\text{ means}", { color: INK.ash, size: "s", dy: -20, dx: 20, bg: true });
      g.vec(ap(M, [1, 0]), { color: INK.i, label: s.t > 0.98 ? "\\bb_1" : "\\hat{\\imath}", dy: 14 });
      g.vec(ap(M, [0, 1]), { color: INK.j, label: s.t > 0.98 ? "\\bb_2" : "\\hat{\\jmath}" });
      g.vec(v, { color: INK.v });
      if (s.t > 0.98) g.label(v, "\\text{what she means}", { color: INK.v, size: "s", dy: -22, bg: true });
      g.readout(`\\underbrace{${mat(JEN)}}_{\\text{her basis}}\\;\\underbrace{\\begin{bmatrix}-1\\\\2\\end{bmatrix}}_{\\text{her numbers}} = -1${col([2, 1], INK.i)} + 2${col([-1, 1], INK.j)} = \\underbrace{${col([-4, 1], INK.v)}}_{\\text{our numbers}}`);
    },
  });

  // ═════════════ 14. Eigenvectors and eigenvalues ═════════════
  const EIG = [3, 1, 0, 2]; // eigenvectors (1, 0) with value 3 and (−1, 1) with value 2
  fig("c14-span", {
    alt: "A vector and the line through it. After the transformation most vectors land off their own line; vectors on the x-axis and on one diagonal line stay on theirs.",
    view: [-6, 6, -4.2, 4.2],
    handles: { v: { at: [1, 1.5], color: INK.v, snap: 0.5 } },
    params: PLAY,
    draw(g, s) {
      const M = mix(I2, EIG, s.t), v = s.v, Av = ap(M, v), end = ap(EIG, v);
      const stays = Math.abs(v[0] * end[1] - v[1] * end[0]) < 1e-9 && len(v) > 0;
      g.bg();
      g.grid(M, { o: 0.2 });
      g.line([0, 0], [1, 0], { color: INK.k, w: 7, o: 0.22 });
      g.line([0, 0], [-1, 1], { color: INK.p, w: 7, o: 0.26 });
      g.line([0, 0], v, { color: INK.v, w: 1.6, dash: "3 7", o: 0.8 });
      g.vec(v, { color: INK.v, w: 2.6, o: 0.5, label: "\\vv", far: 32 });
      g.vec(Av, { color: INK.bone, label: "A\\vv", lp: "mid" });
      const lam = stays ? (Math.abs(v[0]) > 1e-9 ? end[0] / v[0] : end[1] / v[1]) : 0;
      g.readout(`${mat(EIG)}${col(v, INK.v)} = ${col(end)} \\qquad ` + (stays
        ? `\\text{stays on its own line: an eigenvector, stretched by } \\lambda = ${n(lam)}`
        : "\\text{knocked off its own line: not an eigenvector}"));
    },
  });
  fig("c14-lambda", {
    alt: "The grid of the matrix A minus lambda times the identity. As lambda changes the shaded area changes, and at two special values it collapses to a line.",
    view: WIDE,
    params: { lam: { min: -1, max: 5, step: 0.05, value: 0, tex: "\\lambda" } },
    draw(g, s) {
      const A = [2, 2, 1, 3], M = [A[0] - s.lam, A[1], A[2], A[3] - s.lam];
      const d = areaScene(g, M);
      const hit = Math.abs(d) < 1e-6;
      if (hit) g.line([0, 0], [M[0] || M[1], M[2] || M[3]], { color: INK.i, w: 7, o: 0.3 });
      const L = s.lam < 0 ? `(${n(s.lam)})` : n(s.lam);
      g.readout(`\\det\\begin{bmatrix}\\ci{2 - ${L}} & \\cj{2}\\\\ \\ci{1} & \\cj{3 - ${L}}\\end{bmatrix} = ${n(d)} \\qquad ` + (hit
        ? `\\text{space is squished: } \\lambda = ${n(s.lam)} \\text{ is an eigenvalue}`
        : "\\text{not zero: no vector is sent to } \\zero"));
    },
  });
  [["c14-rot", ROT], ["c14-shear", SHEAR], ["c14-double", [2, 0, 0, 2]]].forEach(([id, A]) => {
    fig(id, {
      alt: "A fan of vectors before and after a transformation, each with the line it started on.",
      view: SMALL, w: 420,
      params: PLAY,
      draw(g, s) {
        const M = mix(I2, A, s.t);
        g.bg();
        g.grid(M, { o: 0.2 });
        for (let k = 0; k < 6; k++) {
          const a = k * Math.PI / 6, d = [1.15 * Math.cos(a), 1.15 * Math.sin(a)], end = ap(A, d);
          const stays = Math.abs(d[0] * end[1] - d[1] * end[0]) < 1e-9;
          g.line([0, 0], d, { color: stays ? INK.i : INK.ash, w: stays ? 3 : 1.2, o: stays ? 0.5 : 0.5, dash: stays ? null : "3 6" });
          g.vec(ap(M, d), { color: stays ? INK.i : INK.bone, w: 2.8 });
        }
      },
    });
  });
  fig("c14-eigenbasis", {
    alt: "A grid drawn along the two eigenvector directions. Under the transformation its lines stay on themselves; the grid is only stretched, by 3 one way and by 2 the other.",
    view: [-6, 6, -4.2, 4.2],
    params: PLAY,
    draw(g, s) {
      const M = mix(I2, EIG, s.t), E = [1, -1, 0, 1];
      g.bg();
      g.grid(mul(M, E), { color: INK.p, o: 0.4 });
      g.vec([1, 0], { color: INK.ash, w: 2.2, o: 0.8 });
      g.vec([-1, 1], { color: INK.ash, w: 2.2, o: 0.8 });
      g.vec(ap(M, [1, 0]), { color: INK.k, label: `\\times ${n(1 + 2 * s.t)}`, dy: 18 });
      g.vec(ap(M, [-1, 1]), { color: INK.p, label: `\\times ${n(1 + s.t)}`, dx: -16 });
      g.readout(s.t > 0.98
        ? `\\underbrace{\\begin{bmatrix}1 & 1\\\\0 & 1\\end{bmatrix}}_{E^{-1}}\\underbrace{${mat(EIG, true)}}_{A}\\underbrace{\\begin{bmatrix}\\ck{1} & \\cp{-1}\\\\ \\ck{0} & \\cp{1}\\end{bmatrix}}_{E:\\ \\text{eigenvectors as columns}} = \\begin{bmatrix}\\ck{3} & 0\\\\0 & \\cp{2}\\end{bmatrix}`
        : `\\text{in the eigenbasis the matrix is } \\begin{bmatrix}\\ck{${n(1 + 2 * s.t)}} & 0\\\\0 & \\cp{${n(1 + s.t)}}\\end{bmatrix}`);
    },
  });

  // ═════════════ 15. A quick trick for computing eigenvalues ═════════════
  const ENTRY = (value, tex) => ({ min: -9, max: 9, step: 1, value, tex });
  fig("c15-calc", {
    alt: "A number line showing the mean of the two eigenvalues in the middle and the two eigenvalues the same distance either side of it.",
    view: [-5, 5, -1.3, 1.5],
    params: { a: ENTRY(3, "\\ci{a}"), b: ENTRY(1, "\\cj{b}"), c: ENTRY(4, "\\ci{c}"), d: ENTRY(1, "\\cj{d}") },
    draw(g, s) {
      const m = (s.a + s.d) / 2, p = s.a * s.d - s.b * s.c, disc = m * m - p, real = disc >= 0;
      const dist = real ? Math.sqrt(disc) : 0;
      const reach = Math.max(3, Math.abs(m) + dist + 1), k = 4.5 / reach;
      const X = (t) => [t * k, 0];
      const every = reach > 24 ? 10 : reach > 12 ? 5 : reach > 6 ? 2 : 1;
      g.seg([-4.9, 0], [4.9, 0], { color: INK.ash, w: 1.6 });
      for (let t = -Math.floor(reach); t <= reach; t++) {
        if (t % every) continue;
        g.seg([t * k, -0.08], [t * k, 0.08], { color: INK.ash, w: 1.4 });
        g.num(X(t), String(t).replace("-", "−"), { dy: 20 });
      }
      if (real) {
        g.seg([(m - dist) * k, 0.55], [(m + dist) * k, 0.55], { color: INK.p, w: 1.6 });
        [m - dist, m + dist].forEach((t) => { g.seg([t * k, 0], [t * k, 0.55], { color: INK.p, w: 1.6, dash: "3 5" }); g.dot(X(t), { color: INK.p, r: 8 }); });
        if (dist > 0) {
          g.label([(m - dist / 2) * k, 0.55], "d", { color: INK.p, dy: -14, size: "s" });
          g.label([(m + dist / 2) * k, 0.55], "d", { color: INK.p, dy: -14, size: "s" });
        }
        g.label(X(m - dist), "\\lambda_1", { color: INK.p, dy: -24, dx: dist ? -14 : 0 });
        if (dist > 0) g.label(X(m + dist), "\\lambda_2", { color: INK.p, dy: -24, dx: 14 });
      }
      g.dot(X(m), { color: INK.bone, r: 6 });
      g.label(X(m), "m", { dy: real && dist > 0 ? -50 : -22 });
      const root = Number.isInteger(dist) ? n(dist) : `\\sqrt{${n(disc)}}`;
      const tail = !real ? `\\text{no real eigenvalues: } m^2 - p = ${n(disc)} \\text{ is negative}`
        : `\\lambda = ${n(m)} \\pm ${root}` + (Number.isInteger(dist) ? ` = ${n(m - dist)},\\ ${n(m + dist)}` : ` \\approx ${n(m - dist)},\\ ${n(m + dist)}`);
      g.readout(`${mat([s.a, s.b, s.c, s.d])} \\qquad m = \\tfrac{${n(s.a)} + ${s.d < 0 ? `(${n(s.d)})` : n(s.d)}}{2} = ${n(m)} \\qquad p = ${n(p)} \\qquad ${tail}`);
    },
  });

  // ═════════════ 16. Abstract vector spaces ═════════════
  fig("c16-add", {
    alt: "The graphs of two functions f and g, and of a third function that is c times f plus g. At any input, its height is c times the height of f plus the height of g.",
    view: [-5, 5, -2.4, 4.6],
    params: {
      x: { min: -4.5, max: 4.5, step: 0.1, value: -3.2, tex: "x" },
      c: { min: -1, max: 2, step: 0.1, value: 1, tex: "c" },
    },
    draw(g, s) {
      const f = (x) => 0.8 * Math.sin(1.3 * x) + 1, h = (x) => 0.12 * x * x - 0.6, sum = (x) => s.c * f(x) + h(x);
      const plot = (fn) => { const pts = []; for (let x = -5; x <= 5.001; x += 0.1) pts.push([x, fn(x)]); return pts; };
      g.bg({ nums: 2 });
      g.path(plot(f), { color: INK.v, w: 2.6, o: 0.9 });
      g.path(plot(h), { color: INK.w, w: 2.6, o: 0.9 });
      g.path(plot(sum), { color: INK.bone, w: 3.4 });
      const x = s.x, a = s.c * f(x), b = h(x);
      g.seg([x, -2.4], [x, 4.6], { color: INK.ash, w: 1.2, dash: "3 6" });
      g.vec([x, a], { from: [x, 0], color: INK.v, w: 3 });
      g.vec([x, a + b], { from: [x, a], color: INK.w, w: 3 });
      g.dot([x, a + b], { color: INK.bone, r: 6.5 });
      g.label([1.2, f(1.2)], "f", { color: INK.v, dy: -16 });
      g.label([4.4, h(4.4)], "g", { color: INK.w, dx: -16, dy: 6 });
      g.label([3.6, sum(3.6)], s.c === 1 ? "f + g" : `${n(s.c)}f + g`, { dx: -34, dy: -10, bg: true });
      g.readout(`(${s.c === 1 ? "" : n(s.c)}f + g)(${n(x)}) = ${s.c === 1 ? "" : `${n(s.c)}\\cdot`}\\cv{f(${n(x)})} + \\cw{g(${n(x)})} = ${tint(n(a), INK.v)} + ${tint(b < 0 ? `(${n(b)})` : n(b), INK.w)} = ${n(a + b)}`);
    },
  });

  // figures:end
})();
