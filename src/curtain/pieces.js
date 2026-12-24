// The separate pieces of the category curtain. Each hangs, swings, falls and
// leaves on its own, so stirring one doesn't move the others.
// The shapes here mirror shader.js closely enough to tell which piece is under
// the pointer; if you move a piece there, move it here too.

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const mix = (a, b, t) => a + (b - a) * t
const easeOut = (t) => 1 - Math.pow(1 - t, 3)
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// rate: swings per second. loose: how easily it's pushed. calm: how fast it settles.
// fall: when it starts to drop, in ms. leave: when it starts to go, 0 to 1 of the opening.
// The order is the shader's uP order.
const PIECES = [
  { kind: 'swag', rate: 0.62, loose: 0.55, calm: 1.5, fall: 620, leave: 0.2 }, // at the back, left
  { kind: 'swag', rate: 0.5, loose: 0.6, calm: 1.3, fall: 380, leave: 0.1 }, // right
  { kind: 'swag', rate: 0.72, loose: 0.75, calm: 1.6, fall: 820, leave: 0 }, // red, in front
  { kind: 'drape', right: 0, red: 0, rate: 0.34, loose: 0.8, calm: 1, fall: 180, leave: 0.14 },
  { kind: 'drape', right: 1, red: 0, rate: 0.41, loose: 0.7, calm: 1.1, fall: 320, leave: 0.2 },
  { kind: 'drape', right: 0, red: 1, rate: 0.47, loose: 0.9, calm: 1.2, fall: 480, leave: 0.08 },
  { kind: 'drape', right: 1, red: 1, rate: 0.38, loose: 1, calm: 1, fall: 260, leave: 0 },
  { kind: 'length', rate: 0.44, loose: 1.7, calm: 0.7, fall: 560, leave: 0.05 },
  { kind: 'length', rate: 0.55, loose: 1.9, calm: 0.8, fall: 740, leave: 0.16 },
  { kind: 'length', rate: 0.78, loose: 2.2, calm: 0.9, fall: 900, leave: 0.1 },
  { kind: 'half', right: 0, rate: 0.27, loose: 0.45, calm: 0.9, fall: 0, leave: 0 }, // behind it all
  { kind: 'half', right: 1, rate: 0.31, loose: 0.45, calm: 0.9, fall: 0, leave: 0 },
]
export const PIECE_COUNT = PIECES.length

// Front to back
const FRONT_FIRST = [2, 1, 0, 9, 8, 7, 5, 6, 3, 4, 10, 11]

function covers(i, x, y, W, H) {
  const p = PIECES[i]
  const small = W < 700
  if (p.kind === 'swag') {
    const S = Math.min(H, W * 1.45)
    const [x1, y1, x2, y2, top, low, lean] = [
      [-0.1 * W, -0.05 * S, 0.66 * W, -0.1 * S, 0.03, 0.27, 1.15],
      [0.27 * W, -0.12 * S, 1.09 * W, -0.03 * S, 0.1, 0.39, 0.86],
      [-0.08 * W, 0.03 * S, 0.58 * W, -0.16 * S, 0.17, 0.44, 1.25],
    ][i]
    const s = (x - x1) / (x2 - x1)
    if (s <= 0 || s >= 1) return false
    const sk = Math.pow(s, lean)
    const sag = 4 * sk * (1 - sk) * S
    const line = mix(y1, y2, s)
    return y > line + top * sag && y < line + low * sag + S * 0.05
  }
  if (p.kind === 'length') {
    const n = i - 7
    const yn = y / H
    const mid = W * ([0.185, 0.845, 0.665][n] + [-0.075, -0.05, 0.055][n] * yn * yn)
    const wide = (small ? 15 : 30) * (1 + 0.9 * yn) * (n === 2 ? 0.62 : 1)
    return Math.abs(x - mid) < wide + 4 && yn < [1.15, 0.97, 0.6][n]
  }
  if (p.kind === 'drape') {
    const inset = p.right ? W - x : x
    const X = W * (p.red ? mix(0.31, 0.37, p.right) : mix(0.43, 0.37, p.right)) * (small ? 1.12 : 1)
    const Y =
      H *
      (small
        ? p.red ? mix(0.64, 0.58, p.right) : mix(0.76, 0.84, p.right)
        : p.red ? mix(0.5, 0.42, p.right) : mix(0.66, 0.74, p.right))
    const xn = clamp01(inset / X)
    const low = Y * (1 + 0.62 * Math.pow(xn, 0.75) * (1 - xn))
    if (inset < X * Math.pow(1 - Math.pow(clamp01(y / low), 2.3), 0.72)) return true
    return y > Y && inset < W * (small ? 0.15 : 0.085) * (p.red ? 1 : 1.55)
  }
  return p.right === (x > W / 2 ? 1 : 0)
}

// Keeps every piece swinging. out: x, y, z per piece for the shader's uP.
//   x  how far its loose end has swung, in px
//   y  how far it's lifted, in px (negative = up)
//   z  how far it has slid away, 0 to 1
export function createPieces(W, H) {
  const out = new Float32Array(PIECE_COUNT * 3)
  const swing = PIECES.map(() => ({ x: 0, v: 0 }))
  const most = Math.min(70, W * 0.06)

  return {
    out,
    // The piece in front at a point
    at: (x, y) => FRONT_FIRST.find((i) => covers(i, x, y, W, H)) ?? 10,
    push(i, amount) {
      swing[i].v += amount * PIECES[i].loose
    },
    // ms: since the curtain began. opening: 0 to 1
    update(ms, dt, opening) {
      const step = Math.min(dt, 0.033)
      PIECES.forEach((p, i) => {
        const s = swing[i]
        const w = p.rate * Math.PI * 2
        s.v += (-w * w * s.x - p.calm * 2 * s.v) * step
        s.x = Math.max(-most, Math.min(most, s.x + s.v * step))

        // Falls in its own time, and lands with a swing of its own
        const fallen = clamp01((ms - p.fall) / (850 + p.rate * 400))
        const gone = clamp01((opening - p.leave) / 0.8)
        const landing = Math.sin(fallen * Math.PI) * 26 * p.loose * (i % 2 ? -1 : 1)
        const draught = Math.sin((ms / 1000) * w * 0.55 + i * 2.4) * 2.6 * p.loose

        out[i * 3] = s.x + draught + (p.kind === 'half' ? 0 : landing)
        out[i * 3 + 1] =
          p.kind === 'half' ? 0 : -H * (p.kind === 'swag' ? 0.62 : 1.25) * (1 - easeOut(fallen)) - H * (p.kind === 'drape' ? 0.12 : 1.1) * gone ** 3
        out[i * 3 + 2] = easeInOut(gone)
      })
    },
  }
}
