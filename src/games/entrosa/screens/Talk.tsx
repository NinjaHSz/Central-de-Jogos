import Btn from '../../../design/Btn'
import Timer from '../components/Timer'
import type { Mode, Player } from '../game/engine'

type Props = {
  players: Player[]
  order: number[]
  endsAt: number
  seconds: number
  mode: Mode
  onVote: () => void
}

export default function Talk({ players, order, endsAt, seconds, mode, onVote }: Props) {
  const byId = new Map(players.map((player) => [player.id, player.name]))
  const first = byId.get(order[0] ?? -1)
  const timed = seconds > 0
  const assassin = mode !== 'classico'

  return (
    <section className="screen screen--talk">
      <header className="screen__head">
        <span className="eyebrow">{assassin ? 'Tempo de Kill' : 'Discussão'}</span>
        <h1 className="title">{assassin ? 'Achem o Entrosa' : 'Uma dica por pessoa'}</h1>
      </header>

      {timed ? (
        <Timer endsAt={endsAt} totalMs={seconds * 1000} onTimeUp={onVote} />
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
        {assassin ? null : (
          <p className="muted">Sem falar a palavra. Ninguém precisa ser sincero.</p>
        )}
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
