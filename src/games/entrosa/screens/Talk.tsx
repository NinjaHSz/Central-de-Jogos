import Btn from '../../../design/Btn'
import Timer from '../components/Timer'
import type { Player } from '../game/engine'

type Props = {
  players: Player[]
  order: number[]
  endsAt: number
  minutes: number
  onVote: () => void
}

export default function Talk({ players, order, endsAt, minutes, onVote }: Props) {
  const byId = new Map(players.map((player) => [player.id, player.name]))
  const first = byId.get(order[0] ?? -1)
  const timed = minutes > 0

  return (
    <section className="screen screen--talk">
      <header className="screen__head">
        <span className="eyebrow">Discussão</span>
        <h1 className="title">Uma dica por pessoa</h1>
      </header>

      {timed ? (
        <Timer endsAt={endsAt} totalMs={minutes * 60_000} onTimeUp={onVote} />
      ) : (
        <div className="timer timer--free">
          <div className="timer__clock" aria-hidden="true">
            ∞
          </div>
          <p className="muted">Sem cronômetro. Vão até cansar — ou até alguém entregar.</p>
        </div>
      )}

      <div className="talk__next">
        <span className="eyebrow">Começa</span>
        <p className="talk__name">{first}</p>
        <p className="muted">Sem falar a palavra. Ninguém precisa ser sincero.</p>
      </div>

      <ol className="order">
        {order.map((id, index) => (
          <li className="order__item" key={id}>
            <span className="order__index" aria-hidden="true">
              {index + 1}
            </span>
            {byId.get(id)}
          </li>
        ))}
      </ol>

      <div className="screen__foot">
        <Btn block onClick={onVote}>
          Ir para a votação
        </Btn>
      </div>
    </section>
  )
}
