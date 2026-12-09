import { useRef } from 'react'
import SpiderLily from './SpiderLily.jsx'
import './Landing.css'

// Where the lamplight rests before the cursor moves (percent of the screen)
export const RESTING_LIGHT = { x: 50, y: 44 }

// Landing page: the wordmark from brand-identity.md, in the dark, with a
// small pool of lamplight that follows the cursor.
// A click anywhere (or the "Step inside" button) calls onEnter with the
// point to shatter from. `frozen` renders a still copy for the shards,
// lit at `light`.
export default function Landing({ onEnter, frozen = false, light = RESTING_LIGHT }) {
  const rootRef = useRef(null)

  const enterFromPointer = (event) => {
    // Keyboard presses have no pointer position: break from the centre.
    const fromKeyboard = event.detail === 0
    onEnter({
      x: fromKeyboard ? window.innerWidth / 2 : event.clientX,
      y: fromKeyboard ? window.innerHeight / 2 : event.clientY,
    })
  }

  // Moves the lamplight by setting CSS variables, so React doesn't re-render.
  const followCursor = (event) => {
    const root = rootRef.current
    const r = root.getBoundingClientRect()
    root.style.setProperty('--light-x', `${(((event.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
    root.style.setProperty('--light-y', `${(((event.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
  }

  return (
    <section
      ref={rootRef}
      className={frozen ? 'landing landing--frozen' : 'landing'}
      style={{ '--light-x': `${light.x}%`, '--light-y': `${light.y}%` }}
      onClick={frozen ? undefined : enterFromPointer}
      onPointerMove={frozen ? undefined : followCursor}
    >
      {/* Whispers scattered in the dark, found as the light passes */}
      <p className="landing__whisper landing__whisper--brews">Dark brews</p>
      <p className="landing__whisper landing__whisper--sweets">Haunted sweets</p>
      <p className="landing__whisper landing__whisper--lily">One red spider lily</p>
      <p className="nc-label landing__hours">Nightly · 7 pm – 4 am</p>

      <div className="wordmark">
        <p className="wordmark__the" aria-hidden="true">The</p>
        <h1 className="wordmark__name">
          <span className="visually-hidden">The </span>Night Circus
        </h1>
        <div className="wordmark__divider" aria-hidden="true">
          <span className="wordmark__rule" />
          <SpiderLily size={34} />
          <span className="wordmark__rule" />
        </div>
        <p className="wordmark__sub" lang="fr">Le Cirque des Rêves</p>
      </div>

      {/* The dark, with a hole of lamplight where the cursor is */}
      <div className="landing__dark" aria-hidden="true" />

      <button
        type="button"
        className="landing__enter"
        tabIndex={frozen ? -1 : undefined}
        onClick={(event) => {
          event.stopPropagation()
          if (!frozen) enterFromPointer(event)
        }}
      >
        Step inside
      </button>
    </section>
  )
}
