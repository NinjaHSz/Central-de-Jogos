import './hub.css'
import { GAMES, routeOf } from '../games/registry'

export default function Hub() {
  return (
    <main className="app">
      <section className="screen">
        <header className="screen__head">
          <p className="eyebrow">Game Central</p>
          <h1 className="title">Qual jogo hoje?</h1>
          <p className="muted">Um celular na roda, todo mundo joga junto.</p>
        </header>

        <ul className="hub">
          {GAMES.map((game) => (
            <li className="hub__card" key={game.slug}>
              <div className="hub__head">
                <h2 className="hub__name">{game.title}</h2>
                <span className="hub__tag">{game.players}</span>
              </div>
              <p className="muted">{game.description}</p>
              <a className="btn btn--primary btn--block hub__play" href={routeOf(game)}>
                Jogar
              </a>
            </li>
          ))}
        </ul>

        <p className="muted hub__soon">Mais jogos chegando, no mesmo visual.</p>
      </section>
    </main>
  )
}
