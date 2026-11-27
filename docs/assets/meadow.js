/* Living meadow: one landscape that runs down the whole page, with the app's own animals.
   Stork and fox are ports of Fala/Illustrations/Stork.swift and Fox.swift; the other guests use the paths
   of Fala/Shared/AnimalView.swift. Every [data-land] block is a strip of hills at the bottom of a section;
   its front ridge takes the colour of the next section (--next), so the page reads as one scene. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  const C = { white: "#f6f8f4", ink: "#1e2b28", apricot: "#edb27e", deep: "#24433d", sage100: "#dce5dd", sage300: "#a9bfb1",
    coat: "#d9824b", coatFar: "#b96b3d", sock: "#3b2c25", light: "#f6f1ea", beaver: "#7a5236", beaverTail: "#3e3026",
    wood: "#b38b63", boar: "#5a4636", deer: "#a0704a", squirrel: "#b5643c", fish: "#8ea9b4", puma: "#c9a27a" };

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  const wave = (t, period, delay = 0) => 0.5 - 0.5 * Math.cos((TAU * (t + delay)) / period);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // Three times of day: 0 morning, 1 evening, 2 night
  const tone = (three, m) => {
    const i = m < 1 ? 0 : 1, k = m - i, a = hex(three[i]), b = hex(three[i + 1]);
    return `rgb(${a.map((v, j) => Math.round(lerp(v, b[j], clamp(k)))).join(",")})`;
  };

  /* ---------- primitives ---------- */
  let g; // current 2D context
  const fill = (c) => { g.fillStyle = c; g.fill(); };
  const P = new Map();
  const path = (d) => P.get(d) || (P.set(d, new Path2D(d)), P.get(d));
  const fp = (d, c) => { g.fillStyle = c; g.fill(path(d)); };
  const sp = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(path(d)); };
  const ell = (x, y, rx, ry, c, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, (rot * Math.PI) / 180, 0, TAU); fill(c); };
  const dot = (x, y, r, c) => ell(x, y, r, r, c);
  const box = (x, y, w, h, r, c) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); fill(c); };
  const line = (pts, c, w) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
  const poly = (pts, c) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); fill(c); };
  const quad = (a, c, b) => g.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  const around = (x, y, rad, fn) => { g.save(); g.translate(x, y); g.rotate(rad); g.translate(-x, -y); fn(); g.restore(); };
  const at = (x, y, s, fn, flip = false) => { g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); fn(); g.restore(); };

  /* ---------- stork (Stork.swift) ---------- */
  const FLAP = 0.7;
  function storkPose(t, flight) {
    const p = { stand: 0, pitch: 0, shoulder: 0, wrist: 0, sweep: 0, fold: 0, legs: 0, crouch: 0, bob: 0, breathe: 0 };
    const land = t - flight, flare = smooth(flight - 0.9, flight - 0.05, t);
    const glide = smooth(flight * 0.42, flight * 0.6, t) * (1 - flare);
    const s = (((t / FLAP) % 1) + 1) % 1, down = s < 0.45, k = down ? s / 0.45 : (s - 0.45) / 0.55, e = 0.5 - 0.5 * Math.cos(k * Math.PI);
    p.shoulder = lerp(down ? lerp(1.22, -0.87, e) : lerp(-0.87, 1.22, e), 0.12, glide);
    p.wrist = lerp(down ? 0.05 : Math.sin(k * Math.PI) * 0.75, 0, glide);
    p.sweep = flare * 0.5;
    p.pitch = flare * 0.42 * (1 - smooth(flight, flight + 0.35, t));
    p.legs = smooth(flight - 0.75, flight - 0.1, t);
    p.stand = smooth(flight - 0.05, flight + 0.45, t);
    if (land > 0) {
      p.crouch = Math.max(0, Math.exp(-land * 5) * Math.sin(land * 11 + 0.3));
      p.fold = smooth(0.25, 0.85, land);
      p.shoulder = lerp(p.shoulder, 0.1, smooth(0, 0.3, land));
      p.breathe = Math.sin(land * 2.2) * 0.5;
      const c = land % 4.2;
      p.bob = c > 3.4 ? Math.sin(((c - 3.4) / 0.8) * Math.PI) * 4 : 0;
    }
    return p;
  }
  function storkWing(p, near) {
    const white = near ? C.white : "#e3e8e2", black = near ? C.ink : "#35423f";
    const scale = near ? 1 : 0.82, sh = [-4, -5], angle = p.shoulder * (near ? 1 : 0.92);
    const reach = (0.35 + 0.65 * Math.abs(Math.sin(angle))) * scale;
    const dir = [0.22 - p.sweep, -Math.sin(angle) >= 0 ? -1 : 1];
    const arm = 24 * reach, hand = 32 * reach * (1 - 0.55 * p.wrist);
    const wr = [sh[0] + dir[0] * arm * 0.6, sh[1] + dir[1] * arm];
    const hd = [dir[0] + p.wrist * 0.9, dir[1] * (1 - p.wrist * 0.6)];
    const tp = [wr[0] + hd[0] * hand * 0.6, wr[1] + hd[1] * hand];
    const w = mix(wr, [4, -3], p.fold), tip = mix(tp, [18, 0], p.fold), trail = [10, 1];
    const spread = (1 - p.wrist) * (1 - p.fold);
    const back = [tip[0] + 7 * spread + 2, tip[1] + (tip[1] > w[1] ? -4 : 4) * spread];
    g.beginPath(); g.moveTo(w[0], w[1]); quad(w, [w[0] - 2, (w[1] + tip[1]) / 2], tip); g.lineTo(back[0], back[1]);
    for (let i = 1; i <= 3; i++) { const q = mix(back, trail, i / 4); g.lineTo(q[0] + 2.2 * spread, q[1] + (i % 2 === 0 ? 1.4 : -1.4) * spread); g.lineTo(q[0], q[1]); }
    g.lineTo(trail[0], trail[1]); g.lineTo((w[0] + trail[0]) / 2 + 2, (w[1] + trail[1]) / 2); g.closePath(); fill(black);
    g.beginPath(); g.moveTo(sh[0], sh[1]); quad(sh, [sh[0] - 3, (sh[1] + w[1]) / 2], w);
    g.lineTo((w[0] + trail[0]) / 2 + 2, (w[1] + trail[1]) / 2); g.lineTo(trail[0], trail[1]); g.closePath(); fill(white);
  }
  function storkDraw(p) { // feet at (0,0), looking left
    const bodyY = -30 * (0.92 - 0.25 * p.crouch) - (1 - p.stand) * 6 + p.breathe;
    const hip = [6, bodyY + 3];
    [[0, -1.5], [1, 4.5]].forEach(([i, footX]) => {
      const foot = mix([hip[0] + 30 + i * 2, hip[1] + 5 + i * 2], [footX, 0], p.legs), mid = mix(hip, foot, 0.5);
      line([hip, [mid[0] + 2 + 7 * p.crouch * p.stand, mid[1]], foot], C.apricot, 1.7);
      if (p.legs > 0.6) { g.globalAlpha = (p.legs - 0.6) / 0.4; line([[foot[0] - 3, foot[1]], [foot[0] + 2, foot[1]]], C.apricot, 1.5); g.globalAlpha = 1; }
    });
    g.save(); g.translate(0, bodyY); g.rotate(p.pitch);
    storkWing(p, false);
    fp("M-15 -2C-10 -10 6 -9 13 -3L22 1L13 4C4 8 -12 6 -15 -2Z", C.white);
    if (p.fold > 0) { g.globalAlpha = p.fold; fp("M-2 -1Q12 -4 22 2Q12 6 0 4Z", C.ink); g.globalAlpha = 1; }
    const head = mix([-38, -4], [-16, -30 + p.bob], p.stand);
    const c1 = mix([-22, -4], [-24, -10], p.stand), c2 = mix([-30, -4], [-8, -22], p.stand);
    g.beginPath(); g.moveTo(-13, -4); g.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], head[0], head[1]);
    g.strokeStyle = C.white; g.lineWidth = 4.2; g.lineCap = "round"; g.stroke();
    ell(head[0], head[1], 3.6, 3.4, C.white);
    const a = lerp(0.04, 0.42 + p.bob * 0.04, p.stand), tip = [head[0] - Math.cos(a) * 17, head[1] + Math.sin(a) * 17], n = [-Math.sin(a) * 1.5, -Math.cos(a) * 1.5];
    poly([[head[0] - 2 + n[0], head[1] + n[1]], tip, [head[0] - 2 - n[0], head[1] - n[1]]], C.apricot);
    dot(head[0] - 0.95, head[1] - 1.25, 0.95, C.ink);
    storkWing(p, true);
    g.restore();
  }

  /* ---------- fox (Fox.swift) ---------- */
  function foxLeg(hip, phase, walk, front, color) {
    const foot = [hip[0] - 7 * walk * Math.sin(phase), -4.5 * walk * Math.max(0, Math.cos(phase))];
    const mid = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2];
    const knee = [mid[0] + (front ? 2.2 : -3.2) * (1 + 0.6 * walk * Math.max(0, Math.cos(phase))), mid[1]];
    line([hip, knee], color, 5); line([knee, foot], C.sock, 3.6); line([[foot[0] + 0.5, foot[1]], [foot[0] - 2.6, foot[1]]], C.sock, 3.2);
  }
  function foxDraw(p) { // ground at (0,0), looking left
    const w = p.walk, b = -1.1 * w * Math.cos(2 * p.phase);
    foxLeg([-11, -19 + b], p.phase + Math.PI, w, true, C.coatFar); foxLeg([15, -20 + b], p.phase, w, false, C.coatFar);
    const tip = [50, -24 + b + 6 * Math.sin(p.tail)];
    g.beginPath(); g.moveTo(18, -31 + b); g.quadraticCurveTo(36, -38 + b + 4 * Math.sin(p.tail), tip[0], tip[1]);
    g.quadraticCurveTo(36, -14 + b + 3 * Math.sin(p.tail), 20, -22 + b); g.closePath(); fill(C.coat);
    ell(tip[0] - 2, tip[1] - 0.1, 4, 3.5, C.light);
    g.beginPath(); g.moveTo(-16, -30 + b); g.bezierCurveTo(-4, -36 + b, 12, -35 + b, 22, -29 + b); g.bezierCurveTo(27, -25 + b, 24, -18 + b, 16, -17 + b);
    g.bezierCurveTo(6, -15 + b, -6, -15 + b, -14, -17 + b); g.bezierCurveTo(-21, -19 + b, -21, -27 + b, -16, -30 + b); g.closePath(); fill(C.coat);
    foxLeg([-13, -19 + b], p.phase, w, true, C.coat); foxLeg([13, -20 + b], p.phase + Math.PI, w, false, C.coat);
    const h = [-25, -40 + b * 0.6 - 0.8 * w * Math.sin(2 * p.phase + 0.6)];
    poly([[-9, -32 + b], [h[0] + 5, h[1] - 4], [h[0] - 1, h[1] + 6], [-19, -21 + b]], C.coat);
    ell(-18.5, -25 + b, 4.5, 6, C.light);
    g.save(); g.translate(h[0], h[1]); g.rotate((-9 * p.look * Math.PI) / 180);
    const sn = 14 * (1 - 0.55 * p.look);
    poly([[1, -5], [5 - 3 * p.look, -14], [7, -3]], C.coatFar); poly([[-5, -5], [-3, -15], [2, -5]], C.coat); poly([[-3.6, -6.5], [-2.8, -12], [0, -6]], "rgba(59,44,37,.75)");
    ell(-0.25, -0.5, 7.75, 7, C.coat);
    g.beginPath(); g.moveTo(-4, -4); g.quadraticCurveTo(-4 - sn * 0.6, -3.6, -4 - sn, 1.5); g.quadraticCurveTo(-4 - sn * 0.5, 5.5, -2, 5.5); g.closePath(); fill(C.coat);
    g.beginPath(); g.moveTo(-3 - sn * 0.7, 2.6); g.quadraticCurveTo(-2, 1, 4, 3); g.quadraticCurveTo(-1, 8.5, -3 - sn * 0.7, 2.6); fill(C.light);
    ell(-4 - sn, 1.4, 1.8, 1.6, C.sock);
    const eh = 2.6 * (1 - p.blink) + 0.4;
    ell(-5.1, -1.3, 1.3, eh / 2, C.sock);
    if (p.look > 0.05) { g.globalAlpha = p.look; ell(0.1, -1.5, 1.3, eh / 2, C.sock); g.globalAlpha = 1; }
    g.restore();
  }

  /* ---------- the other guests (AnimalView.swift, local units) ---------- */
  function beaver(t, slap) {
    around(30, 15, Math.sin(slap) * 0.35, () => ell(34, 14, 12, 4, C.beaverTail, -12));
    ell(18, 12, 13, 9, C.beaver); dot(7, 7, 6.5, C.beaver); dot(6, 1.5, 2, C.beaver); ell(2, 9, 3.5, 3, C.wood); box(0.5, 11, 3, 3.5, 0.8, C.white); dot(5, 5.5, 1.1, C.ink);
    box(11, 19, 4, 3.5, 1.5, C.beaverTail); box(23, 19, 4, 3.5, 1.5, C.beaverTail);
  }
  function squirrel(t) {
    around(14, 24, (-4 + 10 * wave(t, 1.4)) * Math.PI / 180, () => sp("M14 24c10-2 13-16 6-21-5-3-10 3-5 7", C.squirrel, 7));
    ell(9, 17, 5.5, 7.5, C.squirrel); dot(7, 8, 4.5, C.squirrel); fp("M6 4l1-5 3 4z", C.squirrel); dot(5, 7.5, 1, C.ink); ell(7, 18, 2.5, 4, "#e5c29f");
  }
  function deer(t) {
    const p = (t / 7) % 1, graze = p < 0.5 ? 0 : p < 0.62 ? smooth(0.5, 0.62, p) : p < 0.85 ? 1 : 1 - smooth(0.85, 1, p);
    [16, 24, 36, 43].forEach((x) => box(x, 44, 3, 20, 1.5, C.beaver));
    ell(30, 40, 18, 9, C.deer); dot(38, 36, 1.6, C.white); dot(30, 35, 1.4, C.white); dot(24, 38, 1.4, C.white); ell(48, 36, 3, 4, C.white);
    around(20, 38, (-52 * graze * Math.PI) / 180, () => {
      fp("M18 38l-6-20 8-2 6 18z", C.deer); ell(12, 16, 8, 5.5, C.deer); dot(5, 17, 1.6, C.ink); dot(11, 14, 1.1, C.ink);
      sp("M14 11c-2-8 2-12 6-14M17 4l6-3M12 10c-6-6-6-10-4-14M9 2l-5-2", C.boar, 2);
    });
  }
  function boar(t, ph) {
    [[18, 0], [40, Math.PI]].forEach(([x, o]) => around(x + 2, 24, Math.sin(ph + o) * 0.4, () => box(x, 24, 4, 9, 1.5, C.beaverTail)));
    ell(32, 16, 22, 12, C.boar); sp("M18 6l4-5 4 5M26 5l4-5 4 5", C.beaverTail, 2); fp("M14 8L0 14l2 8 14 2z", C.boar); box(-3, 14, 6, 7, 2, "#7a6250");
    sp("M5 21l-3 4", C.white, 2); dot(9, 12, 1.3, C.ink); fp("M14 6l2-6 3 6z", C.boar);
  }
  function toucan(t) {
    ell(12, 18, 8, 12, C.ink);
    around(9, 12, Math.sin(t * 1.7) * 0.12, () => { ell(9, 12, 5, 5, C.white); fp("M6 9c-8-2-14 1-16 5 6 1 12 0 16-1z", C.apricot); sp("M-10 14c4 1 10 1 16-1", "#e58b6b", 2); dot(9, 9, 1.4, C.ink); });
    sp("M14 30l-2 6M18 29l1 6", C.ink, 2);
  }
  function puma(t) {
    around(56, 20, (-6 + 16 * wave(t, 3)) * Math.PI / 180, () => sp("M56 20c14 0 18 10 12 18", C.puma, 4));
    ell(36, 16, 26, 8.5, C.puma); box(6, 18, 18, 5, 2.5, C.wood); dot(10, 8, 8, C.puma); fp("M5 2l1-5 4 4zM12 1l3-5 2 5z", C.puma); ell(5, 11, 4, 3, "#e9d7bf");
    const shut = t % 4.6 > 4.4; ell(7, 7, 1.1, shut ? 0.25 : 1.1, C.ink); ell(12, 7, 1.1, shut ? 0.25 : 1.1, C.ink);
  }
  function fishArt() {
    ell(0, 0, 9, 4, C.fish); fp("M8 0l7-5v10z", C.fish); dot(-5, -1, 1, C.ink); sp("M-2 -3.5q3 -3 6 0", C.apricot, 1.4);
  }
  function owl(t) { // 40 x 46
    fp("M6 46C2 34 2 18 5 10L3 1L13 7Q20 4 27 7L37 1L35 10C38 18 38 34 34 46Z", C.sage300); ell(20, 36, 10, 12, C.sage100);
    const cyc = t % 3.4, blink = cyc > 3.26 ? 1 - Math.abs(cyc - 3.33) / 0.07 : 0, look = Math.sin(t * 0.6);
    [13, 27].forEach((x) => { dot(x, 16, 7, C.white); dot(x + look * 2, 16, 3.2, C.ink); if (blink > 0) box(x - 7.2, 8.8, 14.4, 14.4 * blink, 0, C.sage300); });
    poly([[17.5, 21], [22.5, 21], [20, 26]], C.apricot);
  }
  function flyingBird(x, y, s, phase, color) {
    const lift = Math.sin(phase) * 9;
    g.beginPath(); g.moveTo(x - 15 * s, y - lift * s); g.quadraticCurveTo(x - 7 * s, y - (lift * 0.4 + 7) * s, x, y);
    g.quadraticCurveTo(x + 7 * s, y - (lift * 0.4 + 7) * s, x + 15 * s, y - lift * s);
    g.strokeStyle = color; g.lineWidth = 2.6 * s; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); ell(x, y + 0.6 * s, 3.2 * s, 2 * s, color);
  }

  /* ---------- canvas host: sizes itself, runs only while on screen ---------- */
  let paused = false;
  const hosts = [];
  const started = performance.now();
  const clock = () => (performance.now() - started) / 1000;
  function host(canvas, draw) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, raf = 0, on = false, frozen = 7.4;
    const paint = () => { if (!w || !h) return; g = ctx; if (!paused && !reduce) frozen = clock(); ctx.clearRect(0, 0, w, h); draw(reduce ? 7.4 : frozen, w, h, ctx); };
    const loop = () => { paint(); raf = on && !reduce && !paused ? requestAnimationFrame(loop) : 0; };
    const play = () => { if (on && !raf) raf = requestAnimationFrame(loop); };
    const size = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      w = r.width; h = r.height; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0); paint();
    };
    new ResizeObserver(size).observe(canvas);
    new IntersectionObserver((es) => { on = es[0].isIntersecting; play(); }, { rootMargin: "80px" }).observe(canvas);
    const api = { play, paint };
    hosts.push(api);
    return api;
  }

  /* ---------- hero: a few birds crossing the sky ---------- */
  const sky = document.getElementById("hero-birds");
  if (sky && !reduce) host(sky, (t, w, h) => {
    [[0, 0.2, 0.75, 0], [0.035, 0.165, 0.55, 1.3], [0.065, 0.225, 0.62, 2.2], [0.55, 0.12, 0.5, 0.7], [0.585, 0.15, 0.42, 3]].forEach(([off, y, s, ph]) => {
      const u = (t / 26 + 0.18 - off + 1) % 1;
      flyingBird(u * (w + 80) - 40, h * y + Math.sin(t * 0.9 + ph) * 8, s, t * 7 + ph, "rgba(36,67,61,.5)");
    });
  });

  /* ---------- skies: stars, moon, clouds behind the darker and golden sections ---------- */
  const rnd = (n) => { const v = Math.sin(n * 91.73 + 4.1) * 43758.5453; return v - Math.floor(v); };
  document.querySelectorAll("[data-sky]").forEach((c) => {
    const kind = c.dataset.sky;
    host(c, (t, w, h) => {
      const small = w < 720;
      if (kind === "night" || kind === "dusk") {
        const n = Math.round(Math.min(80, w / 18));
        for (let i = 0; i < n; i++) { g.globalAlpha = (kind === "night" ? 0.7 : 0.35) * (0.35 + 0.65 * wave(t, 2.4 + (i % 5) * 0.5, i)); dot(rnd(i) * w, rnd(i + 200) * h * 0.55, 0.7 + (i % 3) * 0.45, "#e9efe9"); }
        g.globalAlpha = 1;
        if (kind === "night") { const mx = w * (small ? 0.86 : 0.87), my = small ? 54 : 96, r = small ? 18 : 30; dot(mx, my, r, C.apricot); dot(mx + r * 0.55, my - r * 0.3, r * 0.94, c.dataset.bg); }
      } else {
        g.globalAlpha = 0.8;
        [[0.08, 0.12, 1], [0.5, 0.06, 0.7], [0.78, 0.2, 0.85]].forEach(([f, y, s]) => { const x = ((f * w + t * 7 * s) % (w + 180)) - 90, yy = Math.max(26, y * h), z = small ? s * 0.6 : s; ell(x, yy, 62 * z, 20 * z, C.white); dot(x - 20 * z, yy - 12 * z, 21 * z, C.white); dot(x + 16 * z, yy - 17 * z, 27 * z, C.white); });
        g.globalAlpha = 1;
        [[0, 0.2, 0.8], [34, 0.17, 0.62], [64, 0.23, 0.68], [96, 0.19, 0.55], [128, 0.25, 0.6]].forEach(([off, y, s], i) => {
          const x = ((t * 56 + w * 0.5 - off) % (w + 220)) - 60;
          flyingBird(x, y * h + Math.sin(t * 1.3 + i) * 7, s * (small ? 0.75 : 1), t * 8.5 + i * 1.1, "rgba(36,67,61,.7)");
        });
      }
    });
  });

  /* ---------- the land ---------- */
  const PAL = {
    day:    { far: "#c9d8cc", tree: "#8fab9a", mid: "#a7bfae", near: "#7f9e8d", blade: "#4e7466", leaf: "#4e7466", hi: "#6f9480", pine: "#355a52", water: "#c4dcdc", ripple: "#9fc0c4" },
    forest: { far: "#35574d", tree: "#2b4a42", mid: "#2f5047", near: "#1f3932", blade: "#6f9480", leaf: "#1a332c", hi: "#2c4c43", pine: "#142821", water: "#2f4f55", ripple: "#4d7278" },
    golden: { far: "#e3c3a0", tree: "#a9996f", mid: "#bcab7d", near: "#8f9063", blade: "#5f6b45", leaf: "#63704a", hi: "#8a8a5c", pine: "#4a5236", water: "#ecd6bd", ripple: "#d3ab93" },
    dusk:   { far: "#4f6f64", tree: "#2c4a41", mid: "#3a5a50", near: "#28463e", blade: "#6f9480", leaf: "#1f3a32", hi: "#315047", pine: "#172c26", water: "#36565c", ripple: "#59808a" },
    night:  { far: "#243a34", tree: "#1a2f29", mid: "#203a33", near: "#182c27", blade: "#385a50", leaf: "#132520", hi: "#1f382f", pine: "#0f1f1a", water: "#22393f", ripple: "#3f6168" },
  };

  function ridge(W, y, amp, shift, color, H) {
    g.beginPath(); g.moveTo(-20, y + Math.sin(shift) * amp);
    for (let x = -20; x <= W + 40; x += 18) g.lineTo(x, y + Math.sin(x / 190 + shift) * amp + Math.sin(x / 71 + shift * 2) * amp * 0.25);
    g.lineTo(W + 40, H + 20); g.lineTo(-20, H + 20); g.closePath(); fill(color);
  }
  function pine(x, y, h, color, sway) {
    around(x, y, sway, () => { box(x - h * 0.04, y - h * 0.2, h * 0.08, h * 0.22, 2, "#3b2c25"); [[0.34, 0.15, 0.7], [0.28, 0.4, 0.86], [0.2, 0.62, 1]].forEach(([wd, a, b]) => poly([[x - h * wd, y - h * a], [x, y - h * b], [x + h * wd, y - h * a]], color)); });
  }
  function leafy(x, y, r, color, hi, sway) {
    box(x - r * 0.14, y - r * 1.7, r * 0.28, r * 1.75, 4, "#3b2c25");
    around(x, y - r, sway, () => { dot(x - r * 0.7, y - r * 1.7, r * 0.72, color); dot(x + r * 0.7, y - r * 1.75, r * 0.72, color); dot(x, y - r * 2.3, r * 0.9, color); dot(x - r * 0.25, y - r * 2.55, r * 0.34, hi); });
  }

  /* Actors: (c, o) with c = { t, W, H, k, pal, put } and o from the land's recipe. x is a share of the width. */
  const ACTORS = {
    tree(c, o) { leafy(o.x * c.W, c.H * (o.y || 0.78), (o.s || 40) * c.k, c.pal.leaf, c.pal.hi, Math.sin(c.t * 0.9 + o.x * 9) * 0.014); },
    pine(c, o) { pine(o.x * c.W, c.H * (o.y || 0.76), (o.s || 150) * c.k, c.pal.pine, Math.sin(c.t * 0.7 + o.x * 7) * 0.01); },
    owl(c, o) {
      const x = o.x * c.W, y = c.H * (o.y || 0.5), k = c.k;
      leafy(x - 44 * k, c.H * 0.84, 40 * k, c.pal.leaf, c.pal.hi, 0);
      line([[x - 44 * k, y + 2], [x + 22 * k, y - 4]], "#3b2c25", 7 * k);
      c.put("owl", x, y - 4, 1.05, () => { g.translate(-20, -44); owl(c.t); });
    },
    toucan(c, o) {
      const x = o.x * c.W, y = c.H * (o.y || 0.52), k = c.k;
      leafy(x + 46 * k, c.H * 0.84, 36 * k, c.pal.leaf, c.pal.hi, 0);
      line([[x + 46 * k, y + 6], [x - 20 * k, y - 2]], "#3b2c25", 6 * k);
      c.put("toucan", x, y - 2 + Math.sin(c.t * 2.1), 1.4, () => { g.translate(-9, -35); toucan(c.t); });
    },
    deer(c, o) { c.put("deer", o.x * c.W, c.H * (o.y || 0.82), 1.4, () => { g.translate(-26, -64); deer(c.t + (o.d || 0)); }, o.flip); },
    puma(c, o) { const x = o.x * c.W, y = c.H * (o.y || 0.78); ell(x, y + 8 * c.k, 62 * c.k, 13 * c.k, c.pal.near); c.put("puma", x, y, 1.35, () => { g.translate(-34, -24); puma(c.t); }, o.flip); },
    boar(c, o) {
      const u = ((c.t + (o.d || 0)) / 30) % 1, x = c.W * (o.x + (o.r || 0.14) * (u < 0.5 ? u * 2 : 2 - u * 2));
      c.put("boar", x, c.H * (o.y || 0.84) - Math.abs(Math.sin(c.t * 6)) * 2.5, 1.2, () => { g.translate(-26, -33); boar(c.t, c.t * 12); }, u < 0.5);
    },
    squirrel(c, o) {
      const u = ((c.t + (o.d || 0)) / 14) % 1, go = u < 0.5, v = go ? u * 2 : 2 - u * 2, up = Math.abs(Math.sin(v * Math.PI * 9)) * (v > 0.03 && v < 0.97 ? 1 : 0);
      c.put("squirrel", c.W * (o.x + (o.r || 0.1) * v), c.H * (o.y || 0.9) - up * 22 * c.k, 1.35, () => { g.translate(-12, -26); squirrel(c.t); }, go);
    },
    river(c) {
      const { W, H, t, pal } = c;
      g.beginPath(); g.moveTo(-20, H * 0.7);
      for (let x = -20; x <= W + 40; x += 24) g.lineTo(x, H * 0.7 + Math.sin(x / 160) * 6);
      for (let x = W + 40; x >= -20; x -= 24) g.lineTo(x, H * 0.9 + Math.sin(x / 140 + 1) * 5);
      g.closePath(); fill(pal.water);
      for (let i = 0, n = Math.ceil(W / 90); i < n; i++) { const x = ((i * 90 + t * 16 + (i % 3) * 22) % (W + 60)) - 30, y = H * 0.74 + (i % 3) * H * 0.035; line([[x, y], [x + 18 + (i % 2) * 8, y]], pal.ripple, 2.2); }
    },
    fish(c, o) {
      const { t, W, H, k } = c, period = o.period || 5, p = ((t + (o.d || 0)) / period) % 1, x0 = W * o.x, y0 = H * 0.82;
      [[p, 0], [p - 0.17, 56]].forEach(([q, dx]) => { if (q >= 0 && q < 0.14) { g.globalAlpha = 1 - q / 0.14; g.beginPath(); g.ellipse(x0 + dx * k, y0, 6 + q * 160, 2 + q * 40, 0, 0, TAU); g.strokeStyle = C.white; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; } });
      if (p < 0.17) { const u = p / 0.17; at(x0 + 56 * u * k, y0 - Math.sin(u * Math.PI) * 64 * k, 1.4 * k, () => { g.rotate(((-55 + 110 * u) * Math.PI) / 180); g.scale(-1, 1); fishArt(); }); }
    },
    dam(c, o) {
      const x0 = c.W * o.x, y0 = c.H * 0.76, k = c.k;
      [[0, 22, 92, C.boar], [14, 11, 72, C.beaver], [8, 33, 80, C.beaver], [26, 1, 46, C.boar]].forEach(([x, y, wd, col]) => { box(x0 + x * k, y0 + y * k, wd * k, 12 * k, 6 * k, col); dot(x0 + (x + 6) * k, y0 + (y + 6) * k, 3.6 * k, C.wood); dot(x0 + (x + wd - 6) * k, y0 + (y + 6) * k, 3.6 * k, C.wood); });
    },
    beaver(c, o) {
      const cyc = (c.t + (o.d || 0)) / 8, u = cyc % 1, going = u < 0.5, legs = (going ? u : u - 0.5) * 2, n = 4;
      const jump = legs * (n + 1.2) < n ? Math.min(n - 0.0001, legs * (n + 1.2)) % 1 : 0;
      const done = Math.min(n, legs * (n + 1.2)), travel = (Math.floor(done) + smooth(0.12, 0.88, done % 1)) / n;
      const x = c.W * o.x + (going ? -travel : travel - 1) * 96 * c.k;
      const up = jump > 0.12 && jump < 0.88 ? Math.sin(((jump - 0.12) / 0.76) * Math.PI) : 0, squash = jump > 0 && up === 0 ? 0.14 : -0.1 * up;
      c.put(o.id || "beaver", x, c.H * (o.y || 0.88) - up * 46 * c.k, o.s || 1.4, () => { g.rotate((going ? 1 : -1) * Math.cos(clamp((jump - 0.12) / 0.76) * Math.PI) * (up ? 0.2 : 0)); g.scale(1 + squash, 1 - squash); g.translate(-22, -22); beaver(c.t, up ? 0 : c.t * 11); }, !going);
    },
    fox(c, o) { // trots in from the right, stops at o.x to look at you and blink, trots on
      const cycle = 19, a = (c.t + (o.d || 0)) % cycle, edge = 110 * c.k, walkA = 6.5, pause = 4.5;
      const stop = c.W * o.x, fx = a < walkA ? lerp(c.W + edge, stop, smooth(0, walkA, a)) : lerp(stop, -edge, smooth(walkA + pause, cycle, a));
      const walking = a < walkA ? 1 - smooth(walkA - 0.7, walkA, a) : smooth(walkA + pause, walkA + pause + 0.7, a), still = a - walkA;
      c.put("fox", fx, c.H * (o.y || 0.9), 1.5, () => foxDraw({ phase: ((c.W + edge - fx) / (26 * 1.5 * c.k)) * TAU, walk: walking, look: smooth(0.5, 1.1, still) * (1 - smooth(pause - 0.9, pause - 0.3, still)), blink: still > 2 && still < 2.16 ? 1 : 0, tail: c.t * 2.4 }));
    },
    stork(c, o) { // flies in, lands at o.x, stands, takes off
      const sc = (c.t + (o.d || 0)) % 22, flight = 5, until = 15.5, away = 5, home = c.W * o.x, ground = c.H * (o.y || 0.9);
      let pose, x, y;
      if (sc < flight) { const u = sc / flight; pose = storkPose(sc, flight); x = lerp(c.W + 120, home, 1 - Math.pow(1 - u, 1.7)); y = lerp(c.H * 0.12, ground, smooth(0, 1, u)); }
      else if (sc < until) { pose = storkPose(sc, flight); x = home; y = ground; }
      else { const u = clamp((sc - until) / away); if (u >= 1) return; pose = storkPose(flight * (1 - smooth(0, 0.35, u)) + 0.001, flight); const f = storkPose(sc, 1000), free = smooth(0.18, 0.4, u); pose.shoulder = lerp(pose.shoulder, f.shoulder, free); pose.wrist = lerp(pose.wrist, f.wrist, free); x = home - Math.pow(u, 1.8) * (home + 160); y = ground - Math.pow(u, 1.15) * c.H * 0.86; }
      c.put("stork", x, y, 1.7, () => storkDraw(pose), false, sc > flight + 1 && sc < until);
    },
    butterflies(c) {
      [[0.2, 0.62, C.apricot], [0.57, 0.7, "#e4dcea"], [0.84, 0.58, C.white]].forEach(([f, yy, col], i) => {
        const x = c.W * f + Math.sin(c.t * 0.7 + i * 2) * 60, y = c.H * yy + Math.sin(c.t * 1.9 + i) * 18, open = 0.25 + 0.75 * Math.abs(Math.sin(c.t * 9 + i));
        ell(x - 5 * open, y, 5.5 * open, 7, col, -22); ell(x + 5 * open, y, 5.5 * open, 7, col, 22); box(x - 1, y - 6, 2, 12, 1, C.ink);
      });
    },
    fireflies(c) {
      for (let i = 0, n = Math.min(30, Math.round(c.W / 40)); i < n; i++) {
        const x = rnd(i + 31) * c.W + Math.sin(c.t * 0.5 + i) * 26, y = c.H * (0.3 + rnd(i + 77) * 0.6) + Math.cos(c.t * 0.7 + i * 1.7) * 14, glow = wave(c.t, 1.6 + (i % 4) * 0.4, i);
        g.globalAlpha = glow * 0.28; dot(x, y, 7, "#f6d29e"); g.globalAlpha = glow; dot(x, y, 2.2, "#fbe6bd"); g.globalAlpha = 1;
      }
    },
  };

  /* Which animals live under which section (drawn back to front). "back" ones stand behind the middle hill's edge. */
  const LANDS = {
    hero:    { pal: "day", flowers: true, back: [["pine", { x: 0.31, s: 120, y: 0.66 }], ["tree", { x: 0.94, s: 42, y: 0.76 }]], front: [["squirrel", { x: 0.31, r: 0.1 }], ["butterflies"], ["fox", { x: 0.58, d: 3 }]] },
    film:    { pal: "forest", pines: true, back: [["deer", { x: 0.18, y: 0.8 }], ["owl", { x: 0.9, y: 0.46 }]], front: [["fireflies"]] },
    two:     { pal: "day", flowers: true, back: [["tree", { x: 0.05, s: 40 }], ["pine", { x: 0.93, s: 130 }]], front: [["river"], ["fish", { x: 0.34 }], ["fish", { x: 0.66, d: 2.4, period: 6 }], ["stork", { x: 0.2 }], ["butterflies"]] },
    beavers: { pal: "day", flowers: true, back: [["pine", { x: 0.06, s: 140 }], ["pine", { x: 0.12, s: 96 }], ["tree", { x: 0.93, s: 44 }]], front: [["river"], ["fish", { x: 0.2, period: 5.6 }], ["dam", { x: 0.68 }], ["beaver", { x: 0.55, id: "beaver0" }], ["beaver", { x: 0.9, d: 1.9, s: 1.15, id: "beaver1" }]] },
    golden:  { pal: "golden", flowers: true, back: [["tree", { x: 0.08, s: 46 }], ["pine", { x: 0.9, s: 140 }]], front: [["stork", { x: 0.7, d: 9 }], ["squirrel", { x: 0.14, d: 4 }], ["butterflies"]] },
    forest:  { pal: "golden", pines: true, flowers: true, tall: true, back: [["owl", { x: 0.13, y: 0.38 }], ["toucan", { x: 0.82, y: 0.4 }], ["deer", { x: 0.3, y: 0.665 }], ["puma", { x: 0.63, y: 0.64 }], ["boar", { x: 0.4, y: 0.65, r: 0.12 }]], front: [["river"], ["fish", { x: 0.5 }], ["dam", { x: 0.74 }], ["beaver", { x: 0.72, id: "beaver0", y: 0.89 }], ["squirrel", { x: 0.04 }], ["fox", { x: 0.52, d: 5 }], ["stork", { x: 0.24 }]] },
    dusk:    { pal: "dusk", pines: true, back: [["deer", { x: 0.78, y: 0.76, d: 3 }], ["tree", { x: 0.07, s: 42 }]], front: [["fireflies"], ["fox", { x: 0.3, d: 9 }]] },
    evening: { pal: "dusk", pines: true, back: [["boar", { x: 0.12, r: 0.18 }], ["tree", { x: 0.92, s: 40 }]], front: [["river"], ["dam", { x: 0.62 }], ["beaver", { x: 0.6, d: 3, id: "beaver0" }], ["fish", { x: 0.28 }], ["fireflies"]] },
    night:   { pal: "night", pines: true, back: [["owl", { x: 0.12, y: 0.42 }], ["puma", { x: 0.8, y: 0.76 }]], front: [["fireflies"]] },
    last:    { pal: "night", pines: true, back: [["owl", { x: 0.86, y: 0.4 }], ["deer", { x: 0.16, y: 0.8, d: 2 }]], front: [["fireflies"], ["stork", { x: 0.68, d: 6 }]] },
  };

  document.querySelectorAll("[data-land]").forEach((el) => {
    const def = LANDS[el.dataset.land];
    const canvas = document.createElement("canvas");
    el.prepend(canvas);
    const hops = {};
    let spots = [];
    const pal = PAL[def.pal];
    const api = host(canvas, (t, W, H) => {
      // --next is read on each paint so media queries (the film band is desktop only) stay in charge
      const next = getComputedStyle(el).getPropertyValue("--next").trim() || "#edf0eb";
      const k = clamp(W / 1000, 0.62, 1) * clamp(H / (def.tall ? 340 : 240), 0.8, 1.36);
      spots = [];
      const c = { t, W, H, k, pal, put(name, x, y, s, fn, flip, canHop = true) {
        const age = t - (hops[name] ?? -9), dy = canHop && age >= 0 && age < 0.7 ? -Math.sin((age / 0.7) * Math.PI) * 28 * k : 0;
        spots.push([name, x, y - 24 * k, 46 * k]); at(x, y + dy, s * k, fn, flip);
      } };
      ridge(W, H * (def.tall ? 0.34 : 0.46), H * 0.05, 0.6, pal.far, H);
      const step = def.pines ? 62 : 150;
      for (let i = 0, n = Math.ceil(W / step); i < n; i++) pine(i * step + ((i * 37) % 31), H * (def.tall ? 0.47 : 0.58) + ((i * 53) % 18), (44 + ((i * 29) % 40)) * k, pal.tree, Math.sin(t * 0.8 + i) * 0.008);
      ridge(W, H * (def.tall ? 0.55 : 0.64), H * 0.04, 2.1, pal.mid, H);
      (def.back || []).forEach(([name, o]) => ACTORS[name](c, o || {}));
      ridge(W, H * (def.tall ? 0.79 : 0.8), H * 0.025, 4.2, pal.near, H);
      (def.front || []).forEach(([name, o]) => { if (name === "river" || name === "dam") ACTORS[name](c, o || {}); });
      (def.front || []).forEach(([name, o]) => { if (name !== "river" && name !== "dam") ACTORS[name](c, o || {}); });
      // the front ridge is the next section's sky: the two flow into each other
      ridge(W, H * 0.945, H * 0.014, 1.2, next, H);
      for (let i = 0, n = Math.ceil(W / 28); i < n; i++) { const x = i * 28 + (i * 17) % 13, y = H * 0.945 + Math.sin(x / 190 + 1.2) * H * 0.014 + 3, s = Math.sin(t * 1.8 + x / 60) * 3; line([[x, y], [x - 3 + s, y - 12 * k]], pal.blade, 2); line([[x + 4, y], [x + 7 + s, y - 9 * k]], pal.blade, 2); }
      if (def.flowers) for (let i = 0, n = Math.ceil(W / 74); i < n; i++) { const x = i * 74 + (i * 31) % 44, y = H * 0.9 + ((i * 23) % 12), s = Math.sin(t * 1.5 + i) * 2.5; line([[x, y + 14], [x + s, y]], pal.blade, 2); dot(x + s, y, 4.2 * k, i % 3 ? C.white : C.apricot); }
    });
    // taps: the strip sits behind the content, so only uncovered ground is clickable
    canvas.addEventListener("click", (e) => {
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const near = spots.map((s) => [s[0], Math.hypot(s[1] - x, s[2] - y), s[3]]).filter((s) => s[1] < s[2]).sort((a, b) => a[1] - b[1])[0];
      if (near) { hops[near[0]] = clock(); api.play(); }
    });
  });

  /* ---------- pause (anything that moves for more than a few seconds can be stopped) ---------- */
  const toggle = document.querySelector(".motion-toggle");
  if (toggle) {
    if (reduce) toggle.hidden = true;
    toggle.addEventListener("click", () => {
      paused = !paused;
      toggle.textContent = paused ? "Play animations" : "Pause animations";
      toggle.setAttribute("aria-pressed", String(paused));
      if (!paused) hosts.forEach((h) => h.play());
    });
  }
})();
