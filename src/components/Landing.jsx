import SpiderLily from './SpiderLily.jsx'
import './Landing.css'

// Landing page: the wordmark from brand-identity.md.
// A click anywhere (or the "Step inside" button) calls onEnter with the
// point to shatter from. `frozen` renders a still copy for the shards.
export default function Landing({ onEnter, frozen = false }) {
  const enterFromPointer = (event) => {
    // Keyboard presses have no pointer position: break from the centre.
    const fromKeyboard = event.detail === 0
    onEnter({
      x: fromKeyboard ? window.innerWidth / 2 : event.clientX,
      y: fromKeyboard ? window.innerHeight / 2 : event.clientY,
    })
  }

  return (
    <section
      className={frozen ? 'landing landing--frozen' : 'landing'}
      onClick={frozen ? undefined : enterFromPointer}
    >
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
