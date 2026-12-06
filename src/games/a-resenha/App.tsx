import { useCallback, useState } from 'react'
import './styles.css'
import { CASE_PACKS, resolveCasePack } from './data/cases'
import {
  advanceTurn,
  applyVerdict,
  createMatch,
  isLastTurn,
  lawyerOf,
  turnPlayer,
  type Match,
  type Verdict as VerdictKind,
} from './game/engine'
import Board from './screens/Board'
import Handoff from './screens/Handoff'
import Reveal from './screens/Reveal'
import Setup, { type SetupConfig } from './screens/Setup'
import Trial from './screens/Trial'
import Verdict from './screens/Verdict'

type Phase = 'setup' | 'handoff' | 'reveal' | 'trial' | 'verdict' | 'board'

const PHASE_LABEL: Record<Phase, string> = {
  setup: 'Configuração do tribunal',
  handoff: 'Passe o celular',
  reveal: 'Acusação revelada',
  trial: 'Julgamento em andamento',
  verdict: 'Veredito da plateia',
  board: 'Placar',
}

export default function App() {
  const [setup, setSetup] = useState<SetupConfig | null>(null)
  const [match, setMatch] = useState<Match | null>(null)
  const [phase, setPhase] = useState<Phase>('setup')
  const [endsAt, setEndsAt] = useState(0)
  const [verdict, setVerdict] = useState<VerdictKind | null>(null)

  const startGame = useCallback((config: SetupConfig) => {
    const pack = resolveCasePack(CASE_PACKS, config.pack)
    setSetup(config)
    setMatch(
      createMatch({
        names: config.names,
        mode: config.mode,
        seconds: config.seconds,
        cases: pack.cases,
      }),
    )
    setVerdict(null)
    setPhase('handoff')
  }, [])

  const beginDefense = () => {
    if (!match) return
    setEndsAt(Date.now() + match.seconds * 1000)
    setPhase('trial')
  }

  const finishDefense = useCallback(() => setPhase('verdict'), [])

  const decide = useCallback((kind: VerdictKind) => {
    setMatch((current) => {
      if (!current) return current
      const accused = turnPlayer(current)
      return {
        ...current,
        players: applyVerdict(current.players, {
          accusedId: accused.id,
          lawyerId: current.lawyerId,
          verdict: kind,
        }),
      }
    })
    setVerdict(kind)
  }, [])

  const nextTurn = () => {
    if (!match) return
    setVerdict(null)
    if (isLastTurn(match)) {
      setPhase('board')
      return
    }
    setMatch(advanceTurn(match))
    setPhase('handoff')
  }

  const again = () => {
    if (setup) startGame(setup)
  }

  const lawyer = match ? lawyerOf(match) : null

  return (
    <main className="app">
      <p className="ars__sr" aria-live="polite">
        {PHASE_LABEL[phase]}
      </p>

      {phase === 'setup' && <Setup initial={setup} onStart={startGame} />}

      {phase === 'handoff' && match && (
        <Handoff
          accused={turnPlayer(match).name}
          index={match.turnIndex}
          total={match.order.length}
          onStart={() => setPhase('reveal')}
        />
      )}

      {phase === 'reveal' && match && (
        <Reveal
          accused={turnPlayer(match).name}
          accusation={match.accusation}
          lawyer={lawyer?.name ?? null}
          seconds={match.seconds}
          onStart={beginDefense}
        />
      )}

      {phase === 'trial' && match && (
        <Trial
          key={match.turnIndex}
          accused={turnPlayer(match).name}
          accusation={match.accusation}
          lawyer={lawyer?.name ?? null}
          endsAt={endsAt}
          totalMs={match.seconds * 1000}
          onTimeUp={finishDefense}
          onStop={finishDefense}
        />
      )}

      {phase === 'verdict' && match && (
        <Verdict
          accused={turnPlayer(match).name}
          lawyer={lawyer?.name ?? null}
          accusation={match.accusation}
          verdict={verdict}
          last={isLastTurn(match)}
          onDecide={decide}
          onNext={nextTurn}
        />
      )}

      {phase === 'board' && match && (
        <Board
          players={match.players}
          onAgain={again}
          onChangePlayers={() => setPhase('setup')}
        />
      )}
    </main>
  )
}
