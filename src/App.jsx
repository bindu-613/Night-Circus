import { useEffect, useRef, useState } from 'react'
import Landing from './components/Landing.jsx'
import menu from './data/menu.json'

export default function App() {
  const [entered, setEntered] = useState(false)

  if (!entered) {
    return <Landing onEnter={() => setEntered(true)} />
  }

  return <MenuCheck />
}

// Stage 2 placeholder: plain list of every item. Replaced in Stages 4–5.
function MenuCheck() {
  const headingRef = useRef(null)

  // Move keyboard focus to the new screen after leaving the landing page
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <main className="menu-check">
      <h1 ref={headingRef} tabIndex={-1} className="visually-hidden">
        The menu
      </h1>
      {menu.categories.map((category) => (
        <section key={category.id}>
          <h2>
            {category.numeral}. {category.name}
          </h2>
          <p className="subtitle">{category.subtitle}</p>
          <ol>
            {category.items.map((item) => (
              <li key={item.id}>
                <strong>{item.name}</strong>: {item.description}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  )
}
