import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import useFocusOnMount from '../hooks/useFocusOnMount.js'
import ItemImage from './ItemImage.jsx'
import GalleryArrow from './GalleryArrow.jsx'
import SpiderLily from './SpiderLily.jsx'
import './CategoryItems.css'

const GAP = 36 // space between tickets, in px
const SWIPE = 40 // how far a swipe must travel to count, in px
const PHONE = 600 // narrower than this, tickets stack and arrows hide

const pad = (n) => String(n).padStart(2, '0')

// One category's items as a row of admission tickets that slides sideways.
// The current ticket sits straight in the centre; the ones you've passed
// fade into the dark, and the ones ahead lean a little, waiting.
// Arrows on laptops, swipes on phones, arrow keys everywhere.
// `number` is the category's position in the menu, for the ticket numbers.
export default function CategoryItems({ category, number, onBack }) {
  const headingRef = useFocusOnMount()
  const frameRef = useRef(null)
  const indexRef = useRef(0)
  const swipeStart = useRef(null)
  const [index, setIndex] = useState(0)
  const [width, setWidth] = useState(() => window.innerWidth)
  const total = category.items.length

  const goTo = useCallback(
    (i) => {
      const target = Math.max(0, Math.min(total - 1, i))
      indexRef.current = target
      setIndex(target)
    },
    [total],
  )

  // The tickets are sized from the gallery's width
  useLayoutEffect(() => {
    const measure = () => setWidth(frameRef.current?.clientWidth || window.innerWidth)
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // Left/right arrow keys (and Home/End) move between items; Escape goes back.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key === 'Escape') {
        onBack()
        return
      }
      const moves = {
        ArrowRight: indexRef.current + 1,
        ArrowLeft: indexRef.current - 1,
        Home: 0,
        End: total - 1,
      }
      if (!(event.key in moves)) return
      event.preventDefault()
      goTo(moves[event.key])
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goTo, total, onBack])

  const phone = width < PHONE
  const ticketWidth = phone ? width * 0.84 : Math.min(width * 0.74, width - 200, 760)
  const offset = (width - ticketWidth) / 2 - index * (ticketWidth + GAP)
  const current = category.items[index]

  return (
    <main className="category-items">
      <div className="category-items__bar">
        <button type="button" className="nc-label back-button" onClick={onBack}>
          <span aria-hidden="true">←</span> All tents
        </button>
        <p className="nc-label category-items__count" aria-hidden="true">
          {pad(index + 1)} / {pad(total)}
        </p>
      </div>

      <header className="category-items__header">
        <p className="nc-label category-items__eyebrow">
          {category.numeral} · {category.subtitle}
        </p>
        <h1 ref={headingRef} tabIndex={-1} className="category-items__title">
          {category.name}
        </h1>
      </header>

      <section
        ref={frameRef}
        className={phone ? 'gallery gallery--phone' : 'gallery'}
        aria-label={`${category.name}: ${total} items. Use the left and right arrow keys to move between them, and Escape to go back.`}
        tabIndex={0}
        onPointerDown={(e) => (swipeStart.current = e.clientX)}
        onPointerUp={(e) => {
          if (swipeStart.current === null) return
          const dx = e.clientX - swipeStart.current
          swipeStart.current = null
          if (Math.abs(dx) > SWIPE) goTo(indexRef.current + (dx < 0 ? 1 : -1))
        }}
        onPointerCancel={() => (swipeStart.current = null)}
      >
        <div className="gallery__track" style={{ transform: `translateX(${offset}px)` }}>
          {category.items.map((item, i) => {
            const state = i === index ? 'current' : i < index ? 'past' : 'ahead'
            return (
              <article
                key={item.id}
                className={`ticket ticket--${state} ${i % 2 ? 'ticket--lean-right' : 'ticket--lean-left'}`}
                style={{ width: ticketWidth, marginRight: GAP }}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${total}`}
                aria-hidden={i !== index}
                onClick={() => {
                  if (i !== indexRef.current) goTo(i)
                }}
              >
                <div className="ticket__picture">
                  <ItemImage item={item} fill />
                </div>

                <div className="ticket__text">
                  <p className="nc-label ticket__issuer" lang="fr">Le Cirque des Rêves</p>
                  <h2 className="ticket__name">{item.name}</h2>
                  <p className="ticket__description">{item.description}</p>
                  <p className="nc-label ticket__serial">
                    Dusk → Dawn · No. {pad(13 + number * total + i).padStart(4, '0')}
                  </p>
                </div>

                <div className="ticket__stub">
                  <span className="ticket__admit">Admit</span>
                  <span className="nc-label ticket__one">One</span>
                  {item.price ? (
                    <span className="ticket__price">
                      <span className="visually-hidden">Price: </span>
                      {item.price}
                    </span>
                  ) : (
                    <span className="ticket__price" aria-hidden="true">{pad(i + 1)}</span>
                  )}
                </div>
              </article>
            )
          })}
        </div>

        {!phone && (
          <>
            <GalleryArrow direction="previous" atEnd={index === 0} onClick={() => goTo(indexRef.current - 1)} />
            <GalleryArrow direction="next" atEnd={index === total - 1} onClick={() => goTo(indexRef.current + 1)} />
          </>
        )}
      </section>

      <p className="category-items__hint">
        <SpiderLily size={22} />
        {phone ? 'Swipe through the tickets' : 'Use the arrows, or the arrow keys'}
      </p>

      {/* Tells screen-reader users which item is now showing */}
      <p className="visually-hidden" aria-live="polite">
        {`${index + 1} of ${total}: ${current.name}${current.price ? `, ${current.price}` : ''}`}
      </p>
    </main>
  )
}
