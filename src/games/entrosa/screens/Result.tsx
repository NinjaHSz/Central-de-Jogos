import Btn from '../../../design/Btn'
import type { Elimination, Player } from '../game/engine'
import { roleLabel } from '../game/engine'

type Props = {
  players: Player[]
  result: Elimination
  round: number
  onNext: () => void
  onNewGame: () => void
}

export default function Result({ players, result, round, onNext, onNewGame }: Props) {
  const eliminated = players.find((player) => player.id === result.eliminatedId)
  const over = result.status !== 'continue'
  const variant =
    result.status === 'entrosa-win'
      ? 'entrosa-win'
      : result.status === 'entrosa-out'
        ? 'entrosa-out'
        : !result.skipped && result.role !== 'entrosa'
          ? 'expelled'
          : 'null'

  let title = 'Ninguém saiu.'
  let text = 'Voto nulo. O Entrosa continua escondido no grupo.'
  if (!result.skipped && eliminated) {
    title = `${eliminated.name} saiu.`
    text =
      result.role === 'entrosa'
        ? 'Era o Entrosa. A turma pegou.'
        : result.role === 'resenha'
          ? 'Era a Resenha. O Entrosa continua solto.'
          : 'Era Beta. O Entrosa continua solto.'
  }
  if (result.status === 'entrosa-out') {
    title = 'A turma pegou o Entrosa.'
    text = `${eliminated?.name ?? 'O Entrosa'} estava entre vocês desde o começo.`
  }
  if (result.status === 'entrosa-win') {
    title = 'O Entrosa venceu.'
    text = 'Agora restou mais assassino do que gente de bem.'
  }

  return (
    <section className={`screen screen--result result--${variant}`}>
      {variant === 'entrosa-win' ? <div className="result__fx result__fx--win" aria-hidden="true" /> : null}
      {variant === 'expelled' ? <div className="result__fx result__fx--slash" aria-hidden="true" /> : null}
      <header className="screen__head">
        <span className="eyebrow">Rodada {round}</span>
        <h1 className="title">{title}</h1>
        <p className="muted">{text}</p>
      </header>

      {over ? (
        <div className="result__roles">
          <span className="eyebrow">Era assim</span>
          <ol className="roles">
            {players.map((player) => (
              <li className="roles__row" key={player.id}>
                <span className={player.eliminated ? 'roles__out' : undefined}>{player.name}</span>
                <span className={`role role--${player.role}`}>{roleLabel(player.role)}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <div className="result__card">
          <span className="eyebrow">Segredo</span>
          <p className="muted">
            O Entrosa continua escondido. Só no fim do jogo os papéis aparecem.
          </p>
        </div>
      )}

      <div className="screen__foot">
        {over ? (
          <Btn block onClick={onNewGame}>
            Novo jogo
          </Btn>
        ) : (
          <Btn block onClick={onNext}>
            Próxima rodada
          </Btn>
        )}
      </div>
    </section>
  )
}
