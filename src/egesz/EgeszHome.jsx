import { MoneyToken } from '../components/MoneyCards/MoneyCards'
import './Egesz.css'

const GAMES = [
  { label: 'Bevezető: készpénz és adósság', view: 'egesz-bevezeto' },
  { label: '1. Pozitív szám hozzáadása', view: 'egesz-pozitiv-hozzaadas' },
  { label: '2. Pozitív szám kivonása', view: 'egesz-pozitiv-kivonas' },
  { label: '3. Negatív szám hozzáadása', view: 'egesz-negativ-hozzaadas' },
  { label: '4. Negatív szám kivonása', view: 'egesz-negativ-kivonas' },
]

/** The menu of "A nagy pénzszerzés": the intro game, then the four operations in textbook order. */
function EgeszHome() {
  return (
    <div className="app-shell">
      <a className="back-link" href="./">
        ← Vissza a főoldalra
      </a>

      <header className="egesz-home-header">
        <h1>Egész számok összeadása, kivonása</h1>
        <p className="egesz-home-subtitle">
          A nagy pénzszerzés — <MoneyToken kind="cash" small /> készpénz és <MoneyToken kind="debt" small /> adósság
          kártyákkal
        </p>
      </header>

      <nav aria-label="Játékok">
        <ul className="task-nav egesz-home-nav">
          {GAMES.map((game) => (
            <li key={game.view}>
              <a className="task-nav-item" href={`?view=${game.view}`}>
                {game.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export default EgeszHome
