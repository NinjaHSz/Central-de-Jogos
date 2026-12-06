import Btn from '../../../design/Btn'
import { ranking, type Player } from '../game/engine'

type Props = {
  players: Player[]
  onAgain: () => void
  onChangePlayers: () => void
}

export default function Board({ players, onAgain, onChangePlayers }: Props) {
  const podium = ranking(players)

  return (
    <section className="screen screen--qse">
      <header className="screen__head">
        <span className="eyebrow">Placar</span>
        <h1 className="title">Quem adivinha mais?</h1>
        <p className="muted">Um turno cada. Empate fica na ordem da mesa.</p>
      </header>

      <ol className="qse__board">
        {podium.map((player, index) => (
          <li className={`qse__row${index === 0 ? ' is-first' : ''}`} key={player.id}>
            <span className="qse__rank" aria-hidden="true">
              {index + 1}
            </span>
            <span className="qse__pname">{player.name}</span>
            <span className="qse__pscore">
              {player.score} {player.score === 1 ? 'acerto' : 'acertos'}
            </span>
          </li>
        ))}
      </ol>

      <div className="screen__foot">
        <Btn block onClick={onAgain}>
          Jogar de novo
        </Btn>
        <Btn variant="ghost" block onClick={onChangePlayers}>
          Trocar turma
        </Btn>
      </div>
    </section>
  )
}
