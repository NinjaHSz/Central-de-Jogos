import Btn from '../../../design/Btn'
import Stamp from '../components/Stamp'
import type { Outcome, Player } from '../game/engine'

type Props = {
  players: Player[]
  word: string
  accusedId: number
  outcome: Outcome
  onBoard: () => void
}

export default function Reveal({ players, word, accusedId, outcome, onBoard }: Props) {
  const entrosas = players.filter((player) => player.role === 'entrosa').map((player) => player.name)
  const entrosaLabel = entrosas.join(' e ')
  const accusedName = players.find((player) => player.id === accusedId)?.name ?? ''

  const verdict = outcome.caught
    ? { title: 'A turma pegou.', text: `O Entrosa era ${entrosaLabel}.` }
    : entrosas.length > 1
      ? { title: `${entrosaLabel} escaparam.`, text: `${accusedName} era da turma.` }
      : { title: `${entrosaLabel} escapou.`, text: `${accusedName} era da turma.` }

  return (
    <section className="screen screen--reveal">
      <header className="screen__head">
        <span className="eyebrow">A palavra era</span>
        <h1 className="reveal__word">{word}</h1>
      </header>

      <div className="reveal__card">
        <Stamp>ENTROSA: {entrosaLabel}</Stamp>
        <h2 className="title">{verdict.title}</h2>
        <p className="muted">{verdict.text}</p>
        <p className="reveal__points">{outcome.crewWin ? 'Turma: +1 para cada' : 'Entrosa: +2'}</p>
      </div>

      <div className="screen__foot">
        <Btn block onClick={onBoard}>
          Ver placar
        </Btn>
      </div>
    </section>
  )
}
