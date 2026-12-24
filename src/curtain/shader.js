// Shaders for the curtain that falls when you open a tent.
// Back to front: two halves of striped cloth that part when opened, a few
// strands of failing burgundy bulbs, two pairs of drapes tied back at each side,
// swags slung across the top, and torn lengths falling from the ceiling.
// Stripes are cream and black or cream and red, and follow the folds. All of it
// is filthy, holed and ripped. Every piece hangs and swings on its own, and only
// the one under the cursor is stirred (see pieces.js).
//
// Each piece is drawn separately, back to front (CURTAIN_PASSES). One shader for
// everything took about nine seconds to compile the first time.
//
// Uniforms (set every frame by Curtain.jsx):
//   uRes      canvas size in CSS pixels
//   uT        seconds since the curtain started
//   uDrop     0 to 1 (with overshoot) as each half falls: left, right
//   uSettle   1 to 0 as the hem stops bouncing
//   uOpen     0 to 1 as the halves part; uOpenE / uOpenIn are eased copies
//   uZoom     zoom towards the viewer while opening
//   uSway     how much the cloth sways
//   uLift     how far the hanging bulbs have risen (negative = up)
//   uP[12]    each piece: swing in px, lift in px, slid away 0 to 1. Swags 0-2,
//             drapes 3-6 (dark left, right, red left, right), lengths 7-9, halves 10-11
//   uGlow     ember light from behind as it opens
//   uD[16]    recent disturbances: x, y, strength, start time
//   uDv[16]   sideways push of each disturbance
//   uDp[16]   which piece it stirred
//   uPiece    which one of its kind is being drawn
const CLOTH = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform vec2 uDrop;
uniform vec3 uP[12];
uniform float uDp[16];
uniform float uT, uSettle, uOpen, uOpenE, uOpenIn, uZoom, uSway, uLift, uGlow;
uniform vec4 uD[16];
uniform float uDv[16];
uniform float uPiece;
varying vec2 vUv;

// ---- Dyes and light ----
const vec3 CREAM   = vec3(.64, .565, .43);
const vec3 BLACK   = vec3(.085, .076, .080);
const vec3 RED     = vec3(.36, .036, .048);
const vec3 BACKING = vec3(.022, .014, .020);
const vec3 BRASS   = vec3(.69, .55, .34);
const vec3 GLOW    = vec3(.62, .04, .13);  // halo round a bulb
const vec3 CORE    = vec3(.92, .17, .24);  // the bulb itself
const vec3 WASH    = vec3(1.0, .34, .38);  // light landing on cloth

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
             mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= .5; }
  return s;
}

// ---- Cloth movement ----
// One disturbance at p: height towards the viewer, and sideways push
vec2 stirred(vec2 p, vec4 d, float push) {
  float age = uT - d.w;
  if (d.z <= 0. || age < 0. || age > 3.) return vec2(0.);
  float r = length(p - d.xy);
  float fr = r - age * 340.;
  float ring = exp(-fr * fr / (2. * 85. * 85.)) * sin(r * .04 - age * 8.) * exp(-age * 1.5);
  float bul = exp(-r * r / (2. * 120. * 120.)) * exp(-age * 2.6);
  return d.z * vec2(ring * .8 + bul, bul * push);
}
// For the piece being drawn. x: towards the viewer, y: sideways
vec2 stirPiece(vec2 p, float piece) {
  vec2 sum = vec2(0.);
  for (int i = 0; i < 16; i++) {
    if (uD[i].z > 0. && abs(uDp[i] - piece) < .5) sum += stirred(p, uD[i], uDv[i]);
  }
  return sum;
}

