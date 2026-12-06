import { useCallback, useEffect, useMemo, useState } from 'react'
import './styles.css'
import { PACKS, resolvePack, type Pack } from './data/packs'
import {
  applyScores,
  createRound,
  defaultNames,
  entrosaCount,
  guessMatches,
  MAX_PLAYERS,
  MIN_PLAYERS,
  scoreRound,
  type Config,
  type Outcome,
  type Player,
} from './game/engine'
import { pushWord } from './lib/history'
import { groupScore, recordRound, type GroupScore } from './lib/store'
import { loadThemes } from './lib/themes'
import Dock from './components/Dock'
import Board from './screens/Board'
import Cover from './screens/Cover'
import Deal from './screens/Deal'
import History from './screens/History'
import Reveal from './screens/Reveal'
import Setup from './screens/Setup'
import Talk from './screens/Talk'
import Vote from './screens/Vote'

type Phase = 'cover' | 'history' | 'setup' | 'deal' | 'talk' | 'vote' | 'reveal' | 'board'

type Match = {
  config: Config
  group: string
  packSlug: string
  packName: string
  words: string[]
  word: string
  players: Player[]
  order: number[]
  bag: string[]
  dealIndex: number
  endsAt: number
  accusedId: number
  guess: string
  guessDone: boolean
  round: number
}

const PREFS_KEY = 'entrosa:prefs'

const DEFAULT_CONFIG: Config = {
  players: 5,
  entrosas: 1,
  pack: 'comida',
  minutes: 3,
  lastChance: true,
}

const PHASE_LABEL: Record<Phase, string> = {
  cover: 'Capa',
  history: 'Histórico de palavras',
  setup: 'Configuração da partida',
  deal: 'Distribuição das cartas',
  talk: 'Discussão',
  vote: 'Votação',
  reveal: 'Revelação',
  board: 'Placar',
}

function readPrefs(): { config: Config; group: string } {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) return { config: DEFAULT_CONFIG, group: '' }
    const saved = JSON.parse(raw) as { config?: Partial<Config>; group?: string }
    const merged = { ...DEFAULT_CONFIG, ...(saved.config ?? {}) }
    const config: Config = {
      ...merged,
      players: Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Number(merged.players) || DEFAULT_CONFIG.players)),
      minutes: [0, 2, 3, 5].includes(merged.minutes) ? merged.minutes : DEFAULT_CONFIG.minutes,
    }
    config.entrosas = entrosaCount(config.players, Number(merged.entrosas) || 1)
    return { config, group: typeof saved.group === 'string' ? saved.group : '' }
  } catch {
    return { config: DEFAULT_CONFIG, group: '' }
  }
}

function savePrefs(config: Config, group: string) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ config, group }))
  } catch {
    // Navegação privada: joga sem lembrar as preferências.
  }
}

