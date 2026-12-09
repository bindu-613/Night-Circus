import { useCallback, useEffect, useRef, useState } from 'react'
import Landing from './components/Landing.jsx'
import Categories from './components/Categories.jsx'
import CategoryItems from './components/CategoryItems.jsx'
import Shatter from './components/Shatter.jsx'
import Footer from './components/Footer.jsx'
import menu from './data/menu.json'

const SITE_TITLE = 'The Night Circus'

export default function App() {
  const [entered, setEntered] = useState(false)
  // where the landing page was struck; null once the shards have fallen
  const [impact, setImpact] = useState(null)
  const [openCategoryId, setOpenCategoryId] = useState(null)
  const [lastCategoryId, setLastCategoryId] = useState(null)
  const openRef = useRef(null)

  // Must stay the same function between renders, or the shatter would restart.
  const endShatter = useCallback(() => setImpact(null), [])

  // Opening a category adds a step to the browser's history (the address
  // stays the same), so the Back button or a phone's back gesture returns
  // to the categories instead of leaving the site.
  const showCategory = (id) => {
    if (openRef.current && openRef.current !== id) setLastCategoryId(openRef.current)
    openRef.current = id
    setOpenCategoryId(id)
  }

  useEffect(() => {
    // A reload starts on the landing page, so forget any step left over.
    if (window.history.state?.category) window.history.replaceState(null, '')

    const onPopState = (event) => showCategory(event.state?.category ?? null)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const chooseCategory = (id) => {
    window.history.pushState({ category: id }, '')
    showCategory(id)
  }

  // "All tents", Escape and the browser's Back button all go the same way.
  const leaveCategory = () => window.history.back()

  const openCategory = menu.categories.find((c) => c.id === openCategoryId)

  // The tab title follows the screen, which also helps screen-reader users.
  useEffect(() => {
    document.title = openCategory ? `${openCategory.name} · ${SITE_TITLE}` : SITE_TITLE
  }, [openCategory])

  if (!entered) {
    return (
      <Landing
        onEnter={(point) => {
          setImpact(point)
          setEntered(true)
        }}
      />
    )
  }

  const screen = openCategory ? (
    <CategoryItems category={openCategory} onBack={leaveCategory} />
  ) : (
    <>
      <Categories
        categories={menu.categories}
        onChoose={chooseCategory}
        returnFocusId={lastCategoryId}
      />
      <Footer />
    </>
  )

  return (
    <>
      {screen}
      {/* The landing page breaking away, on top of the screen beneath */}
      {impact && <Shatter impact={impact} onDone={endShatter} />}
    </>
  )
}