// ---- Wear ----
// Soot, yellowed damp and old water runs. cp: position on the cloth in px.
vec3 worn(vec3 dye, vec2 cp) {
  float g = fbm(cp * .0075);
  float run = noise(vec2(cp.x * .085, cp.y * .0040 + 7.));
  dye *= mix(.55, 1.18, g) * mix(.74, 1.08, fbm(cp * .03 + 3.1));
  dye = mix(dye, dye * vec3(.66, .50, .31), smoothstep(.42, .66, g));
  dye = mix(dye, vec3(.045, .030, .020), smoothstep(.58, .86, run) * .55);
  return mix(dye, vec3(.034, .024, .018), smoothstep(.53, .72, fbm(cp * .011 + 41.)) * .82);
}
// A ragged edge: how far (px) the cloth is torn back at x.
float fray(float x, float amount) {
  float rip = noise(vec2(x * .030, 14.));
  return amount * (.34 * noise(vec2(x * .06, 5.)) + .24 * noise(vec2(x * .28, 9.))
                 + 1.5 * pow(smoothstep(.55, .98, rip), 1.4));
}
// Moth holes: below 0 inside one, otherwise roughly the px to its edge.
float hole(vec2 cp, float cell, float seed) {
  vec2 size = vec2(cell, cell * 1.2), g = cp / size, id = floor(g);
  if (hash(id + seed) > .42) return 99.;
  vec2 at = .32 + .36 * vec2(hash(id + seed + 5.), hash(id + seed + 9.));
  vec2 d = (fract(g) - at) * size;
  float r = cell * (.035 + .10 * hash(id + seed + 13.));
  return length(d * vec2(1., .6)) - r * (.55 + .9 * noise(d * .15 + id * 7.));
}
// Solid outside a hole, with a pale worn rim added to c.
float moth(inout vec3 c, float h) {
  c += CREAM * .10 * (1. - smoothstep(0., 2.4, abs(h - 1.4)));
  return smoothstep(-.8, .8, h);
}
// Stripes across f. soft: edge width, wide where folds bunch up, so they never shimmer.
vec3 stripes(vec3 dark, float f, float n, float soft) {
  float tri = abs(fract(f * n * .5) - .5) * 2.;
  float e = clamp(soft * n, .035, .5);
  return mix(dark, CREAM, smoothstep(.5 - e, .5 + e, tri));
}

// ---- Draping ----
// Lights a fold pattern. f runs across the folds and 'along' runs down them,
// so every fold follows the line of the drape and slowly merges with others.
vec3 folds(vec3 dye, float f, float n, float along, float seed) {
  float ph = f * n * 6.2831 + 2.6 * noise(vec2(f * n * .45 + seed, along * 1.7)) + seed;
  float r = .66 * (.5 + .5 * sin(ph)) + .34 * (.5 + .5 * sin(ph * 2.37 + seed * 3.));
  float fine = .92 + .16 * noise(vec2(f * n * 9., along * 5. + seed));
  return dye * fine * (uRes.x < 700. ? 1.25 : 1.) * (.34 + 1.05 * r * r * (.6 + .4 * r)) + dye * .22 * pow(r, 8.);
}
void over(inout vec3 oc, inout float oa, vec3 c, float a) {
  oc = c * a + oc * (1. - a);
  oa = a + oa * (1. - a);
}

