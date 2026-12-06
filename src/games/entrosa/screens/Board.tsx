import { useEffect, useState } from 'react'
import Btn from '../../../design/Btn'
import Stamp from '../components/Stamp'
import { roleLabel, type Player } from '../game/engine'
import type { GroupScore } from '../lib/store'
import { hasSupabase } from '../lib/supabase'

type Props = {
  players: Player[]
  round: number
  group: string
  score: GroupScore | null
  onNext: () => void
  onNewGame: () => void
}

function useCountUp(value: number, duration = 300) {
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value)
      return
    }
    let frame = 0
    const startedAt = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration)
      setDisplay(Math.round(value * progress))
      if (progress < 1) frame = window.requestAnimationFrame(tick)
    }
    setDisplay(0)
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [value, duration])

  return display
}

function ScoreRow({ player, max }: { player: Player; max: number }) {
  const shown = useCountUp(player.score)
  const width = max > 0 ? Math.max(6, (player.score / max) * 100) : 6

  return (
    <li className="board__row">
      <span className="board__name">
        {player.name}
        {player.role !== 'beta' ? (
          <span className={`board__tag board__tag--${player.role}`}>{roleLabel(player.role)}</span>
        ) : null}
      </span>
      <span className="board__bar" aria-hidden="true">
        <span className="board__fill" style={{ width: `${width}%` }} />
      </span>
      <span className="board__score">{shown}</span>
    </li>
  )
}

export default function Board({ players, round, group, score, onNext, onNewGame }: Props) {
  const ranked = [...players].sort((a, b) => b.score - a.score)
  const max = ranked[0]?.score ?? 0

  return (
    <section className="screen screen--board">
      <header className="screen__head">
        <span className="eyebrow">Rodada {round}</span>
        <h1 className="title">Placar da partida</h1>
      </header>

      <ol className="board">
        {ranked.map((player) => (
          <ScoreRow key={player.id} player={player} max={max} />
        ))}
      </ol>

      <div className="board__group">
        <Stamp tone="accent">{group || 'Sem nome'}</Stamp>
        {score ? (
          <p className="muted">
            {score.rounds} rodada(s) registrada(s) · turma {score.crewWins} × {score.entrosaWins} Entrosa
          </p>
        ) : (
          <p className="muted">
            {hasSupabase
              ? 'Ainda sem rodadas registradas para esta turma.'
              : 'Placar da galera desligado: configure o Supabase no .env.local para guardar o histórico.'}
          </p>
        )}
      </div>

      <div className="screen__foot">
        <Btn block onClick={onNext}>
          Próxima rodada
        </Btn>
        <Btn block variant="ghost" onClick={onNewGame}>
          Novo jogo
        </Btn>
      </div>
    </section>
  )
}
