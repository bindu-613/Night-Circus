import SpiderLily from './SpiderLily.jsx'
import './Landing.css'

// Landing page: the wordmark from brand-identity.md.
// A click anywhere (or the "Step inside" button) calls onEnter.
// Stage 8 swaps the plain cut for the glass shatter.
export default function Landing({ onEnter }) {
  return (
    <section className="landing" onClick={onEnter}>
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
        onClick={(event) => {
          event.stopPropagation()
          onEnter()
        }}
      >
        Step inside
      </button>
    </section>
  )
}
