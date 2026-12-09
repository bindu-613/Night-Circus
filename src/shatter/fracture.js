// Breaks a width × height pane into glass shards around an impact point.
//
// Cracks run outward from the impact like spokes, and jagged rings cross
// them at growing distances. Each cell between two spokes and two rings is a
// shard, so shards are small near the impact and large towards the edges,
// the way real glass breaks.

const SPOKES = 13
const RINGS = 5

const random = (min, max) => min + Math.random() * (max - min)

export function fracture(impact, width, height) {
  // Far enough to reach past every corner, so shards cover the whole screen.
  const reach =
    Math.hypot(Math.max(impact.x, width - impact.x), Math.max(impact.y, height - impact.y)) * 1.25

  // Spoke angles: evenly spread, then nudged so the pattern looks natural.
  const step = (Math.PI * 2) / SPOKES
  const start = random(0, step)
  const angles = Array.from({ length: SPOKES }, (_, i) => start + i * step + random(-0.32, 0.32) * step)

  // Ring distances grow faster further out: fine splinters near the impact.
  const ringRadius = (r) => reach * Math.pow(r / RINGS, 1.55)

  // points[r][s]: where ring r crosses spoke s, jittered so edges are jagged.
  const points = []
  for (let r = 0; r <= RINGS; r++) {
    points.push(
      angles.map((angle) => {
        if (r === 0) return { x: impact.x, y: impact.y }
        const isOuter = r === RINGS
        const spacing = ringRadius(r) - ringRadius(r - 1)
        const radius = ringRadius(r) + (isOuter ? 0 : random(-0.22, 0.22) * spacing)
        const wobble = isOuter ? 0 : random(-0.08, 0.08)
        return {
          x: impact.x + Math.cos(angle + wobble) * radius,
          y: impact.y + Math.sin(angle + wobble) * radius,
        }
      }),
    )
  }

  const maxDistance = Math.hypot(width, height)
  const shards = []

  for (let r = 0; r < RINGS; r++) {
    for (let s = 0; s < SPOKES; s++) {
      const next = (s + 1) % SPOKES
      const polygon =
        r === 0
          ? [points[0][s], points[1][s], points[1][next]] // triangles at the impact
          : [points[r][s], points[r + 1][s], points[r + 1][next], points[r][next]]

      // The part of the shard that is actually on screen.
      const xs = polygon.map((p) => p.x)
      const ys = polygon.map((p) => p.y)
      const left = Math.max(0, Math.floor(Math.min(...xs)))
      const top = Math.max(0, Math.floor(Math.min(...ys)))
      const right = Math.min(width, Math.ceil(Math.max(...xs)))
      const bottom = Math.min(height, Math.ceil(Math.max(...ys)))
      if (right - left < 1 || bottom - top < 1) continue // entirely off screen

      const centre = {
        x: xs.reduce((a, b) => a + b, 0) / xs.length,
        y: ys.reduce((a, b) => a + b, 0) / ys.length,
      }
      const dx = centre.x - impact.x
      const dy = centre.y - impact.y
      const distance = Math.hypot(dx, dy) || 1

      shards.push({
        id: `${r}-${s}`,
        box: { left, top, width: right - left, height: bottom - top },
        // polygon in the shard's own coordinates
        points: polygon.map((p) => ({ x: p.x - left, y: p.y - top })),
        origin: { x: centre.x - left, y: centre.y - top },
        // unit direction away from the impact, and how far out the shard is (0–1)
        away: { x: dx / distance, y: dy / distance },
        nearness: Math.min(1, distance / maxDistance),
      })
    }
  }

  return shards
}
