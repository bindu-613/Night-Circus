import useFocusOnMount from '../hooks/useFocusOnMount.js'
import ItemImage from './ItemImage.jsx'
import './CategoryItems.css'

// One category's items as a horizontal, catalogue-style gallery:
// one full-width panel per item, snapping into place as you swipe.
export default function CategoryItems({ category, onBack }) {
  const headingRef = useFocusOnMount()
  const total = category.items.length

  return (
    <main className="category-items">
      <div className="category-items__top">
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
      </div>

      <section
        className="gallery"
        aria-label={`${category.name}: ${total} items`}
        tabIndex={0}
      >
        {category.items.map((item, index) => (
          <article
            key={item.id}
            className="panel"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${total}`}
          >
            <div className="panel__inner">
              <ItemImage item={item} />

              <div className="panel__text">
                <p className="nc-label panel__count">
                  {String(index + 1).padStart(2, '0')}
                  <span className="panel__count-total"> / {String(total).padStart(2, '0')}</span>
                </p>
                <h2 className="panel__name">{item.name}</h2>
                <p className="panel__description">{item.description}</p>
                {item.price && <p className="panel__price">{item.price}</p>}
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}
