import useFocusOnMount from '../hooks/useFocusOnMount.js'
import './CategoryItems.css'

// One category's items. A plain list for now; Stage 5 turns it into
// the horizontal gallery.
export default function CategoryItems({ category, onBack }) {
  const headingRef = useFocusOnMount()

  return (
    <main className="category-items">
      <button type="button" className="nc-label back-button" onClick={onBack}>
        <span aria-hidden="true">←</span> All tents
      </button>

      <header className="category-items__header">
        <p className="nc-label category-items__eyebrow">
          {category.numeral} · {category.subtitle}
        </p>
        <h1 ref={headingRef} tabIndex={-1} className="category-items__title">
          {category.name}
        </h1>
      </header>

      <ol className="category-items__list">
        {category.items.map((item) => (
          <li key={item.id}>
            <h2>{item.name}</h2>
            <p>{item.description}</p>
          </li>
        ))}
      </ol>
    </main>
  )
}
