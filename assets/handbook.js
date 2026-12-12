/* Escaper handbooks — the reading pages in handbooks/<slug>.html.
   A handbook's title and chapter list come from handbooks.js. Its text is
   written in the page, one <section class="hb-ch"> per chapter in the same
   order. Math is written as TeX inside `.m` elements and typeset by the
   vendored KaTeX. Figures are drawn as SVG by the small scene engine below;
   each handbook registers its figures with HB.fig() in assets/figures/<slug>.js.
   Reading progress stays in the reader's own browser (localStorage). */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch { return def; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } },
  };
  const doneKey = (slug) => `hb:${slug}:done`;
  const lastKey = (slug) => `hb:${slug}:last`;

  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5.5" y="4" width="4.5" height="16" rx="1.2"/><rect x="14" y="4" width="4.5" height="16" rx="1.2"/></svg>',
    replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3"/><path d="M3.5 4v4.6h4.6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    arrow: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
  };

  // ───────────── Figure inks and math macros ─────────────
  // The first basis vector is always lime and the second always flare, in
  // the drawings and in the formulas, so a column can be matched to its arrow.
  const INK = {
    i: "#d7ff3d", j: "#ff6a3d", k: "#5cc8ff",
    v: "#ff7ac6", w: "#5cc8ff", p: "#b79cff",
    bone: "#f3f3ee", ash: "#8f8f86", seam: "#2e2e29", carbon: "#0f0f0d",
  };
  // In a macro body "#" starts a parameter, so the colors are written without it.
  const hex = (c) => c.slice(1);
  const MACROS = {
    "\\ihat": `\\textcolor{${hex(INK.i)}}{\\hat{\\imath}}`,
    "\\jhat": `\\textcolor{${hex(INK.j)}}{\\hat{\\jmath}}`,
    "\\khat": `\\textcolor{${hex(INK.k)}}{\\hat{k}}`,
    "\\ci": `\\textcolor{${hex(INK.i)}}{#1}`,
    "\\cj": `\\textcolor{${hex(INK.j)}}{#1}`,
    "\\ck": `\\textcolor{${hex(INK.k)}}{#1}`,
    "\\cv": `\\textcolor{${hex(INK.v)}}{#1}`,
    "\\cw": `\\textcolor{${hex(INK.w)}}{#1}`,
    "\\cp": `\\textcolor{${hex(INK.p)}}{#1}`,
    "\\ca": `\\textcolor{${hex(INK.ash)}}{#1}`,
    "\\vv": "\\vec{\\mathbf{v}}",
    "\\ww": "\\vec{\\mathbf{w}}",
    "\\uu": "\\vec{\\mathbf{u}}",
    "\\xx": "\\vec{\\mathbf{x}}",
    "\\pp": "\\vec{\\mathbf{p}}",
    "\\bb": "\\vec{\\mathbf{b}}",
    "\\zero": "\\vec{\\mathbf{0}}",
    "\\uhat": "\\hat{u}",
    "\\mat": "\\begin{bmatrix}#1\\end{bmatrix}",
    "\\R": "\\mathbb{R}",
  };

  const texCache = new Map();
  function tex(src, display) {
    if (!window.katex) return esc(src);
    const key = (display ? "D" : "I") + src;
    let html = texCache.get(key);
    if (html === undefined) {
      try {
        html = window.katex.renderToString(src, { displayMode: !!display, macros: MACROS, throwOnError: false, strict: "ignore" });
      } catch (err) {
        console.warn("Math did not typeset:", src, err);
        html = esc(src);
      }
      // Dragged figures make a new readout every frame: keep the cache small.
      if (texCache.size > 800) texCache.clear();
      texCache.set(key, html);
    }
    return html;
  }

  /** TeX cut at each top-level `mark` (\qquad or \allowbreak). The pieces are
      typeset one by one, so a long line can wrap between them on a narrow screen. */
  function pieces(src, mark = "\\qquad") {
    const out = [];
    const re = /\\begin\b|\\end\b|\\qquad(?![a-zA-Z])|\\allowbreak(?![a-zA-Z])|\\[{}\\]|[{}]/g;
    let depth = 0, start = 0, m;
    while ((m = re.exec(src))) {
      const t = m[0];
      if (t === "{" || t === "\\begin") depth++;
      else if (t === "}" || t === "\\end") depth--;
      else if (t === mark && depth === 0) { out.push(src.slice(start, m.index)); start = re.lastIndex; }
    }
    out.push(src.slice(start));
    return out.map((x) => x.trim()).filter(Boolean);
  }

  /** Separate formulas (cut at \qquad) sit apart; the parts of one long
      formula (cut at \allowbreak, before an = sign) stay close together. */
  function piecesHTML(src, display) {
    return pieces(src).map((group) => {
      const parts = pieces(group, "\\allowbreak");
      if (parts.length === 1) return `<span class="m-part">${tex(parts[0], display)}</span>`;
      return `<span class="m-chain">${parts.map((p) => `<span class="m-part">${tex(p, display)}</span>`).join("")}</span>`;
    }).join("");
  }

  function typeset(root) {
    if (!window.katex) return;
    $$(".m", root).forEach((el) => {
      const display = el.tagName !== "SPAN";
      const src = el.textContent.trim();
      if (display) el.innerHTML = piecesHTML(src, true);
      else el.innerHTML = tex(src, false);
      el.classList.add(display ? "m-block" : "m-inline", "m-done");
    });
  }

  // ───────────── Small linear algebra ─────────────
  // A 2×2 matrix is [a, b, c, d], read row by row: its columns are (a, c) and (b, d).
  const I2 = [1, 0, 0, 1];
  const ap = (M, p) => [M[0] * p[0] + M[1] * p[1], M[2] * p[0] + M[3] * p[1]];
  const mul = (A, B) => [
    A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3],
    A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3],
  ];
  const mix = (A, B, t) => A.map((a, i) => a + (B[i] - a) * t);
  const det = (M) => M[0] * M[3] - M[1] * M[2];
  const inv = (M) => { const d = det(M); return [M[3] / d, -M[1] / d, -M[2] / d, M[0] / d]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const scale = (a, c) => [a[0] * c, a[1] * c];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const len = (a) => Math.hypot(a[0], a[1]);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const ease = (t) => t * t * (3 - 2 * t);
  /** Matrices applied one after another. t runs from 0 to list.length. */
  function chain(list, t) {
    let M = I2;
    list.forEach((S, i) => {
      const k = clamp(t - i, 0, 1);
      if (k > 0) M = mul(mix(I2, S, k), M);
    });
    return M;
  }

  /** A number for a readout: at most d decimals, no trailing zeros, no "-0". */
  function n(x, d = 2) {
    const r = Math.round(x * 10 ** d) / 10 ** d;
    return String(Object.is(r, -0) ? 0 : r);
  }
  const tint = (src, color) => (color ? `\\textcolor{${hex(color)}}{${src}}` : src);
  /** TeX for a column vector. */
  const col = (p, color) => tint(`\\begin{bmatrix}${p.map((x) => (typeof x === "number" ? n(x) : x)).join("\\\\")}\\end{bmatrix}`, color);
  /** TeX for a 2×2 matrix with the usual lime and flare columns. */
  const mat = (M, plain) => {
    const c = (x, ink) => (plain ? n(x) : tint(n(x), ink));
    return `\\begin{bmatrix}${c(M[0], INK.i)} & ${c(M[1], INK.j)}\\\\${c(M[2], INK.i)} & ${c(M[3], INK.j)}\\end{bmatrix}`;
  };

  // ───────────── Scene: one frame of a figure ─────────────
  const r1 = (x) => Math.round(x * 10) / 10;

  /** W is the drawing's width in SVG units. Small figures use a smaller W so
      their strokes and arrowheads keep the weight of the big ones. */
  function Scene(view, s, W) {
    const [x0, x1, y0, y1] = view;
    const u = W / (x1 - x0);
    const H = u * (y1 - y0);
    const X = (x) => (x - x0) * u;
    const Y = (y) => (y1 - y) * u;
    const px = (p) => [X(p[0]), Y(p[1])];
    const out = [];
    const labels = [];
    let readout = "";

    function stroke(o, defW) {
      let a = ` stroke="${o.color || INK.bone}" stroke-width="${o.w ?? defW}" stroke-linecap="round" stroke-linejoin="round"`;
      if (o.o !== undefined) a += ` stroke-opacity="${o.o}"`;
      if (o.dash) a += ` stroke-dasharray="${o.dash === true ? "7 7" : o.dash}"`;
      return a;
    }
    function place(p, o, cls, html) {
      const [lx, ly] = px(p);
      let st = `left:${r1(lx / W * 100)}%;top:${r1(ly / H * 100)}%;`;
      if (o.dx || o.dy) st += `margin:${r1(o.dy || 0)}px 0 0 ${r1(o.dx || 0)}px;`;
      if (o.color) st += `color:${o.color};`;
      if (o.o !== undefined) st += `opacity:${o.o};`;
      labels.push(`<span class="${cls}${o.bg ? " bg" : ""}${o.size ? " " + o.size : ""}" style="${st}">${html}</span>`);
    }

    const g = {
      s, view, u, W, H, INK, X, Y,

      seg(a, b, o = {}) {
        const A = px(a), B = px(b);
        out.push(`<line x1="${r1(A[0])}" y1="${r1(A[1])}" x2="${r1(B[0])}" y2="${r1(B[1])}"${stroke(o, 2)}/>`);
      },
      /** The whole line through p in direction d, cut by the frame. */
      line(p, d, o = {}) {
        const L = len(d);
        if (L < 1e-9) return;
        const far = 3 * ((x1 - x0) + (y1 - y0)) / L;
        g.seg(sub(p, scale(d, far)), add(p, scale(d, far)), o);
      },
      path(pts, o = {}) {
        if (pts.length < 2) return;
        const d = pts.map((p) => { const q = px(p); return `${r1(q[0])},${r1(q[1])}`; }).join(" ");
        out.push(`<polyline points="${d}" fill="none"${stroke(o, 2.5)}/>`);
      },
      poly(pts, o = {}) {
        const d = pts.map((p) => { const q = px(p); return `${r1(q[0])},${r1(q[1])}`; }).join(" ");
        const edge = o.color ? stroke(o, 2) : "";
        out.push(`<polygon points="${d}" fill="${o.fill || "none"}" fill-opacity="${o.fo ?? 0.22}"${edge}/>`);
      },
      dot(p, o = {}) {
        const q = px(p);
        out.push(`<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="${o.r ?? 5}" fill="${o.color || INK.bone}"${o.o !== undefined ? ` fill-opacity="${o.o}"` : ""}/>`);
      },
      ring(p, r, o = {}) {
        const q = px(p);
        out.push(`<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="${r1(r * u)}" fill="${o.fill || "none"}" fill-opacity="${o.fo ?? 0.12}"${stroke(o, 1.6)}/>`);
      },
      /** An arc of radius r (world units) from angle a0 to a1, in radians, counterclockwise. */
      arc(c, r, a0, a1, o = {}) {
        const pts = [];
        const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) * 12));
        for (let i = 0; i <= steps; i++) {
          const a = a0 + (a1 - a0) * i / steps;
          pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
        }
        g.path(pts, { w: 1.8, ...o });
      },
      /** A right-angle mark at p between directions d1 and d2. */
      square(p, d1, d2, o = {}) {
        const k = (o.size ?? 11) / u;
        const a = scale(d1, k / (len(d1) || 1)), b = scale(d2, k / (len(d2) || 1));
        g.path([add(p, a), add(add(p, a), b), add(p, b)], { w: 1.5, color: INK.ash, ...o });
      },

      /** An arrow from o.from (default: the origin) to tip. */
      vec(tip, o = {}) {
        const from = o.from || [0, 0];
        const A = px(from), B = px(tip);
        const dx = B[0] - A[0], dy = B[1] - A[1];
        const L = Math.hypot(dx, dy);
        const w = o.w ?? 3.6;
        const color = o.color || INK.bone;
        const op = o.o !== undefined ? ` opacity="${o.o}"` : "";
        if (L < 1.5) {
          out.push(`<circle cx="${r1(A[0])}" cy="${r1(A[1])}" r="${w * 1.3}" fill="${color}"${op}/>`);
        } else {
          const ux = dx / L, uy = dy / L;
          const hl = Math.min(4 * w + 3, L * 0.62), hw = hl * 0.58;
          const bx = B[0] - ux * hl, by = B[1] - uy * hl;
          out.push(
            `<g${op}><line x1="${r1(A[0])}" y1="${r1(A[1])}" x2="${r1(bx + ux)}" y2="${r1(by + uy)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash === true ? "7 7" : o.dash}"` : ""}/>` +
            `<polygon points="${r1(B[0])},${r1(B[1])} ${r1(bx - uy * hw)},${r1(by + ux * hw)} ${r1(bx + uy * hw)},${r1(by - ux * hw)}" fill="${color}"/></g>`
          );
        }
        if (o.label) {
          const ux = L ? dx / L : 0, uy = L ? dy / L : -1;
          let at = tip, ox, oy;
          if (o.lp === "mid") {
            const side = o.side ?? 1;
            at = [(from[0] + tip[0]) / 2, (from[1] + tip[1]) / 2];
            ox = uy * 16 * side; oy = -ux * 16 * side;
          } else {
            const far = o.far ?? 17;
            ox = ux * far; oy = uy * (far - 2);
          }
          place(at, { color, dx: ox + (o.dx || 0), dy: oy + (o.dy || 0), o: o.o, bg: o.bg, size: o.size }, "fig-l", tex(o.label));
        }
      },

      /** Typeset math at p. dx, dy nudge it in screen pixels. */
      label(p, src, o = {}) { place(p, o, "fig-l", tex(src)); },
      /** Plain words at p. */
      note(p, text, o = {}) { place(p, o, "fig-l fig-note", esc(text)); },
      /** A number at p, in the numeral face. */
      num(p, text, o = {}) { place(p, o, "fig-l fig-num", esc(text)); },

      /** The fixed reference grid and axes. */
      bg(o = {}) {
        const step = o.step || 1;
        if (o.grid !== false) {
          for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) g.seg([x, y0], [x, y1], { color: INK.seam, w: 1, o: 0.9 });
          for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) g.seg([x0, y], [x1, y], { color: INK.seam, w: 1, o: 0.9 });
        }
        if (o.axes !== false) {
          g.seg([x0, 0], [x1, 0], { color: INK.ash, w: 1.5, o: 0.75 });
          g.seg([0, y0], [0, y1], { color: INK.ash, w: 1.5, o: 0.75 });
        }
        if (o.nums) {
          const every = o.nums === true ? 1 : o.nums;
          for (let x = Math.ceil(x0 + 0.4); x <= x1 - 0.4; x++) if (x !== 0 && x % every === 0) g.num([x, 0], String(x).replace("-", "−"), { dy: 12 });
          for (let y = Math.ceil(y0 + 0.4); y <= y1 - 0.4; y++) if (y !== 0 && y % every === 0) g.num([0, y], String(y).replace("-", "−"), { dx: -12 });
        }
      },
      /** The grid after the matrix M has moved it. */
      grid(M, o = {}) {
        const N = o.n ?? 14, color = o.color || INK.k, base = o.o ?? 0.34;
        const step = o.step || 1;
        for (let k = -N; k <= N; k += step) {
          const main = k === 0;
          const st = { color, w: main ? 2 : 1.25, o: main ? Math.min(1, base * 2.4) : base };
          g.seg(ap(M, [k, -N]), ap(M, [k, N]), st);
          g.seg(ap(M, [-N, k]), ap(M, [N, k]), st);
        }
      },

      /** A camera for 3D figures: returns the point on the page for (x, y, z).
          x comes toward the reader, y goes right, z goes up. */
      cam(az, el, o = {}) {
        const a = az * Math.PI / 180, e = el * Math.PI / 180;
        const k = o.s ?? 1, c = o.at || [0, 0];
        const P = (p) => [
          c[0] + k * (-p[0] * Math.sin(a) + p[1] * Math.cos(a)),
          c[1] + k * (p[2] * Math.cos(e) - (p[0] * Math.cos(a) + p[1] * Math.sin(a)) * Math.sin(e)),
        ];
        P.depth = (p) => (p[0] * Math.cos(a) + p[1] * Math.sin(a)) * Math.cos(e) + p[2] * Math.sin(e);
        return P;
      },

      /** The line of math shown under the drawing. */
      readout(src) { readout = src; },
    };

    return { g, H, html: () => out.join(""), labels: () => labels.join(""), readout: () => readout };
  }

  // ───────────── Mounting a figure ─────────────
  const FIGS = {};

  function mount(el, spec) {
    const view = spec.view || [-5, 5, -3.5, 3.5];
    const W = spec.w || 720;
    const [x0, x1, y0, y1] = view;
    const s = {};
    const params = Object.entries(spec.params || {});
    const handles = Object.entries(spec.handles || {});
    params.forEach(([k, p]) => { s[k] = p.value ?? p.max; });
    handles.forEach(([k, h]) => { s[k] = h.at.slice(); });

    const H = Scene(view, s, W).H;
    const stage = document.createElement("div");
    stage.className = "fig-stage";
    stage.style.aspectRatio = `${W} / ${r1(H)}`;
    stage.innerHTML =
      `<svg viewBox="0 0 ${W} ${r1(H)}" role="img" aria-label="${esc(spec.alt || "Diagram")}"><g class="fig-scene"></g><g class="fig-handles"></g></svg>` +
      '<div class="fig-labels" aria-hidden="true"></div>' +
      (handles.length ? '<span class="fig-hint">Drag</span>' : "");
    const svg = $("svg", stage), sceneEl = $(".fig-scene", stage), labelsEl = $(".fig-labels", stage), handlesEl = $(".fig-handles", stage);

    const controls = document.createElement("div");
    controls.className = "fig-controls";
    const readoutEl = document.createElement("div");
    readoutEl.className = "fig-readout";
    readoutEl.hidden = true;
    readoutEl.setAttribute("aria-live", "off");

    let raf = 0;
    const syncers = [];
    function render() {
      raf = 0;
      const sc = Scene(view, s, W);
      try { spec.draw(sc.g, s); }
      catch (err) { console.error(`Figure "${el.dataset.fig}" failed:`, err); el.classList.add("fig-error"); return; }
      sceneEl.innerHTML = sc.html();
      labelsEl.innerHTML = sc.labels();
      const ro = sc.readout();
      if (ro) { readoutEl.hidden = false; readoutEl.innerHTML = piecesHTML(ro); }
      syncers.forEach((f) => f());
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(render); };

    // Sliders, with a play key for the ones that animate.
    let anim = null;
    params.forEach(([k, p]) => {
      const row = document.createElement("div");
      row.className = "fig-ctl" + (p.play ? " has-play" : "");
      const stepDecimals = (String(p.step ?? 0.01).split(".")[1] || "").length;
      const show = (v) => (p.fmt ? p.fmt(v) : v.toFixed(stepDecimals)).replace("-", "−");
      const name = p.tex ? tex(p.tex) : esc(p.label || (p.play ? "Transformation" : k));
      row.innerHTML =
        (p.play ? '<button type="button" class="fig-play"></button>' : "") +
        `<label class="fig-slider"><span class="fig-ctl-name">${name}</span>` +
        `<input type="range" min="${p.min}" max="${p.max}" step="${p.step ?? 0.01}" value="${s[k]}">` +
        (p.out === false || (p.play && p.out !== true) ? "" : '<output class="mono"></output>') + "</label>";
      const input = $("input", row), output = $("output", row), btn = $(".fig-play", row);

      // A figure opens on its finished picture, so the key reads "Play" until
      // it has run once, and "Replay" after that.
      let played = false, face = "";
      const sync = () => {
        input.value = s[k];
        input.style.setProperty("--p", `${(s[k] - p.min) / (p.max - p.min) * 100}%`);
        if (output) output.textContent = show(s[k]);
        if (btn) {
          const playing = anim && anim.key === k;
          const next = playing ? "pause" : played && s[k] >= p.max - 1e-6 ? "replay" : "play";
          if (next !== face) {
            face = next;
            btn.innerHTML = ICON[next] + `<span>${next[0].toUpperCase() + next.slice(1)}</span>`;
          }
        }
      };
      syncers.push(sync);

      const stop = () => { if (anim) { cancelAnimationFrame(anim.id); anim = null; } };
      input.addEventListener("input", () => { stop(); s[k] = Number(input.value); schedule(); });

      if (btn) {
        btn.addEventListener("click", () => {
          if (anim) { stop(); schedule(); return; }
          played = true;
          if (REDUCED) { s[k] = s[k] >= p.max - 1e-6 ? p.min : p.max; schedule(); return; }
          if (s[k] >= p.max - 1e-6) s[k] = p.min;
          const stagesN = p.stages || 1;
          const q0 = (s[k] - p.min) / (p.max - p.min);
          const total = (p.dur || 1700) * stagesN;
          const t0 = performance.now() - q0 * total;
          const tick = (now) => {
            const q = clamp((now - t0) / total, 0, 1);
            const qq = q * stagesN;
            const whole = Math.min(Math.floor(qq), stagesN - 1);
            s[k] = p.min + (p.max - p.min) * (whole + ease(qq - whole)) / stagesN;
            if (q >= 1) { s[k] = p.max; anim = null; }
            else anim.id = requestAnimationFrame(tick);
            render();
          };
          anim = { key: k, id: requestAnimationFrame(tick) };
          schedule();
        });
      }
      controls.appendChild(row);
    });

    // Draggable points.
    handles.forEach(([k, h]) => {
      const color = h.color || INK.bone;
      const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      ring.setAttribute("r", "12");
      ring.setAttribute("fill", color);
      ring.setAttribute("fill-opacity", "0.18");
      ring.setAttribute("stroke", color);
      ring.setAttribute("stroke-width", "2");
      ring.setAttribute("class", "fig-handle-ring");
      const hit = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      hit.setAttribute("r", "30");
      hit.setAttribute("fill", "transparent");
      hit.setAttribute("class", "fig-handle");
      hit.setAttribute("tabindex", "0");
      hit.setAttribute("role", "slider");
      hit.setAttribute("aria-label", h.name || `Movable point ${k}. Use the arrow keys.`);
      handlesEl.append(ring, hit);

      const u = W / (x1 - x0);
      const limit = (p) => {
        const snap = h.snap ?? 0.5;
        let q = snap ? [Math.round(p[0] / snap) * snap, Math.round(p[1] / snap) * snap] : p;
        const m = h.margin ?? 0.5;
        q = [clamp(q[0], x0 + m, x1 - m), clamp(q[1], y0 + m, y1 - m)];
        return h.fit ? h.fit(q, s) : q;
      };
      syncers.push(() => {
        const at = h.show ? h.show(s[k], s) : s[k];
        const cx = r1((at[0] - x0) * u), cy = r1((y1 - at[1]) * u);
        ring.setAttribute("cx", cx); ring.setAttribute("cy", cy);
        hit.setAttribute("cx", cx); hit.setAttribute("cy", cy);
        hit.setAttribute("aria-valuetext", `${n(s[k][0])}, ${n(s[k][1])}`);
      });

      let dragging = false;
      hit.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        dragging = true;
        try { hit.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
        stage.classList.add("is-dragging");
      });
      hit.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const r = svg.getBoundingClientRect();
        s[k] = limit([x0 + (e.clientX - r.left) / r.width * (x1 - x0), y1 - (e.clientY - r.top) / r.height * (y1 - y0)]);
        schedule();
      });
      const drop = () => { dragging = false; stage.classList.remove("is-dragging"); };
      hit.addEventListener("pointerup", drop);
      hit.addEventListener("pointercancel", drop);
      hit.addEventListener("keydown", (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!d) return;
        e.preventDefault();
        const step = h.snap || 0.25;
        s[k] = limit([s[k][0] + d[0] * step, s[k][1] + d[1] * step]);
        schedule();
      });
    });

    const anchor = el.firstChild;
    el.insertBefore(stage, anchor);
    if (params.length) el.insertBefore(controls, anchor);
    el.insertBefore(readoutEl, anchor);
    el.classList.add("fig-ready");
    render();
  }

  // ───────────── Handbook page: contents, progress, pick-up ─────────────
  /** The chapters marked as read (counted from 1) and the chapter to pick up
      at: 0 before the reader starts and once every chapter is read. Keep in
      step with readingState() in app.js, which paints the shelf cards. */
  function readingState(slug, total) {
    const inRange = (k) => Number.isInteger(k) && k >= 1 && k <= total;
    const done = new Set((store.get(doneKey(slug), []) || []).map(Number).filter(inRange));
    const last = Number(store.get(lastKey(slug), 0));
    let mark = 0;
    if (inRange(last) && !done.has(last)) mark = last;
    else if (done.size || inRange(last)) { for (let k = 1; k <= total && !mark; k++) if (!done.has(k)) mark = k; }
    return { done, mark };
  }
  /** "9:52" or "1:02:03" as seconds. */
  const secondsOf = (t) => String(t ?? "").split(":").reduce((a, x) => a * 60 + (Number(x) || 0), 0);

  function initHandbook() {
    const slug = document.body.dataset.handbook;
    const hb = (window.HANDBOOKS || []).find((h) => h.slug === slug);
    const sections = $$("section.hb-ch");
    if (!hb || !sections.length) return;
    const chapters = sections.slice(0, hb.chapters.length).map((el, i) => ({ el, n: i + 1, id: el.id, ...hb.chapters[i] }));
    const total = chapters.length;
    const longest = Math.max(1, ...chapters.map((c) => secondsOf(c.time)));

    const tocEl = $("#hb-toc"), spineEl = $("#hb-spine"), readEl = $("#hb-read"), pickEl = $("#hb-pickup");
    const nowEl = $("#hb-now"), sideEl = $(".hb-side"), toggleEl = $("#hb-toc-toggle");
    const setText = (sel, v) => { const e = $(sel); if (e) e.textContent = v; };
    setText("#hb-count", total);
    setText("#hb-figs", $$("[data-fig]").length);

    // Each chapter gets its heading from handbooks.js, and ends with a
    // "mark as read" key and a link to the next chapter.
    chapters.forEach((c, i) => {
      const head = $(".hb-ch-head", c.el);
      if (head) {
        head.innerHTML =
          `<span class="hb-ch-num" aria-hidden="true">${pad(c.n)}</span>` +
          `<h2><span class="sr-only">Chapter ${c.n}: </span>${esc(c.title)}</h2>` +
          `<a class="hb-watch" href="https://www.youtube.com/watch?v=${encodeURIComponent(c.video)}" target="_blank" rel="noopener noreferrer"><i>${ICON.play}</i>Watch the video <span class="mono">${esc(c.time)}</span></a>`;
      }
      const next = chapters[i + 1];
      const foot = document.createElement("footer");
      foot.className = "hb-ch-foot";
      foot.innerHTML =
        `<button type="button" class="hb-done" aria-pressed="false">${ICON.check}<span></span></button>` +
        (next ? `<a class="hb-next" href="#${next.id}"><span class="hb-next-k">Next</span><span class="hb-next-t"><span class="mono">${pad(next.n)}</span> ${esc(next.title)}</span>${ICON.arrow}</a>` : "");
      c.el.appendChild(foot);
      c.btn = $(".hb-done", foot);
      c.btn.addEventListener("click", () => {
        const { done } = readingState(slug, total);
        if (done.has(c.n)) done.delete(c.n); else done.add(c.n);
        store.set(doneKey(slug), Array.from(done).sort((a, b) => a - b));
        paint();
      });
    });

    if (tocEl) {
      tocEl.innerHTML = chapters.map((c) =>
        `<li><a href="#${c.id}" data-n="${c.n}"><span class="hb-toc-n mono">${pad(c.n)}</span><span class="hb-toc-t">${esc(c.title)}</span><i class="hb-toc-dot" aria-hidden="true"></i></a></li>`
      ).join("");
      // Sections outside the chapter list (the cheat sheet) get a line of their own.
      tocEl.innerHTML += $$("section[data-toc][id]").map((sec) =>
        `<li class="hb-toc-extra"><a href="#${esc(sec.id)}"><span class="hb-toc-n" aria-hidden="true">+</span><span class="hb-toc-t">${esc(sec.dataset.toc)}</span><i></i></a></li>`
      ).join("");
      tocEl.addEventListener("click", (e) => { if (e.target.closest("a")) closeToc(); });
    }
    const closeToc = () => { sideEl?.classList.remove("is-open"); toggleEl?.setAttribute("aria-expanded", "false"); };
    toggleEl?.addEventListener("click", () => {
      const open = sideEl.classList.toggle("is-open");
      toggleEl.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeToc(); });

    // The pick-up card is for a reader who comes back, not one who has just started.
    const returning = readingState(slug, total).mark > 0;
    let current = 0;
    function paint() {
      const { done, mark } = readingState(slug, total);
      chapters.forEach((c) => {
        const isDone = done.has(c.n);
        c.el.classList.toggle("is-done", isDone);
        c.btn.setAttribute("aria-pressed", String(isDone));
        $("span", c.btn).textContent = isDone ? "Chapter read" : "Mark chapter as read";
      });
      if (tocEl) {
        $$("a[data-n]", tocEl).forEach((a) => {
          const k = Number(a.dataset.n);
          a.classList.toggle("is-done", done.has(k));
          if (k === current) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      }
      if (spineEl) {
        spineEl.innerHTML = chapters.map((c) => {
          const cls = c.n === mark ? "lec marked" : done.has(c.n) ? "lec" : "lec todo";
          const state = done.has(c.n) ? "read" : c.n === mark ? "pick up here" : "not read yet";
          const h = 34 + 66 * (secondsOf(c.time) / longest);
          return `<a class="${cls}" href="#${c.id}" title="${esc(`${c.n}. ${c.title}`)}" aria-label="${esc(`Chapter ${c.n}: ${c.title}, ${state}`)}"><span class="cap"><i style="--h:${h.toFixed(1)}%"></i></span><small>${c.n}</small></a>`;
        }).join("");
      }
      if (readEl) readEl.innerHTML = `<span class="mono">${done.size}</span> <span class="of">of</span> <span class="mono">${total}</span>`;
      if (pickEl) {
        const at = returning && chapters[mark - 1];
        pickEl.hidden = !at;
        if (at) {
          pickEl.innerHTML =
            `<a class="pickup-card is-live" href="#${at.id}"><span class="pickup-info"><span class="pickup-kicker">Pick up here</span>` +
            `<span class="pickup-title">${esc(at.title)}</span><span class="pickup-sub">Chapter <span class="mono">${at.n}</span> of <span class="mono">${total}</span></span></span>` +
            `<span class="pickup-key">${ICON.arrow}</span></a>`;
        }
      }
      if (nowEl) {
        const c = chapters[current - 1];
        nowEl.innerHTML = c ? `<span class="mono">${pad(c.n)}</span> ${esc(c.title)}` : "Contents";
      }
    }

    // The chapter being read is the last one whose heading has passed the
    // upper third of the screen. It is remembered as the place to pick up
    // only after a few seconds, so scrolling past chapters does not move it.
    let ticking = false, saveTimer = 0;
    function track() {
      ticking = false;
      const line = innerHeight * 0.34;
      let now = 0;
      for (const c of chapters) { if (c.el.getBoundingClientRect().top <= line) now = c.n; else break; }
      if (now === current) return;
      current = now;
      clearTimeout(saveTimer);
      if (now) saveTimer = setTimeout(() => { store.set(lastKey(slug), now); paint(); }, 4000);
      paint();
      const link = tocEl && $(`a[data-n="${now}"]`, tocEl);
      if (link && sideEl && sideEl.scrollHeight > sideEl.clientHeight) sideEl.scrollTop = link.offsetTop - sideEl.clientHeight / 2;
    }
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(track); } }, { passive: true });
    addEventListener("resize", track);

    paint();
    // The headings and figures were added after the browser's own jump to the hash.
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    track();
  }

  // ───────────── Boot ─────────────
  window.HB = {
    /** Register a figure: HB.fig("id", { view, params, handles, draw(g, s) }). */
    fig(id, spec) { FIGS[id] = spec; },
    INK, I2, ap, mul, mix, det, inv, add, sub, scale, dot, len, clamp, ease, chain, n, col, mat, tint, tex,
  };

  function boot() {
    typeset(document);
    $$("[data-fig]").forEach((el) => {
      const spec = FIGS[el.dataset.fig];
      if (!spec) { console.warn(`No figure named "${el.dataset.fig}"`); el.classList.add("fig-error"); return; }
      try { mount(el, spec); }
      catch (err) { console.error(`Figure "${el.dataset.fig}" failed to mount:`, err); el.classList.add("fig-error"); }
    });
    if (document.body.dataset.page === "handbook") initHandbook();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
