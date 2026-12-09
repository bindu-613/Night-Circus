import { useEffect, useRef } from 'react'
import SpiderLily from './SpiderLily.jsx'
import useFocusOnMount from '../hooks/useFocusOnMount.js'
import './Categories.css'

// The five menu categories, presented as tents to choose between.
// returnFocusId: the category just left, so focus goes back to its button.
export default function Categories({ categories, onChoose, returnFocusId }) {
  const headingRef = useFocusOnMount()
  const buttonRefs = useRef({})

  useEffect(() => {
    if (returnFocusId) buttonRefs.current[returnFocusId]?.focus()
  }, [returnFocusId])

  return (
    <main className="categories">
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
        <p className="categories__whisper">Choose one, and step closer.</p>
      </header>

      <ul className="categories__list">
        {categories.map((category) => (
          <li key={category.id}>
            <button
              type="button"
              className="category"
              ref={(el) => (buttonRefs.current[category.id] = el)}
              onClick={() => onChoose(category.id)}
            >
              <span className="category__numeral" aria-hidden="true">
                {category.numeral}
              </span>
              <span className="category__name">{category.name}</span>
              <span className="nc-label category__subtitle">{category.subtitle}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
