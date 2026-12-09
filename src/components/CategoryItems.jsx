import { useCallback, useEffect, useRef, useState } from 'react'
import useFocusOnMount from '../hooks/useFocusOnMount.js'
import ItemImage from './ItemImage.jsx'
import GalleryArrow from './GalleryArrow.jsx'
import './CategoryItems.css'

// How faded an item gets once you've fully moved past it (0 = gone, 1 = solid).
const MIN_FADE = 0.18

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

// The scroll position that puts panel `i` in the centre of the gallery.
function scrollPositionFor(gallery, i) {
  const panel = gallery.children[i]
  return panel.offsetLeft - (gallery.clientWidth - panel.offsetWidth) / 2
}

// Which panel is closest to the centre of the gallery right now.
function nearestPanel(gallery) {
  const viewCentre = gallery.scrollLeft + gallery.clientWidth / 2
  let nearest = 0
  let smallest = Infinity
  Array.from(gallery.children).forEach((panel, i) => {
    const distance = Math.abs(panel.offsetLeft + panel.offsetWidth / 2 - viewCentre)
    if (distance < smallest) {
      smallest = distance
      nearest = i
    }
  })
  return nearest
}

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

  const fadeFrame = useRef(null)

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
      gallery.scrollTo({ left: scrollPositionFor(gallery, target) })
    },
    [total],
  )

  // Fade each item you've moved past. Runs once per frame while scrolling,
  // so it follows your finger or the arrow's glide exactly.
  const updateFades = useCallback(() => {
    fadeFrame.current = null
    const gallery = galleryRef.current
    if (!gallery) return
    const viewCentre = gallery.scrollLeft + gallery.clientWidth / 2
    for (const panel of gallery.children) {
      const panelCentre = panel.offsetLeft + panel.offsetWidth / 2
      // how many panel-widths this item sits to the left of centre
      const passed = (viewCentre - panelCentre) / panel.offsetWidth
      const fade = 1 - (1 - MIN_FADE) * clamp(passed, 0, 1)
      panel.style.setProperty('--fade', fade.toFixed(3))
    }
  }, [])

  const handleScroll = () => {
    if (fadeFrame.current === null) {
      fadeFrame.current = requestAnimationFrame(updateFades)
    }

    // After a swipe or trackpad scroll settles, work out which item is showing.
    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => {
      const gallery = galleryRef.current
      if (!gallery) return
      const current = nearestPanel(gallery)
      if (current !== indexRef.current) showIndex(current)
    }, 120)
  }

  // Set the fades on arrival and whenever the window is resized.
  useEffect(() => {
    updateFades()
    window.addEventListener('resize', updateFades)
    return () => {
      window.removeEventListener('resize', updateFades)
      clearTimeout(settleTimer.current)
      cancelAnimationFrame(fadeFrame.current)
    }
  }, [updateFades])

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
      event.preventDefault() // stop the browser's own small scroll
      goTo(moves[event.key])
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goTo, total, onBack])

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
          aria-label={`${category.name}: ${total} items. Use the left and right arrow keys to move between them, and Escape to go back.`}
          tabIndex={0}
          onScroll={handleScroll}
        >
          {category.items.map((item, i) => (
            <article
              key={item.id}
              className={i === index ? 'panel' : 'panel panel--away'}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${total}`}
              onClick={() => {
                if (i !== indexRef.current) goTo(i)
              }}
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
