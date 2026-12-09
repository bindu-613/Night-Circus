import { useEffect, useRef } from 'react'

// Moves keyboard focus to the returned ref when a screen first appears,
// so keyboard and screen-reader users start in the right place.
export default function useFocusOnMount() {
  const ref = useRef(null)
  useEffect(() => {
    window.scrollTo(0, 0) // each screen starts at the top
    ref.current?.focus({ preventScroll: true })
  }, [])
  return ref
}
