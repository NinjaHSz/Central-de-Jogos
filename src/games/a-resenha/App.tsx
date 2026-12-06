import { useCallback, useEffect, useState } from 'react'
import './styles.css'
import '../entrosa/styles.css'
import { resolvePack, type Pack } from '../entrosa/data/packs'
import Entry from '../shared/Entry'
import HistoryScreen from '../shared/HistoryScreen'
import { pushUse } from '../shared/history'
import { loadThemes } from '../shared/themes'
import { CASE_PACKS } from './data/cases'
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

type Phase = 'cover' | 'history' | 'setup' | 'handoff' | 'reveal' | 'trial' | 'verdict' | 'board'

const PHASE_LABEL: Record<Phase, string> = {
  cover: 'Capa',
  history: 'Histórico de acusações',
  setup: 'Configuração do tribunal',
  handoff: 'Passe o celular',
  reveal: 'Acusação revelada',
  trial: 'Julgamento em andamento',
  verdict: 'Veredito da plateia',
  board: 'Placar',
}

const SLUG = 'a-resenha'

function pathForPhase(phase: Phase): string {
  if (phase === 'cover') return `/${SLUG}`
  if (phase === 'setup') return `/${SLUG}/inicio`
  if (phase === 'history') return `/${SLUG}/historico`
  return `/${SLUG}/jogo`
}

export default function App() {
  const [packs, setPacks] = useState<Pack[]>(CASE_PACKS)
  const [setup, setSetup] = useState<SetupConfig | null>(() => {
    try {
      const raw = window.localStorage.getItem('a-resenha:setup')
      return raw ? (JSON.parse(raw) as SetupConfig) : null
    } catch {
      return null
    }
  })
  const [match, setMatch] = useState<Match | null>(null)
  const initialPhase = (): Phase => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    if (path === `/${SLUG}/inicio`) return 'setup'
    if (path === `/${SLUG}/historico`) return 'history'
    return 'cover'
  }
  const [phase, setPhase] = useState<Phase>(initialPhase)
  const [endsAt, setEndsAt] = useState(0)
  const [verdict, setVerdict] = useState<VerdictKind | null>(null)
  const [packName, setPackName] = useState('')

  useEffect(() => {
    let alive = true
    void loadThemes('a-resenha', CASE_PACKS).then((loaded) => {
      if (alive) setPacks(loaded)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const target = pathForPhase(phase)
    if (window.location.pathname !== target) {
      window.history.replaceState(null, '', target)
    }
  }, [phase])

  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    if (path === `/${SLUG}/jogo` && !match) {
      window.history.replaceState(null, '', `/${SLUG}`)
      setPhase('cover')
    }
  }, [match])

  // Cada acusação que entra em julgamento fica no histórico do aparelho.
  useEffect(() => {
    if (!match) return
    pushUse('a-resenha', match.accusation, packName)
  }, [match?.accusation, packName])

  const startGame = useCallback(
    (config: SetupConfig) => {
      const pack = resolvePack(packs, config.pack)
      setSetup(config)
      try { window.localStorage.setItem('a-resenha:setup', JSON.stringify(config)) } catch {}
      setPackName(pack.name)
      setMatch(
        createMatch({
          names: config.names,
          mode: config.mode,
          seconds: config.seconds,
          cases: pack.words,
        }),
      )
      setVerdict(null)
      setPhase('handoff')
    },
    [packs],
  )

  const beginDefense = () => {
    if (!match) return
    const duration = match.seconds * 1000
    setEndsAt(duration > 0 ? Date.now() + duration : 0)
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

      {phase === 'cover' && (
        <Entry
          title="A Resenha"
          tagline="Uma acusação, um réu e nenhuma piedade."
          onPlay={() => setPhase('setup')}
          onHistory={() => setPhase('history')}
        />
      )}

      {phase === 'history' && (
        <HistoryScreen
          game="a-resenha"
          title="Histórico de acusações"
          empty="As acusações que saírem nos julgamentos aparecem aqui."
          noun="acusações"
          packs={packs}
          onPacksChange={setPacks}
          onBack={() => setPhase('cover')}
        />
      )}

      {phase === 'setup' && (
        <Setup
          packs={packs}
          initial={setup}
          onStart={startGame}
          onPackAdded={(pack) =>
            setPacks((current) => [...current.filter((item) => item.slug !== pack.slug), pack])
          }
          onBack={() => setPhase('cover')}
        />
      )}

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
