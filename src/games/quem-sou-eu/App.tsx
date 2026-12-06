import { useCallback, useEffect, useState } from 'react'
import './styles.css'
import '../entrosa/styles.css'
import { PACKS, resolvePack, type Pack } from '../entrosa/data/packs'
import Entry from '../shared/Entry'
import HistoryScreen from '../shared/HistoryScreen'
import { pushUse } from '../shared/history'
import { loadThemes } from '../shared/themes'
import {
  addPoint,
  advanceTurn,
  createMatch,
  isLastTurn,
  nextCard,
  turnPlayer,
  type Match,
} from './game/engine'
import Board from './screens/Board'
import Handoff, { type TurnMode } from './screens/Handoff'
import Setup, { type SetupConfig } from './screens/Setup'
import Summary from './screens/Summary'
import Turn from './screens/Turn'

type Phase = 'cover' | 'history' | 'setup' | 'handoff' | 'turn' | 'summary' | 'board'

const PHASE_LABEL: Record<Phase, string> = {
  cover: 'Capa',
  history: 'Histórico de cartas',
  setup: 'Configuração da partida',
  handoff: 'Passe o celular',
  turn: 'Turno valendo',
  summary: 'Fim do turno',
  board: 'Placar',
}

const SLUG = 'quem-sou-eu'

function pathForPhase(phase: Phase): string {
  if (phase === 'cover') return `/${SLUG}`
  if (phase === 'setup') return `/${SLUG}/inicio`
  if (phase === 'history') return `/${SLUG}/historico`
  return `/${SLUG}/jogo`
}

export default function App() {
  const [packs, setPacks] = useState<Pack[]>(PACKS)
  const [setup, setSetup] = useState<SetupConfig | null>(() => {
    try {
      const raw = window.localStorage.getItem('quem-sou-eu:setup')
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
  const [mode, setMode] = useState<TurnMode>('buttons')
  const [endsAt, setEndsAt] = useState(0)
  const [hits, setHits] = useState(0)
  const [passes, setPasses] = useState(0)
  const [packName, setPackName] = useState('')

  useEffect(() => {
    let alive = true
    void loadThemes('quem-sou-eu', PACKS).then((loaded) => {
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

  // Cada carta que aparece entra no histórico do aparelho.
  useEffect(() => {
    if (!match) return
    pushUse('quem-sou-eu', match.word, packName)
  }, [match?.word, packName])

  const startGame = useCallback(
    (config: SetupConfig) => {
      const pack = resolvePack(packs, config.pack)
      setSetup(config)
      try { window.localStorage.setItem('quem-sou-eu:setup', JSON.stringify(config)) } catch {}
      setPackName(pack.name)
      setMatch(
        createMatch({ names: config.names, seconds: config.seconds, words: pack.words }),
      )
      setHits(0)
      setPasses(0)
      setPhase('handoff')
    },
    [packs],
  )

  const beginTurn = (nextMode: TurnMode) => {
    if (!match) return
    const duration = match.seconds * 1000
    setMode(nextMode)
    setEndsAt(duration > 0 ? Date.now() + duration : 0)
    setHits(0)
    setPasses(0)
    setPhase('turn')
  }

  const hit = useCallback(() => {
    setMatch((current) => {
      if (!current) return current
      const player = turnPlayer(current)
      return { ...nextCard(current), players: addPoint(current.players, player.id) }
    })
    setHits((value) => value + 1)
  }, [])

  const pass = useCallback(() => {
    setMatch((current) => (current ? nextCard(current) : current))
    setPasses((value) => value + 1)
  }, [])

  const timeUp = useCallback(() => setPhase('summary'), [])

  const nextTurn = () => {
    if (!match) return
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

  return (
    <main className="app">
      <p className="qse__sr" aria-live="polite">
        {PHASE_LABEL[phase]}
      </p>

      {phase === 'cover' && (
        <Entry
          title="Quem sou eu?"
          tagline="Celular na testa: o grupo responde só sim ou não."
          onPlay={() => setPhase('setup')}
          onHistory={() => setPhase('history')}
        />
      )}

      {phase === 'history' && (
        <HistoryScreen
          game="quem-sou-eu"
          title="Histórico de cartas"
          empty="As cartas que saírem nas partidas aparecem aqui."
          noun="palavras"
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
          player={turnPlayer(match).name}
          index={match.turnIndex}
          total={match.order.length}
          onStart={beginTurn}
        />
      )}

      {phase === 'turn' && match && (
        <Turn
          key={match.turnIndex}
          player={turnPlayer(match).name}
          word={match.word}
          hits={hits}
          passes={passes}
          endsAt={endsAt}
          totalMs={match.seconds * 1000}
          mode={mode}
          onHit={hit}
          onPass={pass}
          onTimeUp={timeUp}
        />
      )}

      {phase === 'summary' && match && (
        <Summary
          player={turnPlayer(match).name}
          hits={hits}
          passes={passes}
          last={isLastTurn(match)}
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
