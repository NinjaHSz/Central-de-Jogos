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
    <section className="screen screen--ars">
      <header className="screen__head">
        <span className="eyebrow">Placar</span>
        <h1 className="title">Quem escapa melhor?</h1>
        <p className="muted">Uma acusação para cada. Absolvido soma 2, advogado soma 1. Empate fica na ordem da mesa.</p>
      </header>

      <ol className="ars__board">
        {podium.map((player, index) => (
          <li className={`ars__row${index === 0 ? ' is-first' : ''}`} key={player.id}>
            <span className="ars__rank" aria-hidden="true">
              {index + 1}
            </span>
            <span className="ars__pname">{player.name}</span>
            <span className="ars__pscore">
              {player.score} {player.score === 1 ? 'ponto' : 'pontos'}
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