`

const SWAG_LINE = /* glsl */ `
// Swag k: slung between two points, folds gathering at both ends.
// a: ends (x1, y1, x2, y2). b: how low its top and bottom edges hang, and lean.
void swagShape(float k, out vec4 a, out vec3 b) {
  float W = uRes.x, S = min(uRes.y, uRes.x * 1.45);
  if (k < .5)       { a = vec4(-.10 * W, -.05 * S, .66 * W, -.10 * S); b = vec3(.03, .27, 1.15) ; }
  else if (k < 1.5) { a = vec4( .27 * W, -.12 * S, 1.09 * W, -.03 * S); b = vec3(.10, .39, .86); }
  else              { a = vec4(-.08 * W, .03 * S, .58 * W, -.16 * S); b = vec3(.17, .44, 1.25); }
  b.xy *= S;
}
float swagLine(float x, float k, float hang, out float s) {
  vec4 a; vec3 b;
  swagShape(k, a, b);
  float bob = k < .5 ? uP[0].x : (k < 1.5 ? uP[1].x : uP[2].x);
  s = (x - a.x) / (a.z - a.x);
  float sk = pow(clamp(s, 0., 1.), b.z);
  return mix(a.y, a.w, s) + mix(b.x, b.y, hang) * 4. * sk * (1. - sk)
       + sin(uT * (.42 + k * .13) + k * 2.) * 4. * sk + bob * .45 * hang * 4. * sk * (1. - sk);
}
// ---- Fairy lights ----
// 0 to 1. Eased noise, so bulbs dip, die and return but never strobe.
float flicker(float id, float k) {
  float r = hash(vec2(id, k + 40.));
  if (r < .11) return 0.;                                 // dead
  float n = noise(vec2(id * 3.7 + k * 19., uT * (r < .45 ? 1.7 : .5)));
  float on = r < .45 ? smoothstep(.26, .52, n) : .55 + .45 * n;
  float brown = smoothstep(.70, .84, noise(vec2(floor(id / 9.) + k * 31., uT * .4)));
  return on * (1. - .8 * brown);
}
vec3 bulb(float d2, float size, float fl, inout float cap) {
  float b = 1. - smoothstep(size - .8, size + .8, sqrt(d2));
  cap = max(cap, b);
  return fl * (CORE * b + GLOW * (exp(-d2 / (24. * size)) * .62 + exp(-d2 / (150. * size)) * .13));
}
`

const BULB_WASH = /* glsl */ `
// Light the bulbs along the swags throw on the cloth behind them
vec3 bulbWash(vec2 q, float gap) {
  float sum = 0., s;
  for (int n = 0; n < 3; n++) {
    float k = float(n), g = n == 0 ? gap * 1.2 : gap;
    vec2 p = q - vec2(0., n == 0 ? uP[0].y : (n == 1 ? uP[1].y : uP[2].y));
    for (int j = -1; j <= 1; j++) {
      float id = floor(p.x / g) + float(j), bx = (id + .5 + (hash(vec2(id, k + 50.)) - .5) * .5) * g;
      vec2 d = p - vec2(bx, swagLine(bx, k, 1.06, s) + 6.);
      if (s >= 0. && s <= 1.) sum += flicker(id, k) * exp(-dot(d, d) / 2312.);
    }
  }
  return WASH * min(sum, 1.8) * .50;
}
`

const BACK = /* glsl */ `
vec2 ripple(vec2 p) { return stirPiece(p, 10. + step(uRes.x * .5, p.x)); }
// Returns the cloth's height towards the viewer. u: 0 at the outer edge to 1
// at the seam; v: distance down the cloth; bY: where the hem would be, untorn.
float cloth(vec2 q, out float u, out float v, out float inner, out float bY, out float side) {
  float W = uRes.x, H = uRes.y, hf = W * .5;
  side = step(hf, q.x);
  float xo = mix(q.x, W - q.x, side);
  float yn = clamp(q.y / H, 0., 1.);
  float o = clamp(uOpenE * 1.45 - abs(yn - .45) * .45, 0., 1.);
  inner = hf * (1. - o * .97);
  float gather = -W * .08 * uOpenIn;
  vec2 rp = ripple(q);
  float un = xo / hf;
  float sw = uSway * sin(6.2831 * (un * 1.2 - uT * .22) + yn * 2.4 + side * 1.7) * un * (.3 + .7 * yn);
  float lat = (rp.y + mix(uP[10].x, uP[11].x, side) * yn) * (1. - uOpen) * mix(1., -1., side);
  u = (xo - gather - sw - lat * un) / inner;
  bY = (H + 80.) * mix(uDrop.x, uDrop.y, side) - 40. + (16. * uSettle + 4.) * sin(xo * .016 + uT * 1.8)
     + 6. * (noise(vec2(xo * .08, 0.)) - .5);
  v = q.y - (bY - H - 40.);
  float folds = (W < 700. ? 3. : 6.) + (W < 700. ? 6. : 11.) * uOpenE;
  float ph = u * folds * 6.2831 + .8 * sin(uT * .4 + v * .002) + side * 2.1;
  float h = .62 * sin(ph) + .24 * sin(ph * 2.13 + 1.3) + .1 * sin(ph * 3.7 + v * .004);
  return h * 26. * (1. + uOpenE * .7) + rp.x;
}

