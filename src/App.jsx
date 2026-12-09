import menu from './data/menu.json'

// Stage 2 check: every item read from menu.json. Replaced in Stages 3–5.
export default function App() {
  return (
    <main className="menu-check">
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
