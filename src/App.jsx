import { useCallback, useState } from 'react'
import Landing from './components/Landing.jsx'
import Categories from './components/Categories.jsx'
import CategoryItems from './components/CategoryItems.jsx'
import Shatter from './components/Shatter.jsx'
import Footer from './components/Footer.jsx'
import menu from './data/menu.json'

export default function App() {
  const [entered, setEntered] = useState(false)
  // where the landing page was struck; null once the shards have fallen
  const [impact, setImpact] = useState(null)
  const [openCategoryId, setOpenCategoryId] = useState(null)
  const [lastCategoryId, setLastCategoryId] = useState(null)

  // Must stay the same function between renders, or the shatter would restart.
  const endShatter = useCallback(() => setImpact(null), [])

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

  const openCategory = menu.categories.find((c) => c.id === openCategoryId)

  const screen = openCategory ? (
    <CategoryItems
      category={openCategory}
      onBack={() => {
        setLastCategoryId(openCategory.id)
        setOpenCategoryId(null)
      }}
    />
  ) : (
    <>
      <Categories
        categories={menu.categories}
        onChoose={setOpenCategoryId}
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