// Strands hanging straight down in front of the velvet.
vec4 strands(vec2 q, float cell, float size, out float wash) {
  float W = uRes.x, H = uRes.y, i = floor(q.x / cell), cap = 0.;
  float r = hash(vec2(i, 81.));
  float x = (i + .5 + (r - .5) * .35) * cell + sin(uT * .5 + i) * 3. * q.y / H;
  wash = 0.;
  if (r < .52) return vec4(0.);                           // only a few: it isn't a party
  float len = H * (.55 + .40 * hash(vec2(i, 82.)));
  float wire = (1. - smoothstep(.3, 1.1, abs(q.x - x))) * step(q.y, len);
  vec3 c = vec3(0.);
  float gap = 27., id0 = floor(q.y / gap);
  for (int j = -1; j <= 1; j++) {
    float id = id0 + float(j);
    float y = (id + .5 + (hash(vec2(id, i + 90.)) - .5) * .5) * gap;
    if (y > len) continue;
    vec2 d = q - vec2(x + (hash(vec2(id, i + 95.)) - .5) * 7., y);
    float fl = flicker(id + i * 53., 5.) * .85;
    c += bulb(dot(d, d), size, fl, cap);
    wash += fl * exp(-dot(d, d) / (2. * 15. * 15.));
  }
  return vec4(c, max(wire * .5, cap));
}

