import './GalleryArrow.css'

// A brass hairline arrow on the gallery's edge. Shown only on devices with
// a mouse or trackpad; touch screens swipe instead.
// At either end it dims and does nothing, but stays focusable so keyboard
// focus is never lost.
export default function GalleryArrow({ direction, atEnd, onClick }) {
  const isNext = direction === 'next'

  return (
    <button
      type="button"
      className={`gallery-arrow gallery-arrow--${direction}`}
      aria-label={isNext ? 'Next item' : 'Previous item'}
      aria-disabled={atEnd}
      onClick={() => {
        if (!atEnd) onClick()
      }}
    >
      <svg viewBox="0 0 64 32" aria-hidden="true" focusable="false">
        {/* hairline shaft, a fine chevron head, and a small brass bead at the tail */}
        <path d="M58 16 H8 M18 6 L8 16 L18 26" />
        <circle cx="60" cy="16" r="1.6" />
      </svg>
    </button>
  )
}
