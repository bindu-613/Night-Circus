import { useEffect, useRef } from 'react'
import SpiderLily from './SpiderLily.jsx'
import useFocusOnMount from '../hooks/useFocusOnMount.js'
import '../curtain/curtain.js' // sets window.NightCurtains
import './Categories.css'

// Peak heights, so the middle tent stands tallest (only when all five share one row)
const PEAKS = [0.78, 0.94, 1.12, 0.94, 0.78]

// The five menu categories, presented as striped tents to choose between.
// returnFocusId: the category just left, so focus goes back to its button.
export default function Categories({ categories, onChoose, returnFocusId }) {
  const headingRef = useFocusOnMount()
  const buttonRefs = useRef({})
  const curtainsRef = useRef(null)

  // Torn curtains and failing fairy lights, hung behind the tents.
  // middle: how far (px) they hang above the heading; the top padding in
  // Categories.css keeps the heading below them.
  useEffect(() => {
    const curtains = window.NightCurtains.mount(curtainsRef.current, { middle: 95 })
    return () => curtains.destroy()
  }, [])

  useEffect(() => {
    if (returnFocusId) buttonRefs.current[returnFocusId]?.focus()
  }, [returnFocusId])

  return (
    <main className="categories">
      <div ref={curtainsRef} className="categories__curtains" aria-hidden="true" />
      <header className="categories__header">
        <p className="nc-label categories__eyebrow">The Menu</p>
        <h1 ref={headingRef} tabIndex={-1} className="categories__title">
          Five tents stand open
        </h1>
        <div className="categories__divider" aria-hidden="true">
          <span />
          <SpiderLily size={26} />
          <span />
        </div>
        <p className="categories__whisper">Choose one, and step closer</p>
      </header>

      <ul className="tents">
        {categories.map((category, i) => (
          <li key={category.id}>
            <button
              type="button"
              className="tent"
              style={{ '--peak-wide': PEAKS[i % PEAKS.length] }}
              ref={(el) => (buttonRefs.current[category.id] = el)}
              onClick={() => onChoose(category.id)}
            >
              <span className="tent__roof" aria-hidden="true" />
              <span className="tent__bunting" aria-hidden="true" />
              <span className="tent__body">
                <span className="tent__numeral" aria-hidden="true">
                  {category.numeral}
                </span>
                <span className="tent__name">{category.name}</span>
                <span className="nc-label tent__subtitle">{category.subtitle}</span>
                <span className="nc-label tent__enter" aria-hidden="true">
                  Enter →
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
