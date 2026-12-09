import { useCallback, useEffect, useRef, useState } from 'react'
import useFocusOnMount from '../hooks/useFocusOnMount.js'
import ItemImage from './ItemImage.jsx'
import GalleryArrow from './GalleryArrow.jsx'
import './CategoryItems.css'

// One category's items as a horizontal, catalogue-style gallery:
// one full-width panel per item, snapping into place as you swipe.
// On laptops, brass arrows sit on each edge; arrow keys work everywhere.
export default function CategoryItems({ category, onBack }) {
  const headingRef = useFocusOnMount()
  const galleryRef = useRef(null)
  const indexRef = useRef(0)
  const settleTimer = useRef(null)
  const [index, setIndex] = useState(0)
  const total = category.items.length

  const showIndex = (i) => {
    indexRef.current = i
    setIndex(i)
  }

  // Scroll to an item. Updates the index straight away, so repeated
  // presses during a smooth scroll keep counting from the right place.
  const goTo = useCallback(
    (i) => {
      const gallery = galleryRef.current
      if (!gallery) return
      const target = Math.max(0, Math.min(total - 1, i))
      showIndex(target)
      gallery.scrollTo({ left: target * gallery.clientWidth })
    },
    [total],
  )

  // After a swipe or trackpad scroll settles, work out which item is showing.
  const handleScroll = () => {
    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => {
      const gallery = galleryRef.current
      if (!gallery) return
      const current = Math.round(gallery.scrollLeft / gallery.clientWidth)
      if (current !== indexRef.current) showIndex(current)
    }, 120)
  }

  useEffect(() => () => clearTimeout(settleTimer.current), [])

  // Left/right arrow keys (and Home/End) move between items.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const moves = {
        ArrowRight: indexRef.current + 1,
        ArrowLeft: indexRef.current - 1,
        Home: 0,
        End: total - 1,
      }
      if (!(event.key in moves)) return
      event.preventDefault() // stop the browser's own small scroll
      goTo(moves[event.key])
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goTo, total])

  const current = category.items[index]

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

      <div className="gallery-frame">
        <section
          ref={galleryRef}
          className="gallery"
          aria-label={`${category.name}: ${total} items. Use the left and right arrow keys to move between them.`}
          tabIndex={0}
          onScroll={handleScroll}
        >
          {category.items.map((item, i) => (
            <article
              key={item.id}
              className="panel"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${total}`}
            >
              <div className="panel__inner">
                <ItemImage item={item} />

                <div className="panel__text">
                  <p className="nc-label panel__count">
                    {String(i + 1).padStart(2, '0')}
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

        <GalleryArrow
          direction="previous"
          atEnd={index === 0}
          onClick={() => goTo(indexRef.current - 1)}
        />
        <GalleryArrow
          direction="next"
          atEnd={index === total - 1}
          onClick={() => goTo(indexRef.current + 1)}
        />
      </div>

      {/* Tells screen-reader users which item is now showing */}
      <p className="visually-hidden" aria-live="polite">
        {`${index + 1} of ${total}: ${current.name}`}
      </p>
    </main>
  )
}
