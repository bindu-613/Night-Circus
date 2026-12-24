// Shapes for the category tents: old striped canvas, drawn as SVG paths.
// Everything comes from a fixed seed per tent, so each keeps its own tears and
// stains between page loads.
//
// Three pieces, each in its own units:
//   roof  300 x 120, stretched to the tent's peak height
//   hem   300 x 60, the torn edge hanging from the roof
//   flap  130 x 330, one side of the doorway, drawn as the left-hand one

function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const range = (n) => Array.from({ length: n }, (_, i) => i)
const mix = (a, b, t) => a + (b - a) * t
const path = (points, close = true) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${close ? 'Z' : ''}`

// Cloth between two lines; line(k) gives the points of the fold at k (0 to 1)
const band = (line, k0, k1) => path([...line(k0), ...line(k1).reverse()])

// Uneven folds: dark hollows, each with a lit ridge beside it
function folds(line, count, R) {
  const hollows = []
  const ridges = []
  for (let i = 0; i < count; i++) {
    const k = (i + 0.15 + R() * 0.5) / count
    const w = (0.35 + R() * 0.4) / count
    hollows.push({ d: band(line, k, Math.min(1, k + w)), o: 0.35 + R() * 0.45 })
    const r = Math.max(0, k - w * 0.75)
    ridges.push({ d: band(line, r, r + w * 0.4), o: 0.1 + R() * 0.32 })
  }
  return { hollows, ridges }
}

function stripes(line, count) {
  return range(count).map((i) => ({ d: band(line, i / count, (i + 1) / count), dyed: i % 2 === 0 }))
}

// An uneven blob, for holes and damp patches
function blob(cx, cy, rx, ry, R, wobble = 0.35) {
  return path(
    range(13).map((i) => {
      const a = (i / 13) * Math.PI * 2
      const r = 1 - wobble / 2 + R() * wobble
      return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]
    }),
  )
}

function roof(R, mended) {
  const lean = (R() - 0.5) * 12
  const droop = 5 + R() * 5
  const slump = 1.75 + R() * 0.35 // how far the canvas sags in from the peak
  // f: -1 at the left edge to 1 at the right. t: 0 at the peak to 1 at the eave
  const at = (f, t) => [
    150 + lean * (1 - t) + f * 150 * (0.018 + 0.982 * (0.3 * t + 0.7 * Math.pow(t, slump))),
    3 + t * (109 + droop * (1 - f * f)),
  ]
  const line = (k) => range(13).map((i) => at(k * 2 - 1, i / 12))
  const f = (R() < 0.5 ? -1 : 1) * (0.2 + R() * 0.3)
  const [x, y] = at(f, 0.62 + R() * 0.12)
  const wear = mended
    ? {
        patch: path([[x - 14, y - 9], [x + 12, y - 11], [x + 15, y + 9], [x - 11, y + 12]]),
        stitches: [
          ...range(5).flatMap((i) => [[x - 12 + i * 6, y - 13, 1, 6], [x - 10 + i * 6, y + 8, -1, 6]]),
          ...range(3).flatMap((i) => [[x - 16, y - 5 + i * 6, 6, 1], [x + 10, y - 6 + i * 6, 6, -1]]),
        ].map(([a, b, dx, dy]) => `M${a.toFixed(1)} ${b.toFixed(1)}l${dx} ${dy}`).join(''),
      }
    : { hole: blob(x, y, 6 + R() * 4, 7 + R() * 4, R, 0.6) }
  return {
    outline: band(line, 0, 1),
    stripes: stripes(line, 13),
    ...folds(line, 11, R),
    // old water, running down the line of the stripes
    runs: range(9).map(() => {
      const g = R() * 1.8 - 0.9
      const from = 0.15 + R() * 0.4
      return { d: path(range(6).map((i) => at(g, mix(from, 0.98, i / 5))), false), w: 1.5 + R() * 4, o: 0.3 + R() * 0.4 }
    }),
    damp: range(3).map(() => blob(...at(R() * 1.5 - 0.75, 0.55 + R() * 0.4), 14 + R() * 18, 8 + R() * 9, R)),
    ...wear,
  }
}

function hem(R) {
  // Torn depth along the edge, with one or two pieces missing altogether
  const gaps = range(1 + Math.round(R())).map(() => [0.12 + R() * 0.74, 0.025 + R() * 0.03])
  const depth = range(76).map((i) => {
    const u = i / 75
    if (gaps.some(([g, w]) => Math.abs(u - g) < w)) return 3 + R() * 3
    return 13 + 4 * Math.sin(u * 9 + R() * 0.8) + R() * 7 - (R() < 0.12 ? 8 : 0)
  })
  const top = (x) => -6 + 7 * (1 - Math.pow(x / 150 - 1, 2))
  const strip = (a, b) => path([[a * 4, top(a * 4)], ...range(b - a + 1).map((j) => [(a + j) * 4, top((a + j) * 4) + 6 + depth[a + j]]), [b * 4, top(b * 4)]])
  // Tatters: thin ripped lengths left hanging
  const tatters = range(6).map((i) => {
    const x = 14 + ((i + R() * 0.8) / 6) * 272
    const w = 3 + R() * 6
    const l = 24 + R() * 28
    const s = (R() - 0.5) * 9
    const y = top(x)
    return {
      d: path([[x - w, y + 6], [x + w, y + 6], [x + w * 0.8 + s * 0.4, y + l * 0.55], [x + w * 0.5 + s, y + l * 0.86], [x + s * 1.2, y + l], [x - w * 0.4 + s * 0.8, y + l * 0.8], [x - w * 0.8 + s * 0.3, y + l * 0.5]]),
      dyed: R() < 0.45,
    }
  })
  return {
    // 15 strips, a little narrower than the roof's stripes, like a separate valance
    stripes: range(15).map((i) => ({ d: strip(i * 5, i * 5 + 5), dyed: i % 2 === 0 })),
    tatters,
    hollows: range(9).map(() => {
      const x = R() * 292
      return { d: path([[x, 0], [x + 4 + R() * 7, 0], [x + 3 + R() * 5, 34], [x + 1, 34]]), o: 0.3 + R() * 0.4 }
    }),
  }
}

function flap(R) {
  const X = 116 + R() * 12 // width across the top
  const tieY = 128 + R() * 26
  const waist = 17 + R() * 4
  const foot = 38 + R() * 9
  const jag = range(40).map(() => (R() < 0.13 ? 5 + R() * 5 : R() * 2))
  const hemAt = range(12).map(() => 300 + R() * 27)
  // k: 0 at the outer edge to 1 at the leading fold
  const line = (k) => {
    const sweep = range(15).map((i) => {
      const t = i / 14
      const s = 1 - t
      const a = [k * X, 0]
      const b = [k * X * 0.98, tieY * (0.5 + 0.12 * k)]
      const c = [k * (waist + X * 0.3), tieY * (0.93 + 0.1 * k)]
      const d = [k * waist, tieY]
      const p = (n) => s * s * s * a[n] + 3 * s * s * t * b[n] + 3 * s * t * t * c[n] + t * t * t * d[n]
      return [p(0) - (k > 0.97 ? jag[i] * s : 0), p(1)]
    })
    const bottom = hemAt[Math.min(11, Math.floor(k * 11.99))]
    const tail = range(12).map((i) => {
      const t = (i + 1) / 12
      const w = waist + (foot - waist) * (1 - Math.pow(1 - t, 2.2))
      return [k * w - (k > 0.97 ? jag[i + 16] * t : 0), mix(tieY, bottom, t)]
    })
    return [...sweep, ...tail]
  }
  return {
    outline: band(line, 0, 1),
    stripes: stripes(line, 7),
    ...folds(line, 9, R),
    cord: `M-4 ${(tieY - 5).toFixed(1)}Q${(waist * 0.6).toFixed(1)} ${(tieY + 5).toFixed(1)} ${(waist + 2).toFixed(1)} ${(tieY + 1).toFixed(1)}`,
    ends: `M${(waist - 3).toFixed(1)} ${(tieY + 2).toFixed(1)}q4 14 1 ${(22 + R() * 14).toFixed(1)}m-1 -32q-6 10 -4 ${(17 + R() * 10).toFixed(1)}`,
  }
}

const SEEDS = [11, 29, 47, 71, 83]
const TILTS = [-1.3, 0.9, -0.5, 1.4, -1]

export const TENTS = SEEDS.map((seed, i) => {
  const R = seeded(seed)
  return {
    seed,
    tilt: TILTS[i],
    red: i === 2, // tent III is cream and red; the rest cream and black
    roof: roof(R, i % 2 === 1),
    hem: hem(R),
    flaps: [flap(R), flap(R)],
  }
})
