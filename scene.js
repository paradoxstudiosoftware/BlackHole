// Blackhole: una sola scena. Le stesse foto passano da una disposizione all'altra mentre si scorre.
(() => {
  const cv = document.getElementById("scene"), g = cv.getContext("2d"), story = document.getElementById("story");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = 18, TAU = Math.PI * 2;
  const RATIO = [1000/1300, .75, 2/3, 1, 940/1120, 640/390, 5/6, 780/560, 430/310, .8, 1.5, .8, .8, .8, .8, .8, 1, .8];
  const tiles = RATIO.map((r, i) => {
    const o = { c: null }, im = new Image();
    im.onload = () => {
      const w = 360, h = Math.round(w / r), c = document.createElement("canvas"), x = c.getContext("2d");
      c.width = w; c.height = h; x.beginPath(); x.roundRect(0, 0, w, h, 9); x.clip(); x.drawImage(im, 0, 0, w, h);
      x.lineWidth = 2; x.strokeStyle = "rgba(255,255,255,.14)"; x.stroke(); o.c = c; if (still) frame();
    };
    im.src = `img/t${String(i).padStart(2, "0")}.jpg`;
    return o;
  });
  const rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const mix = (a, b, t) => a + (b - a) * t, clamp = v => Math.min(1, Math.max(0, v)), ease = t => t * t * (3 - 2 * t);
  const it = () => document.documentElement.lang === "it";
  let W = 0, H = 0, S = {}, mouse = [.5, .5], well = [.5, .5];

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    // Zona della scena: a destra del testo, oppure sopra il testo sugli schermi stretti
    S = W > 900 ? { x: W * .43, y: H * .1, w: W * .53, h: H * .8 } : { x: W * .05, y: H * .09, w: W * .9, h: H * .44 };
    S.cx = S.x + S.w / 2; S.cy = S.y + S.h / 2; S.u = Math.min(S.w / 760, S.h / 660);
  }

  // Piano dello spazio-tempo: inclinazione, profondità del pozzo grande e dei tre piccoli, luminosità delle linee
  const PLANE = [
    { tilt: 62, d: 1, m: 0, a: 1, y: .40 }, { tilt: 62, d: .72, m: 0, a: .85, y: .74 }, { tilt: 30, d: .1, m: 0, a: .42, y: .5 },
    { tilt: 40, d: 0, m: 1, a: .8, y: .5 }, { tilt: 4, d: 0, m: 0, a: .5, y: .5 }, { tilt: 66, d: .5, m: 0, a: .6, y: .66 }, { tilt: 86, d: 0, m: 0, a: .3, y: .5 }];
  const MINI = [[-215, -30], [225, -225], [205, 190]];
  let P = null;
  function depth(x, y) {
    let z = -P.d * 300 / Math.pow(1 + (x * x + y * y) / 2300, .8);
    if (P.m > .001) for (const m of MINI) z -= P.m * 120 / Math.pow(1 + ((x - m[0]) ** 2 + (y - m[1]) ** 2) / 1500, .9);
    return z;
  }
  function proj(x, y, z) {
    const c = Math.cos(P.tilt), s = Math.sin(P.tilt), y2 = y * c - z * s, z2 = y * s + z * c, k = 1000 / Math.max(1050 - z2, 60);
    return [S.cx + P.ox + x * k * S.u, S.y + S.h * P.y + P.oy + y2 * k * S.u, k];
  }
  function grid() {
    const R = 1150, step = 46, sub = W > 900 ? 15 : 23;
    g.lineWidth = .8;
    for (let hz = 0; hz < 2; hz++) for (let v = -R; v <= R; v += step) {
      g.beginPath();
      let on = false;
      for (let t = -R; t <= R; t += sub) {
        const x = hz ? t : v, y = hz ? v : t, near = Math.abs(t) < 200 && Math.abs(v) < 200;
        if (!near && !P.m && (t + R) % (sub * 3)) continue;
        const p = proj(x, y, depth(x, y));
        on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true;
      }
      g.strokeStyle = `rgba(255,255,255,${(P.a * (.055 + .23 * Math.exp(-((v / 230) ** 2))) * (1 - .62 * Math.min(1, P.d))).toFixed(3)})`;
      g.stroke();
    }
  }

  // Anelli e raggi del pozzo, come nell'icona
  function rings(t) {
    const D = Math.min(1, P.d); if (D < .04) return;
    const line = (n, at, a) => { g.beginPath(); for (let i = 0; i <= n; i++) { const q = at(i / n), p = proj(q[0], q[1], depth(q[0], q[1])); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.strokeStyle = `rgba(255,255,255,${(a * P.a * D).toFixed(3)})`; g.stroke(); };
    g.lineWidth = 1;
    for (let k = 0; k < 17; k++) { const r = 7 + (k + (t * .12) % 1) ** 1.95 * 1.9; line(80, q => [r * Math.cos(q * TAU), r * Math.sin(q * TAU)], .62 * Math.exp(-r / 210) * clamp((17 - k) / 3)); }
    for (let k = 0; k < 20; k++) { const a = k * TAU / 20 + t * .02; g.lineWidth = .8; line(44, q => { const r = 7 + q * q * 520; return [r * Math.cos(a), r * Math.sin(a)]; }, .2); }
  }

  // Ogni disposizione dice dove sta la foto i: x, y, larghezza, rotazione, luce, profondità
  const u = () => S.u;
  function fall(i, t, speed) {
    const c = t * speed + rnd(i, 1), l = c - Math.floor(c), n = Math.floor(c), r = 14 + 520 * Math.pow(1 - l, .72);
    const th = rnd(i, 2 + n) * TAU + t * .07 + Math.pow(l, 2.4) * 6.5, x = r * Math.cos(th), y = r * Math.sin(th), p = proj(x, y, depth(x, y));
    const f = clamp((r - 14) / 120), w = 78 * p[2] * u() * (.12 + .88 * f) * Math.sqrt(RATIO[i]);
    return { x: p[0], y: p[1] - w / RATIO[i] / 2, w, r: 0, a: clamp(l / .08) * clamp(f * 1.8), z: p[1] };
  }
  const BROWSER = [1, 12, 15, 3, 10, 14];
  const browser = () => { const w = 440 * u(), h = 290 * u(); return { x: S.cx - w / 2, y: S.y + 4 * u(), w, h, top: 34 * u() }; };
  function masonry() {
    const cols = 5, gap = 10 * u(), w = (S.w - gap * (cols - 1)) / cols, hs = Array(cols).fill(0), out = [];
    for (let i = 0; i < N; i++) { const c = hs.indexOf(Math.min(...hs)), h = w / RATIO[i]; out[i] = { x: S.x + c * (w + gap) + w / 2, y: hs[c] + h / 2, w }; hs[c] += h + gap; }
    const top = S.cy - Math.max(...hs) / 2; out.forEach(o => o.y += top); return out;
  }
  const GAL = [[0, 1, 3, 5, 6, 7, 8, 2, 4], [9, 11, 13, 14], [10, 12, 15, 16, 17]];
  const BOARD = { 0: [-215, -92, 210, 0], 12: [6, -196, 132, 0], 17: [150, -190, 118, 0], 5: [80, -26, 268, 0], 13: [286, -120, 116, 0], 2: [-20, 176, 128, 0], 10: [168, 152, 200, 0], 7: [-214, 172, 190, 0] };
  const HITS = [1, 6, 8, 0, 7];
  let mas = [];
  const LAY = [
    (i, t) => fall(i, t, .03),
    (i, t) => {
      const k = BROWSER.indexOf(i); if (k < 0) { const f = fall(i, t, .03); f.a *= .85; return f; }
      const b = browser(), gap = 8 * u(), cw = (b.w - gap * 4) / 3, ch = (b.h - b.top - gap * 3) / 2;
      const w = Math.min(cw, ch * RATIO[i]), sx = b.x + gap + cw * (k % 3 + .5) + gap * (k % 3), sy = b.y + b.top + gap + ch * ((k / 3 | 0) + .5) + gap * (k / 3 | 0);
      const c = (t / 1.5 + k * 5) % 6, q = clamp((c - .35) / 1.5), e = q * q, end = proj(0, 0, depth(0, 0));
      if (c > 1.85) return { x: sx, y: sy, w, r: 0, a: clamp((c - 2.3) / .5), z: 0 };
      return { x: mix(sx, end[0], e) + Math.sin(q * Math.PI) * 90 * u() * (k % 2 ? 1 : -1), y: mix(sy, end[1], e), w: w * (1 + .1 * clamp(c / .3) * (1 - q)) * (1 - e * .93), r: e * (k % 2 ? .7 : -.7), a: 1 - clamp((q - .86) / .14), z: 1e4, hot: c < .5 ? clamp(c / .15) : 0 };
    },
    (i, t) => ({ ...mas[i], y: mas[i].y + Math.sin(t * .5 + i) * 2.5, r: 0, a: 1, z: i }),
    (i, t) => {
      const n = GAL.findIndex(a => a.includes(i)), k = GAL[n].indexOf(i), m = MINI[n], q = Math.sqrt(k + .55), a = k * 2.4 + t * .11 / (1 + q * .3), r = 42 + q * 47;
      const x = m[0] + r * Math.cos(a), y = m[1] + r * Math.sin(a), p = proj(x, y, depth(x, y) * .6), w = (92 - k * 3) * p[2] * u() * Math.sqrt(RATIO[i]);
      return { x: p[0], y: p[1] - w / RATIO[i] * .35, w, r: 0, a: 1, z: p[1] };
    },
    (i, t) => {
      const b = BOARD[i]; if (!b) { const a = i * 2.4; return { x: S.cx + Math.cos(a) * W, y: S.cy + Math.sin(a) * H, w: 90 * u(), r: 0, a: 0, z: 0 }; }
      return { x: S.cx + b[0] * u(), y: S.cy + b[1] * u(), w: b[2] * u(), r: 0, a: 1, z: 50 + i };
    },
    (i, t) => {
      const k = HITS.indexOf(i);
      if (k < 0) { const f = fall(i, t, .014); f.a *= .2; return f; }
      const h = 186 * u(), ws = HITS.map(j => h * RATIO[j]), gap = 12 * u(), one = ws[0] + ws[1] + ws[2] + gap * 2, two = ws[3] + ws[4] + gap, first = k < 3;
      let x = S.cx - (first ? one : two) / 2; for (let j = first ? 0 : 3; j < k; j++) x += ws[j] + gap;
      return { x: x + ws[k] / 2, y: S.cy + (first ? -62 : 136) * u() + Math.sin(t * .8 + k) * 2, w: ws[k], r: 0, a: 1, z: 1e4 + k };
    },
    (i, t) => {
      const c = t * .085 + i / N, l = c - Math.floor(c), n = Math.floor(c), z = 1 - l, k = .17 / (z + .1), a = i * 2.39996 + n * 1.3, R = 360;
      return { x: S.cx + Math.cos(a) * R * k * u() * 1.25, y: S.cy + Math.sin(a) * R * k * u(), w: 185 * k * u() * Math.sqrt(RATIO[i]) * 1.15, r: 0, a: clamp(l / .15) * clamp(z / .09), z: k * 100 };
    }];

  function label(text, x, y, a, align = "left", size = 11) {
    g.globalAlpha = a; g.fillStyle = "#fff"; g.textAlign = align; g.font = `500 ${Math.max(10, size * Math.min(1, u() + .1))}px "Geist Mono", monospace`; g.fillText(text, x, y); g.globalAlpha = 1;
  }
  function box(x, y, w, h, r, fill, stroke) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } }
  // Segni della scena, sotto o sopra le foto
  function under(k, a, t) {
    if (k === 1) {
      const b = browser(); g.globalAlpha = a; box(b.x, b.y, b.w, b.h, 9, "rgba(8,8,8,.94)", "rgba(255,255,255,.22)");
      g.fillStyle = "#4a4a4a"; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(b.x + (16 + i * 13) * u(), b.y + b.top / 2, 3.6 * u(), 0, TAU); g.fill(); }
      box(b.x + 66 * u(), b.y + 9 * u(), b.w - 82 * u(), b.top - 18 * u(), 4, "rgba(255,255,255,.08)"); g.globalAlpha = 1;
    }
    if (k === 4) {
      g.globalAlpha = a; g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1;
      const X = S.cx - 336 * u(), Y = S.cy - 292 * u(), w = 696 * u(), h = 584 * u(), q = 16 * u();
      for (const [x, y, dx, dy] of [[X, Y, 1, 1], [X + w, Y, -1, 1], [X, Y + h, 1, -1], [X + w, Y + h, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * q, y); g.lineTo(x, y); g.lineTo(x, y + dy * q); g.stroke(); }
      g.globalAlpha = 1;
    }
  }
  function over(k, a, t) {
    if (k === 3) [["Portraits", "Ritratti"], ["Black & white", "Bianco e nero"], ["Color", "Colore"]].forEach((n, j) => {
      const m = MINI[j], p = proj(m[0], m[1] + [205, 150, 175][j], 0); label(`${n[+it()]}  ${GAL[j].length}`, p[0], p[1] + 26 * u(), a, "center", 12);
    });
    if (k === 4) {
      const x = S.cx - 320 * u();
      label(it() ? "Campagna primavera" : "Spring campaign", x, S.cy - 262 * u(), a, "left", 12);
      ["#5b0d17", "#c84030", "#1834be", "#e2dcd0", "#121212"].forEach((c, j) => { g.globalAlpha = a; box(S.cx + (242 + 0) * u(), S.cy + (-34 + j * 23) * u(), 88 * u(), 20 * u(), 3, c, "rgba(255,255,255,.18)"); g.globalAlpha = 1; });
      label(it() ? "luce dura, un solo colore" : "hard light, one color", S.cx + 68 * u(), S.cy + 238 * u(), a, "left", 11);
    }
    if (k === 5) {
      const q = it() ? "luce calda, sguardo intenso" : "warm light, intense gaze", w = 470 * u(), h = 46 * u(), x = S.cx - w / 2, y = S.cy - 232 * u(), n = still ? q.length : Math.min(q.length, Math.floor((t % 9) * 14));
      g.globalAlpha = a; box(x, y, w, h, 8, "#0e0e0e", "rgba(255,255,255,.28)"); g.globalAlpha = 1;
      label(q.slice(0, n) + (!still && t % 1 < .55 ? "▏" : ""), x + 18 * u(), y + h / 2 + 4.5 * u(), a, "left", 14);
    }
  }

  function frame(ms = 0) {
    const t = still ? 12 : ms / 1000, r = story.getBoundingClientRect();
    if (r.bottom < 0) return;
    const pos = clamp(-r.top / Math.max(1, r.height - H)) * (LAY.length - 1), k = Math.min(LAY.length - 2, Math.floor(pos)), f = pos - k;
    const tr = clamp((f - .28) / .5), A = PLANE[k], B = PLANE[k + 1], e = ease(tr);
    well[0] += (mouse[0] - well[0]) * .04; well[1] += (mouse[1] - well[1]) * .04;
    P = { tilt: (mix(A.tilt, B.tilt, e) + (well[1] - .5) * -5) * Math.PI / 180, d: mix(A.d, B.d, e) * (still ? 1 : 1 + .03 * Math.sin(t * .8)), m: mix(A.m, B.m, e), a: mix(A.a, B.a, e), y: mix(A.y, B.y, e), ox: (well[0] - .5) * 34, oy: 0 };
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    grid();
    rings(-t);
    mas = masonry();
    if (tr < 1) under(k, 1 - clamp(tr * 2.4), t);
    if (tr > 0) under(k + 1, clamp(tr * 2.4 - 1.4), t);
    const cards = [];
    for (let i = 0; i < N; i++) {
      const a = LAY[k](i, t), q = ease(clamp(tr * 1.5 - rnd(i, 9) * .5));
      let c = a;
      if (tr > 0) { const b = LAY[k + 1](i, t); c = { x: mix(a.x, b.x, q), y: mix(a.y, b.y, q) - Math.sin(q * Math.PI) * 34 * u(), w: mix(a.w, b.w, q), r: mix(a.r, b.r, q), a: mix(a.a, b.a, q), z: q < .5 ? a.z : b.z, hot: q > .98 ? b.hot : a.hot && a.hot * (1 - q) }; }
      if (c.a > .01 && c.w > 1) { c.i = i; cards.push(c); }
    }
    cards.sort((a, b) => a.z - b.z);
    for (const c of cards) {
      const m = tiles[c.i].c; if (!m) continue;
      const h = c.w / RATIO[c.i];
      g.save(); g.translate(c.x, c.y); if (c.r) g.rotate(c.r); g.globalAlpha = c.a;
      g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = W > 900 ? 18 : 0; g.shadowOffsetY = 6;
      g.drawImage(m, -c.w / 2, -h / 2, c.w, h); g.shadowColor = "transparent";
      if (c.hot) { const s = 24 * u(); g.globalAlpha = c.hot; box(c.w / 2 - s - 5, -h / 2 + 5, s, s, 6, "#000", "#fff"); g.strokeStyle = "#fff"; for (let j = 0; j < 3; j++) { g.beginPath(); g.ellipse(c.w / 2 - s / 2 - 5, -h / 2 + 5 + s * (.3 + j * .2), s * (.32 - j * .1), s * (.11 - j * .03), 0, 0, TAU); g.stroke(); } }
      g.restore();
    }
    if (tr < 1) over(k, 1 - clamp(tr * 2.4), t);
    if (tr > 0) over(k + 1, clamp(tr * 2.4 - 1.4), t);
  }
  window.__frame = frame;
  size();
  addEventListener("resize", () => { size(); if (still) frame(); });
  if (still) { addEventListener("scroll", () => frame(), { passive: true }); document.addEventListener("lingua", () => frame()); document.fonts.ready.then(() => frame()); frame(); }
  else {
    addEventListener("pointermove", e => { mouse = [e.clientX / innerWidth, e.clientY / innerHeight]; }, { passive: true });
    const loop = ms => { if (!window.__stop) frame(ms); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
})();
