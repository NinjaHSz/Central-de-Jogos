import { useState } from 'react'
import Btn from '../../../design/Btn'
import Stamp from '../components/Stamp'
import type { Outcome, Player } from '../game/engine'

type Props = {
  players: Player[]
  word: string
  accusedId: number
  outcome: Outcome
  lastChance: boolean
  guess: string
  guessDone: boolean
  onGuess: (value: string) => void
  onBoard: () => void
}

export default function Reveal({
  players,
  word,
  accusedId,
  outcome,
  lastChance,
  guess,
  guessDone,
  onGuess,
  onBoard,
}: Props) {
  const [value, setValue] = useState(guess)

  const entrosas = players.filter((player) => player.entrosa).map((player) => player.name)
  const entrosaLabel = entrosas.join(' e ')
  const accusedName = players.find((player) => player.id === accusedId)?.name ?? ''
  const guesser = players.find((player) => player.id === outcome.guesserId)
  const showGuess = lastChance && guesser !== undefined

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

      {lastChance && guesser ? (
        <form
          className="guess"
          onSubmit={(event) => {
            event.preventDefault()
            if (!guessDone && value.trim()) onGuess(value)
          }}
        >
          <span className="field__label">Última chance de {guesser.name}</span>
          {guessDone ? (
            <p className={`guess__result${outcome.guessCorrect ? ' guess__result--hit' : ''}`}>
              {outcome.guessCorrect
                ? `Acertou! ${guesser.name} descobriu a palavra.`
                : `Errou. O palpite foi “${guess}”.`}
            </p>
          ) : (
            <>
              <input
                className="input"
                value={value}
                autoComplete="off"
                maxLength={60}
                placeholder="qual é a palavra?"
                aria-label="Palpite da palavra"
                onChange={(event) => setValue(event.target.value)}
              />
              <Btn block type="submit" disabled={!value.trim()}>
                Enviar palpite
              </Btn>
            </>
          )}
        </form>
      ) : null}

      <div className="screen__foot">
        <Btn block variant={showGuess && !guessDone ? 'ghost' : 'primary'} onClick={onBoard}>
          {showGuess && !guessDone ? 'Pular e ver placar' : 'Ver placar'}
        </Btn>
      </div>
    </section>
  )
}
