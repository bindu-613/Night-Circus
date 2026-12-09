import { useState } from 'react'
import Landing from './components/Landing.jsx'
import Categories from './components/Categories.jsx'
import CategoryItems from './components/CategoryItems.jsx'
import menu from './data/menu.json'

export default function App() {
  const [entered, setEntered] = useState(false)
  const [openCategoryId, setOpenCategoryId] = useState(null)
  const [lastCategoryId, setLastCategoryId] = useState(null)

  if (!entered) {
    return <Landing onEnter={() => setEntered(true)} />
  }

  const openCategory = menu.categories.find((c) => c.id === openCategoryId)

  if (openCategory) {
    return (
      <CategoryItems
        category={openCategory}
        onBack={() => {
          setLastCategoryId(openCategory.id)
          setOpenCategoryId(null)
        }}
      />
    )
  }

  return (
    <Categories
      categories={menu.categories}
      onChoose={setOpenCategoryId}
      returnFocusId={lastCategoryId}
    />
  )
}
