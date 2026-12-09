import { useEffect, useRef, useState } from 'react'
import Landing from './Landing.jsx'
import { fracture } from '../shatter/fracture.js'
import './Shatter.css'

// Timing, in milliseconds
const CRACK_TIME = 280 // cracks race out from the impact
const FALL_SPREAD = 260 // outer shards let go a little after inner ones
const FALL_MIN = 1050
const FALL_MAX = 1500
const FADE_TIME = 700 // reduced-motion fade

const random = (min, max) => min + Math.random() * (max - min)

// Plays over the categories screen: a copy of the landing page cracks where
// you clicked, then falls away in shards. With reduced motion, it simply fades.
export default function Shatter({ impact, onDone }) {
  const rootRef = useRef(null)
  const [reduceMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [size] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }))
  // The lamplight was where the glass was struck
  const [light] = useState(() => ({
    x: (impact.x / size.width) * 100,
    y: (impact.y / size.height) * 100,
  }))
  const [shards] = useState(() =>
    reduceMotion ? [] : fracture(impact, size.width, size.height),
  )

  useEffect(() => {
    const root = rootRef.current
    const animations = []
    let cancelled = false

    if (reduceMotion) {
      animations.push(
        root.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: FADE_TIME,
          easing: 'ease-in-out',
          fill: 'forwards',
        }),
      )
    } else {
      // A brief starlight flash where the glass is struck
      const flash = root.querySelector('.shatter__flash')
      animations.push(
        flash.animate(
          [
            { opacity: 0.9, transform: 'translate(-50%, -50%) scale(0.2)' },
            { opacity: 0, transform: 'translate(-50%, -50%) scale(1.6)' },
          ],
          { duration: 450, easing: 'ease-out', fill: 'forwards' },
        ),
      )

      root.querySelectorAll('.shard').forEach((el, i) => {
        const shard = shards[i]

        // 1. The crack: the shard's edges catch the light, nearest first
        animations.push(
          el.querySelector('.shard__edge').animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 120,
            delay: shard.nearness * CRACK_TIME * 1.6,
            fill: 'forwards',
          }),
        )

        // 2. The fall: drift away from the impact, tumble, drop and fade
        const push = random(50, 200)
        const x = shard.away.x * push
        const y = shard.away.y * push + size.height * random(0.75, 1.15)
        const spin = random(25, 140) * (Math.random() < 0.5 ? -1 : 1)
        const tiltX = random(-70, 70)
        const tiltY = random(-70, 70)
        const pose = (px, py, z, rx, ry) =>
          `perspective(900px) translate3d(${px}px, ${py}px, 0) rotateZ(${z}deg) rotateX(${rx}deg) rotateY(${ry}deg)`

        animations.push(
          el.animate(
            [
              { transform: pose(0, 0, 0, 0, 0), opacity: 1 },
              // a small outward jolt as the shard breaks loose
              { transform: pose(shard.away.x * 8, shard.away.y * 8, spin * 0.04, 0, 0), opacity: 1, offset: 0.08 },
              { transform: pose(x * 0.5, y * 0.3, spin * 0.45, tiltX * 0.45, tiltY * 0.45), opacity: 0.85, offset: 0.55 },
              { transform: pose(x, y, spin, tiltX, tiltY), opacity: 0 },
            ],
            {
              duration: random(FALL_MIN, FALL_MAX),
              delay: CRACK_TIME + shard.nearness * FALL_SPREAD + random(0, 90),
              easing: 'cubic-bezier(0.45, 0, 0.85, 0.4)', // speeds up like falling
              fill: 'forwards',
            },
          ),
        )
      })
    }

    Promise.all(animations.map((a) => a.finished))
      .then(() => {
        if (!cancelled) onDone()
      })
      .catch(() => {}) // animations cancelled on unmount

    return () => {
      cancelled = true
      animations.forEach((a) => a.cancel())
    }
  }, [reduceMotion, shards, size, onDone])

  if (reduceMotion) {
    return (
      <div ref={rootRef} className="shatter" aria-hidden="true" inert>
        <Scene width={size.width} height={size.height} light={light} />
      </div>
    )
  }

  return (
    <div ref={rootRef} className="shatter" aria-hidden="true" inert>
      {shards.map((shard) => {
        const points = shard.points.map((p) => `${p.x}px ${p.y}px`).join(', ')
        return (
          <div
            key={shard.id}
            className="shard"
            style={{
              left: shard.box.left,
              top: shard.box.top,
              width: shard.box.width,
              height: shard.box.height,
              clipPath: `polygon(${points})`,
              transformOrigin: `${shard.origin.x}px ${shard.origin.y}px`,
            }}
          >
            <Scene
              width={size.width}
              height={size.height}
              offsetX={shard.box.left}
              offsetY={shard.box.top}
              light={light}
            />
            <svg className="shard__edge" width={shard.box.width} height={shard.box.height}>
              <polygon points={shard.points.map((p) => `${p.x},${p.y}`).join(' ')} />
            </svg>
          </div>
        )
      })}
      <div className="shatter__flash" style={{ left: impact.x, top: impact.y }} />
    </div>
  )
}

// A still copy of the landing page, shifted so the shard shows its own piece.
function Scene({ width, height, offsetX = 0, offsetY = 0, light }) {
  return (
    <div className="shatter__scene" style={{ width, height, left: -offsetX, top: -offsetY }}>
      <Landing frozen light={light} />
    </div>
  )
}