void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uRes, c = uRes * .5;
  vec2 q = c + (p - c) / uZoom;
  float W = uRes.x, H = uRes.y;
  bool small = W < 700.;
  float S = min(H, W * 1.45), closed = 1. - uOpen;
  float gap = small ? 30. : 38., size = small ? 2.4 : 2.7;
  vec3 wash = bulbWash(q, gap);
  vec2 back = ripple(q) * closed;
  // ---- Velvet: the two halves that part ----
  float u, v, inner, bY, side, a1, a2, a3, a4, a5;
  float h = cloth(q, u, v, inner, bY, side);
  float hx = cloth(q + vec2(1., 0.), a1, a2, a3, a4, a5) - h;
  float hy = cloth(q + vec2(0., 1.), a1, a2, a3, a4, a5) - h;
  float relief = small ? .55 : 1.;
  vec3 N = normalize(vec3(-hx * relief, -hy * relief, 1.));
  float dif = max(dot(N, normalize(vec3((c.x - q.x) / W * .5, -.5, .8))), 0.);
  vec2 cp = vec2(u * W * .5 + side * 913., v);
  float n0 = small ? 7. : 20.;
  vec3 dye = worn(stripes(BLACK, u, n0, 1.2 / inner), cp);
  // a lamp somewhere above, pooling down the middle
  float cone = exp(-pow((q.x - c.x) / (W * .15 + q.y * .22), 2.)) * exp(-pow(q.y / (H * .80), 2.));
  vec3 vel = folds(dye, u, small ? 7. : 15., v / H, 2. + side * 5.);
  vec3 col = vel * (.25 + dif) * (.62 + 1.25 * cone) + dye * wash * .5;
  float t = (1. - u) * inner;                             // px from the seam
  col *= mix(.35, 1., smoothstep(0., 30., t));
  float sid = floor(u * n0 + .5), sd = abs(fract(u * n0 + .5) - .5);   // rips follow the seams
  float cutBy = hash(vec2(sid, side + 61.));
  float hem = bY - 34. - cutBy * cutBy * H * .27 - fray(cp.x, H * .07);
  float slit = (.5 - sd) * inner / n0 - 4. * smoothstep(H * (.45 + .5 * cutBy), H, v);
  col *= mix(.35, 1., smoothstep(0., 60., hem - q.y));
  float torn = moth(col, hole(cp, small ? 110. : 150., 2.)) * smoothstep(-.6, .6, slit);
  float a = torn * (1. - smoothstep(1. - 1.5 / inner, 1., u)) * step(0., u) * (1. - smoothstep(hem - 1., hem + 1., q.y));

  // Dark cloth behind, so the seam and tears never show the page while the
  // curtain hangs. It melts away as the halves part.
  float bb = bY - 26. * noise(vec2(q.x * .05, 6.));
  float ba = (1. - smoothstep(bb - 1., bb + 1., q.y)) * (1. - smoothstep(0., .16, uOpen));
  vec3 ember = vec3(.80, .13, .15) * uGlow
             * exp(-pow(length((q - vec2(c.x, H * .55)) / vec2(W * .2, H * .5)), 2.));
  vec3 oc = BACKING * ba + ember * (1. - ba) * .55;
  float oa = ba;
  over(oc, oa, col, a);

  float w3;
  // ---- Strands of bulbs, which rise as it opens ----
  vec4 st = strands(vec2(q.x - back.y * .55, q.y - back.x * .22 - uLift * 7.), small ? 52. : 84., size * .72, w3);
  oc += dye * w3 * WASH * .45 * a;
  over(oc, oa, vec3(.10, .05, .05), st.a * .8);
  oc += st.rgb;
  oa = max(oa, clamp(st.r, 0., 1.));

  gl_FragColor = vec4(oc, oa);
}
`

const DRAPE = /* glsl */ `
// Side drape: falls from the ceiling, bellies out, and sweeps back up to a tie
// at the edge; the rest hangs below the tie as a gathered tail.
// x: px in from the edge. Returns 0 (edge) to 1 (leading fold). isTail: 0 or 1.
// lead: the same value for the sweep alone, for the shadow it throws.
float tieback(float x, float y, float X, float Y, float tail, out float isTail, out float lead) {
  float xn = clamp(x / X, 0., 1.);
  float low = Y * (1. + .62 * pow(xn, .75) * (1. - xn));  // lowest point of the belly
  float yy = clamp(y / low, 0., 1.);
  lead = x / (X * max(pow(1. - pow(yy, 2.3), .72), .0008));
  float d = (y - Y) / uRes.y;
  float w = tail * (.34 + .66 * smoothstep(-.01, .16, d) + 1.3 * max(d, 0.));
  isTail = step(1., lead) * step(0., d);
  return isTail > .5 ? x / w : lead;
}