export default function App() {
  const initial = useMemo(readPrefs, [])
  const [phase, setPhase] = useState<Phase>('cover')
  const [packs, setPacks] = useState<Pack[]>(PACKS)
  const [config, setConfig] = useState<Config>(initial.config)
  const [group, setGroup] = useState(initial.group)
  const [match, setMatch] = useState<Match | null>(null)
  const [scores, setScores] = useState<GroupScore | null>(null)

  useEffect(() => {
    let alive = true
    void loadThemes().then((loaded) => {
      if (alive) setPacks(loaded)
    })
    return () => {
      alive = false
    }
  }, [])

  const addPack = useCallback((pack: Pack) => {
    setPacks((current) => [...current.filter((item) => item.slug !== pack.slug), pack])
  }, [])

  const refreshScore = useCallback(async (groupName: string) => {
    setScores(await groupScore(groupName))
  }, [])

  const startGame = useCallback(
    (nextConfig: Config, nextGroup: string) => {
      const pack = resolvePack(packs, nextConfig.pack)
      const round = createRound({
        names: defaultNames(nextConfig.players),
        words: pack.words,
        bag: [],
        entrosas: nextConfig.entrosas,
      })
      setConfig(nextConfig)
      setGroup(nextGroup)
      setScores(null)
      savePrefs(nextConfig, nextGroup)
      pushWord(round.word, pack.name)
      setMatch({
        config: nextConfig,
        group: nextGroup,
        packSlug: pack.slug,
        packName: pack.name,
        words: pack.words,
        word: round.word,
        players: round.players,
        order: round.order,
        bag: round.bag,
        dealIndex: 0,
        endsAt: 0,
        accusedId: -1,
        guess: '',
        guessDone: false,
        round: 1,
      })
      setPhase('deal')
    },
    [packs],
  )

  const outcome: Outcome | null = useMemo(() => {
    if (!match || match.accusedId < 0) return null
    const correct = match.guessDone && guessMatches(match.guess, match.word)
    return scoreRound(match.players, match.accusedId, correct)
  }, [match])

  const nextDeal = () => {
    if (!match) return
    if (match.dealIndex + 1 < match.players.length) {
      setMatch({ ...match, dealIndex: match.dealIndex + 1 })
      return
    }
    const endsAt = match.config.minutes > 0 ? Date.now() + match.config.minutes * 60_000 : 0
    setMatch({ ...match, endsAt })
    setPhase('talk')
  }

  const accuse = (id: number) => {
    if (!match) return
    setMatch({ ...match, accusedId: id, guess: '', guessDone: false })
    setPhase('reveal')
  }

  const submitGuess = (value: string) => {
    if (!match) return
    setMatch({ ...match, guess: value, guessDone: true })
  }

  const showBoard = () => {
    if (!match || !outcome) return
    setMatch({ ...match, players: applyScores(match.players, outcome.deltas) })
    setPhase('board')
    void recordRound({
      group: match.group,
      pack: match.packSlug,
      players: match.players.length,
      entrosas: match.players.filter((player) => player.entrosa).length,
      caught: outcome.caught,
      guessCorrect: outcome.guessCorrect,
    })
    void refreshScore(match.group)
  }

  const nextRound = () => {
    if (!match) return
    const round = createRound({
      names: match.players.map((player) => player.name),
      words: match.words,
      bag: match.bag,
      lastWord: match.word,
      entrosas: match.config.entrosas,
    })
    pushWord(round.word, match.packName)
    const players = round.players.map((player, index) => ({
      ...player,
      score: match.players[index]?.score ?? 0,
    }))
    setMatch({
      ...match,
      word: round.word,
      players,
      order: round.order,
      bag: round.bag,
      dealIndex: 0,
      endsAt: 0,
      accusedId: -1,
      guess: '',
      guessDone: false,
      round: match.round + 1,
    })
    setScores(null)
    setPhase('deal')
  }

  const newGame = () => {
    setMatch(null)
    setPhase('setup')
  }

  const dealing = match?.players[match.dealIndex]

  return (
    <main className="app">
      <p className="sr-only" aria-live="polite">
        {PHASE_LABEL[phase]}
      </p>

      {phase === 'cover' && <Cover onPlay={() => setPhase('setup')} />}
      {phase === 'history' && (
        <History onBack={() => setPhase('cover')} packs={packs} onPacksChange={setPacks} />
      )}
      {phase === 'setup' && (
        <Setup
          config={config}
          group={group}
          packs={packs}
          onPackAdded={addPack}
          onStart={startGame}
          onBack={() => setPhase('cover')}
        />
      )}
      {phase === 'deal' && match && dealing && (
        <Deal
          key={match.dealIndex}
          player={dealing}
          index={match.dealIndex}
          total={match.players.length}
          word={match.word}
          onNext={nextDeal}
        />
      )}
      {phase === 'talk' && match && (
        <Talk
          players={match.players}
          order={match.order}
          endsAt={match.endsAt}
          minutes={match.config.minutes}
          onVote={() => setPhase('vote')}
        />
      )}
      {phase === 'vote' && match && <Vote players={match.players} onConfirm={accuse} />}
      {phase === 'reveal' && match && outcome && (
        <Reveal
          players={match.players}
          word={match.word}
          accusedId={match.accusedId}
          outcome={outcome}
          lastChance={match.config.lastChance}
          guess={match.guess}
          guessDone={match.guessDone}
          onGuess={submitGuess}
          onBoard={showBoard}
        />
      )}
      {phase === 'board' && match && (
        <Board
          players={match.players}
          round={match.round}
          group={match.group}
          score={scores}
          onNext={nextRound}
          onNewGame={newGame}
        />
      )}

      {phase === 'cover' && <Dock onHistory={() => setPhase('history')} />}
    </main>
  )
}
