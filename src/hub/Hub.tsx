import './hub.css'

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
          <li className="hub__card">
            <div className="hub__head">
              <h2 className="hub__name">Entrosa</h2>
              <span className="hub__tag">3 a 12</span>
            </div>
            <p className="muted">
              Um de vocês não sabe a palavra. Dê dicas, descubra quem está blefando e tente adivinhar.
            </p>
            <a className="btn btn--primary btn--block hub__play" href="/entrosa">
              Jogar
            </a>
          </li>
        </ul>

        <p className="muted hub__soon">Mais jogos chegando, no mesmo visual.</p>
      </section>
    </main>
  )
}