void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uRes, c = uRes * .5;
  vec2 q = c + (p - c) / uZoom;
  float W = uRes.x, H = uRes.y;
  bool small = W < 700.;
  float S = min(H, W * 1.45), closed = 1. - uOpen;
  float gap = small ? 30. : 38., size = small ? 2.4 : 2.7;
  vec3 oc = vec3(0.);
  float oa = 0., right = step(c.x, q.x);
  float red = uPiece;
  vec3 own = red < .5 ? (right < .5 ? uP[3] : uP[4]) : (right < .5 ? uP[5] : uP[6]);
  vec2 stir = stirPiece(q, 3. + 2. * red + right) * closed;
  float shimmer = 1. + stir.x * .012;
  float seed = red * 7. + right * 3.;
  float X = W * mix(mix(.43, .37, right), mix(.31, .37, right), red);
  float Y = H * mix(mix(.66, .74, right), mix(.50, .42, right), red);
  if (small) { X *= 1.12; Y = H * mix(mix(.76, .84, right), mix(.64, .58, right), red); }
  float tail = W * (small ? .15 : .085) * mix(1.55, 1., red);
  float y = q.y - stir.x * .22 - own.y;
  // the belly sways between ceiling and tie; the tail below swings free
  float free = .5 * sin(3.1416 * clamp(y / Y, 0., 1.)) + 1.5 * max(y - Y, 0.) / H;
  float fx = q.x - stir.y * .55 - own.x * free;
  float x = mix(fx, W - fx, right) + own.z * W * .62 * mix(.85, 1.1, red)
          + sin(uT * (.38 + .05 * seed) + seed + y * .004) * 4. * clamp(y / Y, 0., 1.) + 6.;   // px in from the nearer edge
  if (y < -5.) discard;
  x = max(x, 1.5);
  float isTail, lead;
  float k = tieback(x, y, X, Y, tail, isTail, lead);
  float edge = 1. - fray(y + seed * 90., .085);
  float along = y / Y;
  float n = mix(7., 8.5, red) * (small ? .75 : 1.);
  float px = 1.5 / mix(X * .6, tail, isTail);
  float pinch = exp(-length(vec2(x, (y - Y) * 1.6)) / (tail * .45));
  vec2 kp = vec2(k * mix(X, tail * 1.6, isTail), y) + seed * 133.;
  if (y > H * 1.21 || (k > 1.02 && lead > 1. + 300. / X)) discard;   // no cloth or shadow here
  vec3 wash = k > 1.02 ? vec3(0.) : bulbWash(q, gap);
  vec3 d = worn(stripes(mix(BLACK, RED, red), k, small ? 5. : 9., px + pinch * .2) * mix(.80, 1., red), kp);
  vec3 dc = folds(d, k, n, along, 1.7 + seed);
  // light catches the leading fold and the belly of the sweep
  float light = .50 + .62 * smoothstep(.2, 1., k) + .70 * exp(-pow((along - .85) / .30, 2.)) * smoothstep(.1, .8, k);
  light *= mix(1., mix(1.5, .50, clamp((y - Y) / (H * .5), 0., 1.)), isTail);
  light *= 1. - .6 * exp(-dot(vec2(x, (y - Y) * 1.6), vec2(x, (y - Y) * 1.6)) / (tail * tail * .5));            // pinched at the tie
  dc = dc * light * shimmer + d * wash * (.25 + k * .4);
  dc *= 1.12;
  float tailEnd = H * mix(1.2, 1.02, red) - fray(k * 90. + seed * 40., H * .16)
                - H * .20 * pow(hash(vec2(floor(k * 6.), seed + 3.)), 2.);
  float da = (1. - smoothstep(edge - px, edge + px, k)) * (1. - smoothstep(tailEnd - 1., tailEnd + 1., y));
  da *= moth(dc, hole(kp, small ? 90. : 125., 20. + seed));
  float sh = exp(-max(lead - 1., 0.) * X / 60.) * step(1., lead) * (1. - isTail * step(k, 1.)) * (1. - smoothstep(0., .1, uOpen));
  oa = .60 * sh * step(y, tailEnd);                         // its shadow on what's behind
  over(oc, oa, dc, da);
  // tasselled cord
  float cw = tail * .42;
  float cy = Y + H * .012 + (x / cw - .5) * 12.;
  float cord = (1. - smoothstep(3.2, 4.6, abs(y - cy))) * step(x, cw);
  over(oc, oa, BRASS * (.22 + .30 * sin(x * .9 + y * .6) * sin(x * .9 + y * .6)), cord * .95 * red);
  gl_FragColor = vec4(oc, oa);
}
`

const LENGTH = /* glsl */ `
void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uRes, c = uRes * .5;
  vec2 q = c + (p - c) / uZoom;
  float W = uRes.x, H = uRes.y;
  bool small = W < 700.;
  float S = min(H, W * 1.45), closed = 1. - uOpen;
  float gap = small ? 30. : 38., size = small ? 2.4 : 2.7;
  vec3 oc = vec3(0.);
  float oa = 0.;
  float n = uPiece;
  if (abs(q.x - W * (n < .5 ? .15 : (n < 1.5 ? .82 : .69))) > W * .10 + 130.) discard;   // nowhere near it
  vec3 own = n < .5 ? uP[7] : (n < 1.5 ? uP[8] : uP[9]);
  vec2 stir = stirPiece(q, 7. + n) * closed;
  float shimmer = 1. + stir.x * .012;
  float x0 = uPiece < .5 ? .185 : (uPiece < 1.5 ? .845 : .665);
  float lean = uPiece < .5 ? -.075 : (uPiece < 1.5 ? -.050 : .055);
  float y = q.y - stir.x * .22 - own.y;
  float fx = q.x - stir.y * .55;
  float yn = clamp(y / H, 0., 1.2);
  float mid = W * (x0 + lean * yn * yn) + sin(yn * 3. + n * 2. + uT * (.34 + n * .11)) * 9. * yn
            + own.x * pow(yn, 1.5) * (uPiece > 1.5 ? 1.6 : 1.);
  float wd = (small ? 15. : 30.) * (1. + .9 * yn) * (uPiece > 1.5 ? .62 : 1.);
  float e = (fx - mid) / wd;
  float end = H * (uPiece < .5 ? 1.15 : (uPiece < 1.5 ? .97 : .60)) - fray(e * 60. + n * 200., H * .20);
  if (abs(e) > 1.05 || y > end + 2.) discard;
  vec3 wash = bulbWash(q, gap);
  vec3 d = worn(uPiece < 1.5 ? RED * 1.1 : CREAM * .72, vec2(e * wd + n * 300., y));
  vec3 fc = folds(d, e * .5 + .5, 2.6, yn * 1.3, 4. + n * 2.3);
  fc = fc * (.80 - .38 * yn) * shimmer + d * wash * .5;
  float fa = (1. - smoothstep(-.04, .02, abs(e) - 1. + fray(y + n * 77. + step(0., e) * 400., .34))) * (1. - smoothstep(end - 1., end + 1., y));
  over(oc, oa, fc, fa * .92 * moth(fc, hole(vec2(e * wd + n * 71., y), 70., 50. + n)));
  gl_FragColor = vec4(oc, oa);
}
`

const SWAG = /* glsl */ `
// 0 at its top edge to 1 at its hem; outside that range there's no cloth.
float swag(vec2 q, float k, out float s, out float belly) {
  float y0 = swagLine(q.x, k, 0., s), y1 = swagLine(q.x, k, 1., s);
  belly = clamp(4. * s * (1. - s), 0., 1.);
  if (s <= .002 || s >= .998) return -1.;
  return (q.y - y0) / max(y1 - y0, 1.);
}
// A string pinned along the hem of swag k. rgb: light. a: wire and caps.
vec4 hemLights(vec2 q, float k, float gap, float size, out float wash) {
  float s, cap = 0.;
  float wy = swagLine(q.x, k, 1.06, s);
  float wire = (1. - smoothstep(.5, 1.4, abs(q.y - wy))) * step(0., s) * step(s, 1.);
  vec3 c = vec3(0.);
  wash = 0.;
  float id0 = floor(q.x / gap);
  for (int j = -2; j <= 2; j++) {
    float id = id0 + float(j);
    float bx = (id + .5 + (hash(vec2(id, k + 50.)) - .5) * .5) * gap;
    float by = swagLine(bx, k, 1.06, s) + 6.;
    if (s < 0. || s > 1.) continue;
    vec2 d = q - vec2(bx, by);
    float fl = flicker(id, k);
    c += bulb(dot(d, d), size * (.8 + .4 * hash(vec2(id, k + 60.))), fl, cap);
    wash += fl * exp(-dot(d, d) / (2. * 34. * 34.));
  }
  return vec4(c, max(wire * .8, cap));
}
void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uRes, c = uRes * .5;
  vec2 q = c + (p - c) / uZoom;
  float W = uRes.x, H = uRes.y;
  bool small = W < 700.;
  float S = min(H, W * 1.45), closed = 1. - uOpen;
  float gap = small ? 30. : 38., size = small ? 2.4 : 2.7;
  vec3 oc = vec3(0.);
  float oa = 0.;
  float k = uPiece, s, belly, w0;
  vec3 own = k < .5 ? uP[0] : (k < 1.5 ? uP[1] : uP[2]);
  if (q.y - own.y > S * .85) discard;                       // below its hem and tatters
  vec2 stir = stirPiece(q, k) * closed;
  vec2 fs = q - vec2(stir.y * .55, stir.x * .22 + own.y);
  vec4 l = hemLights(fs, k, k < .5 ? gap * 1.2 : gap, size, w0);
  vec3 wash = WASH * min(w0, 1.8) * .50;
  float shimmer = 1. + stir.x * .012;
  float tt = swag(fs, k, s, belly);
  float hang = belly * S * .28;                         // rough px depth, for edges
  float low = 1. - fray(fs.x + k * 170., .17);
  vec3 dyeS = stripes(uPiece > 1.5 ? RED : BLACK, tt, uPiece < .5 ? 5. : 7., 1.3 / max(hang, 3.));
  float sh = step(low, tt) * exp(-(tt - low) * max(hang, 1.) / 26.);
  oa = .55 * sh * step(0., tt) * (1. - smoothstep(0., .1, uOpen));   // its shadow on what's behind
  if (tt > -.02 && tt < 1.04) {
    vec2 sp = vec2(fs.x + k * 700., tt * S * .3);
    vec3 d = worn(dyeS, sp.yx * vec2(1., .8)) * (uPiece < .5 ? .6 : 1.);  // stains run along the folds
    vec3 sc = folds(d, tt, uPiece < .5 ? 4. : 5.2, s * 2.2, 3. + k * 2.9);
    // bright, thin belly; shadow where the folds gather
    float light = .22 + .60 * belly * smoothstep(0., .9, tt) + .45 * exp(-pow((tt - .86) / .12, 2.)) * belly;
    sc = sc * light * 1.35 * shimmer + d * wash * (.30 + .4 * tt);
    float e = 1.4 / max(hang, 6.);
    float sa = smoothstep(-e, e, tt) * (1. - smoothstep(low - e, low + e, tt));
    over(oc, oa, sc, sa * moth(sc, belly > .3 ? hole(sp, small ? 80. : 120., 70. + k) : 99.));
  }
  // tatters still dangling from the hem
  float tc = small ? 19. : 27., ti = floor(fs.x / tc), tr = hash(vec2(ti, k + 110.));
  float drop_ = (tt - low) * hang, tl = S * (.03 + .17 * tr * tr) * step(.30, tr) * belly;
  float te = fs.x - (ti + .5) * tc - (sin(drop_ * .03 + ti * 3. + uT * .7) * 3. + own.x * .5) * drop_ / 60.;
  float tw = tc * (.16 + .26 * hash(vec2(ti, k + 111.))) * smoothstep(0., 30., tl - drop_ + te * 1.5);
  if (tt > low - .03 && drop_ < tl && belly > .05) {
    vec3 td = worn(hash(vec2(ti, k + 112.)) > .5 ? CREAM * .8 : (uPiece > 1.5 ? RED : BLACK), vec2(fs.x, drop_) + k * 90.);
    vec3 tcol = td * (.22 + .40 * (.5 + .5 * sin(te * .7 + ti))) + td * wash * .5;
    over(oc, oa, tcol, 1. - smoothstep(tw - 1., tw + .5, abs(te)));
  }
  over(oc, oa, vec3(.09, .06, .055), l.a * .85);
  oc += l.rgb;
  oa = max(oa, clamp(l.r, 0., 1.));
  gl_FragColor = vec4(oc, oa);
}
`

// Back to front. pieces: the uPiece values to draw with each shader.
export const CURTAIN_PASSES = [
  { shader: CLOTH + SWAG_LINE + BULB_WASH + BACK, pieces: [0] },
  { shader: CLOTH + SWAG_LINE + BULB_WASH + DRAPE, pieces: [0, 1] }, // dark pair, red pair
  { shader: CLOTH + SWAG_LINE + BULB_WASH + LENGTH, pieces: [0, 1, 2] },
  { shader: CLOTH + SWAG_LINE + SWAG, pieces: [0, 1, 2] },
]

export const CURTAIN_VERTEX_SHADER =
  'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}'