/*!
 * night-curtains.js - haphazard hanging curtains with failing fairy lights.
 * Filthy, torn cloth and burgundy bulbs.
 * No dependencies. Draws on one transparent canvas, so your page shows through.
 *
 *   const curtains = NightCurtains.mount(element, { options });
 *   curtains.destroy();   // call on unmount
 */
(function (root) {
  'use strict';

  var DEFAULTS = {
    seed: 13,          // change for a different arrangement
    clear: 700,        // px kept clear in the centre for your heading
    drop: 1,           // curtain length multiplier
    middle: 170,       // px the curtains hang above your heading
    rags: 1,           // how many long torn strips hang down
    dirt: 1,           // 0 = clean, 1.5 = filthy
    sway: 1,           // 0 = still, 2 = draughty
    flicker: 1,        // 0 = steady, 2 = very faulty
    glow: 1,           // light brightness
    bulbGap: 34,       // px between bulbs
    bone: [182, 166, 136],
    coal: [42, 38, 41],
    crimson: [92, 16, 26],
    gold: [158, 124, 70],
    light: [158, 10, 34],     // bulb glow
    core: [178, 26, 44],    // bulb centre
    wash: [132, 44, 54]       // light falling on the cloth
  };
  var TAU = Math.PI * 2, SHADES = 18, ROWS = 14;

  function rng(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rgba(c, k, a) {
    return 'rgba(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ',' + a + ')';
  }

  function mount(host, options) {
    var o = Object.assign({}, DEFAULTS, options || {});
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block';
    host.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, back = [], front = [], strings = [], sprite, wash, grime, R;
    var raf = 0, last = 0, time = 40, visible = true, dead = false, quality = 1.75, slow = 0, seen = 0;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ---------- arrangement ---------- */

    function curtain(x, w, len, layer, kind, tone) {
      var c = {
        x: x, w: w, len: len, layer: layer, kind: kind,
        y: -26 + R() * 30, tilt: (R() - 0.5) * 46,
        hooks: Math.max(2, Math.round(w / 46)), sag: 5 + R() * 9,
        slipSide: R() < 0.5 ? 0 : 1, slipAt: 0.45 + R() * 0.25,
        slip: R() < 0.55 ? (40 + R() * 90) * clamp((len - 50) / 170, 0, 1) : 0,           // came off its rail
        tie: R() < 0.35 && kind !== 'rag' && len > 240 ? 0.4 + R() * 0.2 : 0,          // knotted at the waist
        tieShift: (R() - 0.5) * w * 0.35,
        flare: 1.02 + R() * 0.22, lean: (R() - 0.5) * 34,
        folds: Math.max(2, w / (24 + R() * 14)), foldAmp: 3 + R() * 3,
        f1: R() * TAU, f2: R() * TAU, irr: 0.7 + R() * 0.9,
        rate: 0.32 + R() * 0.26, p1: R() * TAU, p2: R() * TAU,
        amp: (7 + R() * 8) * (kind === 'gauze' ? 1.6 : 1) * clamp(len / 300, 0.25, 1.2),
        stripes: Math.max(3, Math.round(w / 17)), torn: kind === 'gauze' || kind === 'rag' || R() < 0.8
      };
      c.n = Math.max(kind === 'rag' ? 5 : 14, Math.round(w / 4.2));
      c.hem = [];
      var i, j;
      if (kind === 'rag') {                              // one strip, ripped to a point
        var tip = 0.25 + R() * 0.5;
        for (i = 0; i <= c.n; i++) c.hem.push(1 - Math.abs(i / c.n - tip) * (0.16 + R() * 0.16));
      } else if (c.torn) {                               // split into ribbons of uneven length
        while (c.hem.length <= c.n) {
          var m = 2 + Math.floor(R() * 7), L = R() < 0.24 ? 0.5 + R() * 0.25 : 0.8 + R() * 0.42, q = R();
          for (j = 0; j <= m; j++) c.hem.push(L - Math.abs(j / m - q) * (0.06 + R() * 0.12) - R() * 0.03);
          if (R() < 0.6) c.hem.push(L * (0.45 + R() * 0.35));  // rip running upwards
        }
      } else {
        for (i = 0; i <= c.n; i++) c.hem.push(1 + (R() - 0.5) * 0.02);
      }
      c.hem.length = c.n + 1;
      c.reach = Math.max.apply(null, c.hem);
      c.stains = []; c.drips = []; c.holes = [];
      var area = w * len / 9000, rag = kind === 'rag';
      for (i = 0; i < (rag ? 2 : 2 + area * 2.2); i++) {
        c.stains.push({ u: R(), v: 0.08 + R() * 0.9, w: (rag ? 16 : 34) + R() * (rag ? 20 : 62), h: 40 + R() * 90, a: 0.35 + R() * 0.45, k: R() < 0.35 ? 1 : 0 });
      }
      for (i = 0; i < (rag ? 1 : w / 15); i++) {
        c.drips.push({ i: Math.floor(R() * c.n), v0: R() * 0.35, v1: 0.45 + R() * 0.55, w: 1 + R() * 3, a: 0.2 + R() * 0.35 });
      }
      if (!rag && layer) for (i = 0; i < Math.min(5, area * 1.1); i++) {
        c.holes.push({ i: 2 + Math.floor(R() * (c.n - 4)), v: 0.3 + R() * 0.5, w: 3 + R() * 7, h: 7 + R() * 20, p: R() * TAU });
      }
      // Gradients are made once per layout, not per frame.
      var dim = tone || (layer ? 1 : 0.46), a = kind === 'gauze' ? 0.5 : 1;
      var top = len < 260 ? 0.55 : 0.32;                 // short ones must read right up to the ceiling
      var y0 = Math.min(c.y, 0), y1 = c.y + len * c.reach + c.slip * 0.6;
      function ramp(col) {
        var out = [];
        for (var s = 0; s < SHADES; s++) {
          var k = dim * (0.13 + 0.87 * Math.pow(s / (SHADES - 1), 1.5));
          var g = ctx.createLinearGradient(0, y0, 0, y1);
          g.addColorStop(0, rgba(col, k * top, a));
          g.addColorStop(0.32, rgba(col, k * 0.86, a));
          g.addColorStop(0.66, rgba([col[0], col[1] * 0.92, col[2] * 0.82], k * 0.7, a));
          g.addColorStop(1, rgba([col[0], col[1] * 0.8, col[2] * 0.62], k * 0.34, a * (kind === 'gauze' ? 0.5 : 1)));
          out.push(g);
        }
        return out;
      }
      c.a = ramp(kind === 'velvet' ? o.crimson : kind === 'coal' || kind === 'gauze' ? o.coal.map(function (v) { return v * 1.9; }) : o.coal);
      if (rag) c.a = ramp(o.bone.map(function (v) { return v * (0.45 + (x * 7 % 10) / 22); }));
      c.b = kind === 'stripe' ? ramp(o.bone) : c.a;
      return c;
    }

    function layout() {
      R = rng(o.seed);
      back = []; front = []; strings = [];
      var clear = Math.min(o.clear, W * 0.8), half = W / 2, small = W < 720;
      function dropAt(x) {                              // short in the middle, long at the edges
        var d = Math.abs(x - half) - clear / 2, side = Math.max(1, half - clear / 2);
        var k = clamp(d / side, 0, 1);
        var m = o.middle;
        return m + Math.pow(k, 0.8) * Math.max(0, H * 0.82 - m);
      }
      if (small) { layoutSmall(half); return; }
      var x, w, l, kinds = ['stripe', 'coal', 'stripe', 'gauze', 'stripe', 'velvet', 'coal'], i = 0;
      for (x = -40; x < W + 40;) {
        w = 95 + R() * 90;
        l = dropAt(x + w / 2) * (0.72 + R() * 0.5) * o.drop;
        back.push(curtain(x + w / 2, w * 1.1, l, 0, R() < 0.5 ? 'stripe' : 'coal'));
        x += w * 0.92;
      }
      for (x = -30; x < W + 20; i++) {
        w = 78 + R() * 92;
        l = dropAt(x + w / 2) * (0.55 + R() * 0.5) * o.drop;
        front.push(curtain(x + w / 2, w, l, 1, kinds[i % kinds.length]));
        x += w * (0.8 + R() * 0.75);
      }
      // Long torn strips everywhere. Those behind the heading are kept faint.
      for (x = 10; x < W;) {
        var off = Math.abs(x - half) - clear / 2, open = off < 0;
        var far = R() < (open ? 0.42 : 0.6);
        l = (far ? H * (0.55 + R() * 0.42) : dropAt(x) * (0.8 + R() * 0.45)) * o.drop;
        w = 9 + R() * 20;
        var behind = open && l > o.middle * 1.1;
        (behind || R() < 0.45 ? back : front).push(curtain(x, w, l, behind ? 0 : 1, R() < 0.2 ? 'gauze' : 'rag', behind ? 0.3 : 0.75));
        x += 34 + R() * 78 / Math.max(0.1, o.rags);
      }
      if (!o.rags) back = back.filter(function (c) { return c.kind !== 'rag'; });
      // Light strings: slack, uneven, and lower towards the edges.
      var rows = 3;
      for (var r = 0; r < rows; r++) {
        x = -30 - R() * 80;
        var y = 6 + R() * 26;
        while (x < W + 30) {
          var span = 210 + R() * 230, nx = x + span, mid = x + span / 2;
          var ny = 4 + R() * 60;
          var sag = Math.min(24 + R() * 0.55 * dropAt(mid) * (0.5 + r * 0.32), dropAt(mid) * 0.62);
          addString(x, y, nx, ny, sag, r);
          x = nx; y = ny;
        }
      }
    }

    /* Phones: a few big, bright curtains instead of many thin ones. */
    function layoutSmall(half) {
      var m = o.middle * 1.2 * o.drop, x, w, i, c;
      function add(list, x, w, len, layer, kind, tone, set) {
        c = curtain(x, w, len, layer, kind, tone);
        list.push(Object.assign(c, set || {}));
      }
      for (x = -20; x < W + 40; x += w * 0.8) {          // dark cloth behind, so there are no gaps
        w = 100 + R() * 50;
        add(back, x + w / 2, w * 1.1, m * (0.8 + R() * 0.35), 0, 'coal', 0.6);
      }
      var gap = 58 / Math.max(0.1, o.rags);
      if (o.rags) for (x = 34 + R() * 20; x < W - 20; x += gap + R() * 46) {
        var mid = Math.abs(x - half) < W * 0.36, far = R() < 0.6;
        add(back, x, 15 + R() * 13, (far ? H * (0.6 + R() * 0.3) : m * (1.1 + R() * 0.4)) * o.drop, 0, 'rag', mid && far ? 0.42 : 0.95);
      }
      // Heavy drapes down both sides, running off the edge of the screen.
      var side = clamp(W * 0.34, 120, 190);
      add(front, side * 0.13, side, H * 0.86 * o.drop, 1, 'stripe', 1.3, { slip: 0, lean: -8, tie: 0.52, tieShift: -side * 0.16 });
      add(front, W + side * 0.05, side, H * 0.78 * o.drop, 1, 'velvet', 1.45, { slip: 0, lean: 8, tie: 0 });
      // Ragged swags across the top.
      var kinds = ['stripe', 'velvet', 'stripe', 'coal'], start = side * 0.42, n = Math.max(3, Math.round((W - side) / 105));
      for (i = 0; i < n; i++) {
        w = (W - side * 0.8) / n;
        add(front, start + w * (i + 0.5), w * (1.2 + R() * 0.3), m * (0.72 + R() * 0.38), 1, kinds[(i + 1) % 4], 1.3);
      }
      var y = 34;
      for (i = 0; i < 3; i++) {                          // three deep swoops of light
        var a = i === 1 ? -10 : -30, b = i === 1 ? W * 0.62 : i ? W * 0.55 : W + 30, a2 = i === 2 ? W * 0.5 : a;
        addString(a2, y + R() * 30, i === 2 ? W + 20 : b, 26 + R() * 50, m * (0.38 + i * 0.12), 1);
      }
      strings.forEach(function (s) { s.bulbs.forEach(function (b) { b.size *= 1.45; b.big = 1.5; b.base = Math.max(b.base, 0.75); }); });
    }

    function addString(x0, y0, x1, y1, sag, r) {
      var s = { x0: x0, y0: y0, x1: x1, y1: y1, sag: sag, skew: 0.8 + R() * 0.5, p: R() * TAU, rate: 0.35 + R() * 0.25,
                front: r !== 0, brown: 0, brownT: 4 + R() * 16, bulbs: [] };
      var n = Math.max(3, Math.round(Math.hypot(x1 - x0, sag * 1.6) / o.bulbGap));
      for (var i = 1; i < n; i++) {
        s.bulbs.push({
          u: clamp((i + (R() - 0.5) * 0.5) / n, 0.02, 0.98), hang: 4 + R() * 5,
          base: 0.55 + R() * 0.45, dead: R() < 0.1, v: 0.7, to: 0.7, ease: 3,
          next: R() * 4, steps: 0, p: R() * TAU, faulty: R() < 0.35, size: 1.5 + R() * 0.9
        });
      }
      strings.push(s);
    }

    /* ---------- flicker ----------
       Every change is eased and at least 0.35s apart, so nothing strobes. */

    function flicker(dt) {
      strings.forEach(function (s) {
        s.brownT -= dt * o.flicker;
        if (s.brownT < 0) {
          s.browning = !s.browning;
          s.brownT = s.browning ? 0.6 + Math.random() * 1.6 : 7 + Math.random() * 20;
        }
        s.brown += ((s.browning ? 0.78 : 0) - s.brown) * Math.min(1, dt * 3.2);
        s.bulbs.forEach(function (b) {
          if (b.dead) { b.v = 0; return; }
          b.next -= dt * o.flicker;
          if (b.next < 0) {
            if (b.steps > 0) {                           // stutter
              b.steps--;
              b.to = b.steps % 2 ? 0.12 + Math.random() * 0.2 : b.base;
              b.ease = 9; b.next = 0.35 + Math.random() * 0.35;
            } else {
              var q = Math.random() * (b.faulty ? 1 : 1.9);
              if (q < 0.2) { b.to = 0.03; b.ease = 5; b.next = 1.2 + Math.random() * 3.5; }   // goes out
              else if (q < 0.5) { b.steps = 2 + 2 * Math.floor(Math.random() * 2); b.next = 0.1; }
              else { b.to = b.base * (0.6 + Math.random() * 0.4); b.ease = 1.6; b.next = 1.5 + Math.random() * 5; }
            }
          }
          b.v += (b.to - b.v) * Math.min(1, dt * b.ease);
        });
      });
    }

    /* ---------- drawing ---------- */

    function gust(x, t) { return Math.sin(t * 0.21 - x * 0.0016) * Math.sin(t * 0.083 + 1.3); }

    function topY(c, u) {
      var d = c.slipSide ? u : 1 - u;
      var y = c.y + c.tilt * (u - 0.5) + c.sag * Math.abs(Math.sin(Math.PI * u * c.hooks));
      if (c.slip && d > c.slipAt) y += c.slip * Math.pow((d - c.slipAt) / (1 - c.slipAt), 1.35);
      return y;
    }

    function drawCurtain(c, t) {
      var n = c.n, px = [], py = [], i, r, u, ox = 0, oy = 0;
      var wind = c.amp * o.sway, g = gust(c.x, t) * 1.3;
      function place(i, v) {
        var bend = Math.pow(v, 1.6);
        var swayX = wind * bend * (Math.sin(t * c.rate + c.p1 - v * 1.3) + g);
        var wide = 0.9 + (c.flare - 0.9) * v, shift = c.lean * v;
        if (c.tie) {
          var dd = (v - c.tie) / 0.16, pinch = Math.exp(-dd * dd);
          wide *= 1 - 0.62 * pinch;
          shift += c.tieShift * Math.exp(-dd * dd * 0.35);
        }
          var u = i / n, ph = u * c.folds * TAU + c.f1 + Math.sin(u * 5 + c.f2) * c.irr;
          var ripple = wind * 0.22 * bend * Math.sin(t * c.rate * 2.1 + u * 4 + c.p2 - v * 2.4);
          if (c.kind === 'rag') shift += Math.sin(v * 4.6 + c.f2) * (5 + c.irr * 7) * v;  // limp, not straight
          ox = c.x + c.w * (u - 0.5) * wide + Math.sin(ph) * c.foldAmp * (0.35 + 0.65 * v) + swayX + shift + ripple;
          oy = topY(c, u) + c.len * v + Math.cos(ph) * 2.4 * v - Math.abs(swayX) * 0.05;
      }
      for (r = 0; r <= ROWS; r++) for (i = 0; i <= n; i++) {
        place(i, Math.min(r / ROWS * c.reach, c.hem[i]));
        px.push(ox); py.push(oy);
      }
      var row = n + 1, end = ROWS * row;

      // cords going up into the dark
      ctx.strokeStyle = 'rgba(70,62,54,' + (c.layer ? 0.55 : 0.25) + ')';
      ctx.lineWidth = 1; ctx.beginPath();
      for (i = 0; i <= c.hooks; i++) {
        var k = Math.round(i / c.hooks * n), far = (c.slipSide ? k / n : 1 - k / n) > c.slipAt;
        if (c.slip && far && i % 2) continue;            // this hook has given way
        if (py[k] > 0) { ctx.moveTo(px[k], py[k]); ctx.lineTo(px[k] + (c.x - px[k]) * 0.05, -2); }
      }
      ctx.stroke();

      for (i = 0; i < n; i++) {
        u = (i + 0.5) / n;
        var p = u * c.folds * TAU + c.f1 + Math.sin(u * 5 + c.f2) * c.irr;
        var lit = 0.5 + 0.38 * Math.cos(p + 0.5 + 0.35 * o.sway * Math.sin(t * c.rate + u * 3 + c.p2)) + 0.12 * Math.sin(p * 2.3 + c.f2);
        var ramp = Math.floor(u * c.stripes) % 2 ? c.b : c.a;
        ctx.fillStyle = ramp[clamp(Math.round(lit * (SHADES - 1)), 0, SHADES - 1)];
        var lap = c.kind === 'gauze' ? 0.25 : 0.8;
        ctx.beginPath();
        ctx.moveTo(px[i], py[i]);
        for (r = 1; r <= ROWS; r++) ctx.lineTo(px[r * row + i], py[r * row + i]);
        for (r = ROWS; r >= 0; r--) ctx.lineTo(px[r * row + i + 1] + lap, py[r * row + i + 1]);
        ctx.fill();
      }

      // Grime: blotches, runs of old water, moth holes.
      var dirt = o.dirt * (c.kind === 'gauze' ? 0.5 : 1);
      if (dirt) {
        ctx.globalCompositeOperation = 'source-atop';
        c.stains.forEach(function (d) {
          var k = Math.round(d.u * n);
          place(k, Math.min(d.v, c.hem[k]));
          ctx.globalAlpha = clamp(d.a * dirt, 0, 0.9);
          ctx.drawImage(grime[d.k], ox - d.w / 2, oy - d.h / 2, d.w, d.h);
        });
        ctx.globalAlpha = 1;
        c.drips.forEach(function (d) {
          ctx.strokeStyle = 'rgba(22,13,8,' + clamp(d.a * dirt, 0, 0.9) + ')'; ctx.lineWidth = d.w; ctx.beginPath();
          for (var k = 0; k <= 6; k++) {
            place(d.i, Math.min(d.v0 + (d.v1 - d.v0) * k / 6, c.hem[d.i]));
            ctx[k ? 'lineTo' : 'moveTo'](ox, oy);
          }
          ctx.stroke();
        });
        ctx.globalCompositeOperation = 'source-over';
      }
      c.holes.forEach(function (h) {
        if (h.v > c.hem[h.i] - 0.12) return;
        place(h.i, h.v);
        ctx.beginPath();
        for (var k = 0; k < 9; k++) {
          var ang = k / 9 * TAU, rr = 0.8 + 0.13 * Math.sin(k * 1.4 + h.p) + 0.1 * Math.sin(k * 4.2 + h.p * 2);
          ctx[k ? 'lineTo' : 'moveTo'](ox + Math.cos(ang) * h.w * rr, oy + Math.sin(ang) * h.h * rr);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgb(7,6,9)'; ctx.fill();
        ctx.strokeStyle = rgba(o.bone, 0.45, 0.35); ctx.lineWidth = 0.8; ctx.stroke();
        ctx.beginPath();                                 // threads still crossing the hole
        ctx.moveTo(ox - h.w * 0.6, oy - h.h * 0.2); ctx.lineTo(ox + h.w * 0.7, oy + h.h * 0.1);
        ctx.moveTo(ox + h.w * 0.1, oy - h.h * 0.8); ctx.lineTo(ox - h.w * 0.1, oy + h.h * 0.7);
        ctx.stroke();
      });

      if (c.kind !== 'gauze') {
        var ga = c.layer ? 0.5 : 0.18;
        if (!c.torn) {                                   // tarnished hem and tassels
          ctx.strokeStyle = rgba(o.gold, 0.8, ga); ctx.lineWidth = 1.6; ctx.beginPath();
          for (i = 0; i <= n; i++) ctx[i ? 'lineTo' : 'moveTo'](px[end + i], py[end + i] - 5);
          ctx.stroke();
          ctx.lineWidth = 1; ctx.beginPath();
          for (i = 0; i <= n; i += 2) { ctx.moveTo(px[end + i], py[end + i] - 3); ctx.lineTo(px[end + i], py[end + i] + 5); }
          ctx.stroke();
        } else {                                         // loose threads
          ctx.strokeStyle = rgba(o.bone, 0.5, ga * 0.5); ctx.lineWidth = 0.7; ctx.beginPath();
          for (i = 1; i < n; i += 4) {
            ctx.moveTo(px[end + i], py[end + i] - 2);
            ctx.quadraticCurveTo(px[end + i] + 3, py[end + i] + 6, px[end + i] + Math.sin(i * 7) * 5, py[end + i] + 9 + (i * 5) % 13);
          }
          ctx.stroke();
        }
        if (c.tie) {                                     // knotted cord
          r = Math.round(c.tie * ROWS) * row;
          ctx.strokeStyle = rgba(o.gold, 0.85, ga * 1.3); ctx.lineWidth = 3; ctx.beginPath();
          ctx.moveTo(px[r], py[r]);
          ctx.quadraticCurveTo((px[r] + px[r + n]) / 2, (py[r] + py[r + n]) / 2 + 7, px[r + n], py[r + n]);
          ctx.stroke();
        }
      }
    }

    function drawString(s, t) {
      var sway = o.sway * (Math.sin(t * s.rate + s.p) * 5 + gust(s.x0, t) * 6);
      function at(u) {
        var b = 4 * u * (1 - u);
        return [s.x0 + (s.x1 - s.x0) * u + sway * b, s.y0 + (s.y1 - s.y0) * u + s.sag * Math.pow(b, s.skew)];
      }
      var i, p;
      ctx.strokeStyle = 'rgba(58,50,42,.85)'; ctx.lineWidth = 1.1; ctx.beginPath();
      for (i = 0; i <= 28; i++) { p = at(i / 28); ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }
      ctx.stroke();
      s.bulbs.forEach(function (b) {
        p = at(b.u);
        var x = p[0] + Math.sin(t * 0.9 + b.p) * 0.8 * o.sway, y = p[1] + b.hang;
        var hum = 1 + 0.05 * Math.sin(t * 5 + b.p) * o.flicker;
        var v = clamp(b.v * (1 - s.brown) * hum, 0, 1);
        ctx.strokeStyle = 'rgba(58,50,42,.85)'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = 'rgb(58,24,28)'; ctx.beginPath(); ctx.arc(x, y, b.size, 0, TAU); ctx.fill();
        if (v < 0.02) return;
        // Colour-dodge lights the cloth itself, then a small additive halo and core.
        ctx.globalCompositeOperation = 'color-dodge';
        ctx.globalAlpha = clamp((0.24 + 0.18 * clamp((Math.abs(x - W / 2) - Math.min(o.clear, W * 0.8) / 2 + 40) / 110, 0, 1)) * v * o.glow, 0, 1);  // a little less over the open centre
        ctx.drawImage(wash, x - 85, y - 70, 170, 170);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(0.62 * v * o.glow, 0, 1);
        var hr = 17 * (b.big || 1);
        ctx.drawImage(sprite, x - hr, y - hr, hr * 2, hr * 2);
        ctx.globalAlpha = clamp(v * 1.15, 0, 1);
        ctx.fillStyle = rgba(o.core, 1, 1); ctx.beginPath(); ctx.arc(x, y, b.size, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      });
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      back.forEach(function (c) { drawCurtain(c, t); });
      strings.forEach(function (s) { if (!s.front) drawString(s, t); });
      front.forEach(function (c) { drawCurtain(c, t); });
      strings.forEach(function (s) { if (s.front) drawString(s, t); });
    }

    /* ---------- running ---------- */

    function frame(now) {
      raf = 0;
      if (dead || !visible || still.matches) return;
      raf = requestAnimationFrame(frame);
      var dt = (now - last) / 1000;
      if (dt < 0.03) return;                             // about 30fps is plenty for slow cloth
      last = now;
      // Struggling device: drop canvas resolution, at most twice.
      if (++seen > 10) slow += dt > 0.055 && dt < 0.5 ? 1 : 0;
      if (seen === 50) {
        if (slow > 24 && quality > 0.7) { quality = quality > 1 ? 1 : 0.7; W = 0; resize(true); }
        seen = slow = 0;
      }
      dt = Math.min(dt, 0.1); time += dt;
      flicker(dt); draw(time);
    }
    function start() {
      if (dead) return;
      if (still.matches) { draw(time); return; }
      if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function resize(keep) {
      var w = host.clientWidth, h = host.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      var ratio = Math.min(window.devicePixelRatio || 1, quality);
      W = w; H = h;
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (keep !== true) layout();
      draw(time);
    }

    function glowSprite(col) {
      var c = document.createElement('canvas'); c.width = c.height = 128;
      var g = c.getContext('2d'), rad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      rad.addColorStop(0, rgba(col, 1, 1)); rad.addColorStop(0.25, rgba(col, 1, 0.42));
      rad.addColorStop(0.6, rgba(col, 0.9, 0.1)); rad.addColorStop(1, rgba(col, 0.8, 0));
      g.fillStyle = rad; g.fillRect(0, 0, 128, 128);
      return c;
    }
    sprite = glowSprite(o.light); wash = glowSprite(o.wash);
    var gr = rng(5);
    grime = [[24, 14, 8], [36, 25, 12]].map(function (col) {   // soot, and old damp
      var c = document.createElement('canvas'); c.width = c.height = 96;
      var g = c.getContext('2d');
      for (var i = 0; i < 34; i++) {
        var a = gr() * TAU, d = Math.sqrt(gr()) * 30, rad = 4 + gr() * 15, x = 48 + Math.cos(a) * d, y = 48 + Math.sin(a) * d;
        var f = g.createRadialGradient(x, y, 0, x, y, rad);
        f.addColorStop(0, rgba(col, 1, 0.34)); f.addColorStop(0.7, rgba(col, 1, 0.2)); f.addColorStop(1, rgba(col, 1, 0));
        g.fillStyle = f; g.fillRect(0, 0, 96, 96);
      }
      return c;
    });

    var ro = new ResizeObserver(function () { resize(); }); ro.observe(host);
    var io = new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; start(); });
    io.observe(host);
    if (still.addEventListener) still.addEventListener('change', start);
    resize(); start();

    return {
      destroy: function () {
        dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        if (still.removeEventListener) still.removeEventListener('change', start);
        canvas.remove();
      }
    };
  }

  root.NightCurtains = { mount: mount };
})(window);
