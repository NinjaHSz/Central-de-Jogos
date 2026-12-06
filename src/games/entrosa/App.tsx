import { useCallback, useEffect, useMemo, useState } from 'react'
import './styles.css'
import { PACKS, resolvePack, type Pack } from './data/packs'
import {
  alivePlayers,
  applyScores,
  assassinStatus,
  createRound,
  defaultNames,
  eliminate,
  entrosaCount,
  MAX_PLAYERS,
  MIN_PLAYERS,
  nextAssassinRound,
  scoreRound,
  type Config,
  type Elimination,
  type Mode,
  type Outcome,
  type Player,
} from './game/engine'
import { pushWord } from './lib/history'
import { groupScore, loadPacks, recordRound, type GroupScore } from './lib/store'
import Dock from './components/Dock'
import Board from './screens/Board'
import Cover from './screens/Cover'
import Deal from './screens/Deal'
import History from './screens/History'
import KillStart from './screens/KillStart'
import Result from './screens/Result'
import Reveal from './screens/Reveal'
import Setup from './screens/Setup'
import Talk from './screens/Talk'
import Vote from './screens/Vote'

type Phase =
  | 'cover'
  | 'history'
  | 'setup'
  | 'deal'
  | 'kill'
  | 'talk'
  | 'vote'
  | 'result'
  | 'reveal'
  | 'board'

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
  result: Elimination | null
  round: number
}

const PREFS_KEY = 'entrosa:prefs'
const SLUG = 'entrosa'

const DEFAULT_CONFIG: Config = {
  players: 5,
  entrosas: 1,
  pack: 'comida',
  minutes: 3,
  mode: 'classico',
  killSeconds: 60,
}

const PHASE_LABEL: Record<Phase, string> = {
  cover: 'Capa',
  history: 'Histórico de palavras',
  setup: 'Configuração da partida',
  deal: 'Distribuição das cartas',
  kill: 'Tempo de Kill',
  talk: 'Discussão',
  vote: 'Votação',
  result: 'Resultado da votação',
  reveal: 'Revelação',
  board: 'Placar',
}

const MODES: Mode[] = ['classico', 'assassino', 'dupla']

function readPrefs(): { config: Config; group: string; names: string[] } {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) return { config: DEFAULT_CONFIG, group: '', names: [] }
    const saved = JSON.parse(raw) as { config?: Partial<Config>; group?: string; names?: string[] }
    const merged = { ...DEFAULT_CONFIG, ...(saved.config ?? {}) }
    const config: Config = {
      ...merged,
      players: Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Number(merged.players) || DEFAULT_CONFIG.players)),
      minutes: [0, 2, 3, 5].includes(merged.minutes) ? merged.minutes : DEFAULT_CONFIG.minutes,
      mode: MODES.includes(merged.mode as Mode) ? (merged.mode as Mode) : DEFAULT_CONFIG.mode,
      killSeconds:
        Number(merged.killSeconds) >= 10
          ? Math.min(900, Math.round(Number(merged.killSeconds)))
          : DEFAULT_CONFIG.killSeconds,
    }
    config.entrosas = entrosaCount(config.players, Number(merged.entrosas) || 1)
    const names = Array.isArray(saved.names) ? saved.names : (Array.isArray(saved.config?.names) ? saved.config!.names! : [])
    return { config, group: typeof saved.group === 'string' ? saved.group : '', names }
  } catch {
    return { config: DEFAULT_CONFIG, group: '', names: [] }
  }
}

function pathForPhase(phase: Phase): string {
  if (phase === 'cover') return `/${SLUG}`
  if (phase === 'setup') return `/${SLUG}/inicio`
  if (phase === 'history') return `/${SLUG}/historico`
  return `/${SLUG}/jogo`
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
  const initialPhase = (): Phase => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    if (path === `/${SLUG}/inicio`) return 'setup'
    if (path === `/${SLUG}/historico`) return 'history'
    return 'cover'
  }
  const [phase, setPhase] = useState<Phase>(initialPhase)
  const [packs, setPacks] = useState<Pack[]>(PACKS)
  const [config, setConfig] = useState<Config>(initial.config)
  const [group, setGroup] = useState(initial.group)
  const [names, setNames] = useState<string[]>(initial.names)
  const [match, setMatch] = useState<Match | null>(null)
  const [scores, setScores] = useState<GroupScore | null>(null)

  useEffect(() => {
    let alive = true
    void loadPacks().then((loaded) => {
      if (alive) setPacks(loaded)
    })
    return () => {
      alive = false
    }
  }, [])

  // Barra do URL por fase; replaceState não cria entrada de histórico, então
  // o botão Voltar do navegador sai direto para o Game Central.
  useEffect(() => {
    const target = pathForPhase(phase)
    if (window.location.pathname !== target) {
      window.history.replaceState(null, '', target)
    }
  }, [phase])

  // Sem partida ativa, a URL de jogo volta para a capa.
  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    if (path === `/${SLUG}/jogo` && !match) {
      window.history.replaceState(null, '', `/${SLUG}`)
      setPhase('cover')
    }
  }, [match])

  const addPack = useCallback((pack: Pack) => {
    setPacks((current) => [...current.filter((item) => item.slug !== pack.slug), pack])
  }, [])

  const refreshScore = useCallback(async (groupName: string) => {
    setScores(await groupScore(groupName))
  }, [])

  const startGame = useCallback(
    (nextConfig: Config, nextGroup: string) => {
      const pack = resolvePack(packs, nextConfig.pack)
      const cleanNames = (nextConfig.names && nextConfig.names.length === nextConfig.players)
        ? nextConfig.names.map((name, index) => name.trim() || `Jogador ${index + 1}`)
        : defaultNames(nextConfig.players)
      const round = createRound({
        names: cleanNames,
        words: pack.words,
        bag: [],
        entrosas: nextConfig.entrosas,
        mode: nextConfig.mode,
      })
      setConfig(nextConfig)
      setGroup(nextGroup)
      setNames(cleanNames)
      setScores(null)
      savePrefs(nextConfig, nextGroup)
      if (nextConfig.mode === 'classico') pushWord(round.word, pack.name)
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
        result: null,
        round: 1,
      })
      setPhase('deal')
    },
    [packs],
  )

  const assassinMode = match !== null && match.config.mode !== 'classico'

  const outcome: Outcome | null = useMemo(() => {
    if (!match || match.accusedId < 0) return null
    return scoreRound(match.players, match.accusedId)
  }, [match])

  const nextDeal = () => {
    if (!match) return
    const alive = alivePlayers(match.players)
    if (match.dealIndex + 1 < alive.length) {
      setMatch({ ...match, dealIndex: match.dealIndex + 1 })
      return
    }
    if (match.config.mode === 'classico') {
      const endsAt = match.config.minutes > 0 ? Date.now() + match.config.minutes * 60_000 : 0
      setMatch({ ...match, endsAt })
      setPhase('talk')
      return
    }
    setMatch({ ...match, endsAt: 0 })
    setPhase('kill')
  }

  const startKill = () => {
    if (!match) return
    setMatch({ ...match, endsAt: Date.now() + match.config.killSeconds * 1000 })
    setPhase('talk')
  }

  const accuse = (id: number) => {
    if (!match) return
    setMatch({ ...match, accusedId: id })
    setPhase('reveal')
  }

  const settleVote = (id: number | null) => {
    if (!match) return
    const result = eliminate(match.players, id)
    if (result.status !== 'continue') {
      setMatch({ ...match, players: result.players, result })
      setPhase('result')
      return
    }
    // Expulsão de não-Entrosa: mostra animação antes de ir ao cronômetro.
    if (!result.skipped && result.role !== 'entrosa') {
      setMatch({ ...match, players: result.players, result })
      setPhase('result')
      return
    }
    // Jogo continua (voto nulo): papéis são fixos, então não redistribui cartas.
    const round = nextAssassinRound(result.players, match.words, match.bag, match.word)
    setMatch({
      ...match,
      players: result.players,
      word: round.word,
      order: round.order,
      bag: round.bag,
      dealIndex: 0,
      endsAt: 0,
      accusedId: -1,
      result: null,
      round: match.round + 1,
    })
    setPhase('kill')
  }

  const afterVoteExpelled = useCallback(() => {
    if (!match) return
    const round = nextAssassinRound(match.players, match.words, match.bag, match.word)
    setMatch({
      ...match,
      word: round.word,
      order: round.order,
      bag: round.bag,
      dealIndex: 0,
      endsAt: 0,
      accusedId: -1,
      result: null,
      round: match.round + 1,
    })
    setPhase('kill')
  }, [match])

  const showBoard = () => {
    if (!match || !outcome) return
    setMatch({ ...match, players: applyScores(match.players, outcome.deltas) })
    setPhase('board')
    void recordRound({
      group: match.group,
      pack: match.packSlug,
      players: match.players.length,
      entrosas: match.players.filter((player) => player.role === 'entrosa').length,
      caught: outcome.caught,
      guessCorrect: false,
    })
    void refreshScore(match.group)
  }

  const nextRound = () => {
    if (!match) return
    if (match.config.mode !== 'classico') {
      const round = nextAssassinRound(match.players, match.words, match.bag, match.word)
      setMatch({
        ...match,
        word: round.word,
        order: round.order,
        bag: round.bag,
        dealIndex: 0,
        endsAt: 0,
        accusedId: -1,
        result: null,
        round: match.round + 1,
      })
      setPhase('deal')
      return
    }
    const round = createRound({
      names: match.players.map((player) => player.name),
      words: match.words,
      bag: match.bag,
      lastWord: match.word,
      entrosas: match.config.entrosas,
      mode: 'classico',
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
      result: null,
      round: match.round + 1,
    })
    setScores(null)
    setPhase('deal')
  }

  const newGame = () => {
    setMatch(null)
    setPhase('setup')
  }

  const resenhaKill = useCallback((targetId: number) => {
    if (!match) return
    const resenha = match.players.find((player) => player.role === 'resenha' && !player.eliminated)
    const target = match.players.find((player) => player.id === targetId)
    if (!target || target.eliminated) return
    let updated = match.players.map((player) =>
      player.id === targetId ? { ...player, eliminated: true } : { ...player },
    )
    const killingBeta = target.role !== 'entrosa'
    if (killingBeta && resenha) {
      updated = updated.map((player) =>
        player.id === resenha.id ? { ...player, eliminated: true } : player,
      )
    }
    const status = assassinStatus(updated)
    if (status !== 'continue') {
      const result: Elimination = {
        players: updated,
        skipped: false,
        eliminatedId: targetId,
        role: target.role,
        status,
      }
      setMatch({ ...match, players: updated, result })
      setPhase('result')
      return
    }
    setMatch({ ...match, players: updated })
  }, [match])

  const killPlayers = useCallback((ids: number[]) => {
    if (!match || ids.length === 0) return
    const updated = match.players.map((player) =>
      ids.includes(player.id) ? { ...player, eliminated: true } : player,
    )
    const status = assassinStatus(updated)
    if (status !== 'continue') {
      const result: Elimination = {
        players: updated,
        skipped: false,
        eliminatedId: ids.length === 1 ? ids[0] : null,
        role: null,
        status,
      }
      setMatch({ ...match, players: updated, result })
      setPhase('result')
      return
    }
    setMatch({ ...match, players: updated })
  }, [match])

  const alive = match ? alivePlayers(match.players) : []
  const dealing = match ? alive[match.dealIndex] : undefined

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
          names={names}
          packs={packs}
          onPackAdded={addPack}
          onStart={startGame}
          onBack={() => setPhase('cover')}
        />
      )}
      {phase === 'deal' && match && dealing && (
        <Deal
          key={`${match.round}-${match.dealIndex}`}
          player={dealing}
          index={match.dealIndex}
          total={alive.length}
          word={match.word}
          mode={match.config.mode}
          onNext={nextDeal}
        />
      )}
      {phase === 'kill' && match && (
        <KillStart
          seconds={match.config.killSeconds}
          mode={match.config.mode === 'dupla' ? 'dupla' : 'assassino'}
          round={match.round}
          onStart={startKill}
        />
      )}
      {phase === 'talk' && match && (
        <Talk
          players={match.players}
          order={match.order}
          endsAt={match.endsAt}
          seconds={
            match.config.mode === 'classico'
              ? match.config.minutes * 60
              : match.config.killSeconds
          }
          mode={match.config.mode}
          onVote={() => setPhase('vote')}
        />
      )}
      {phase === 'vote' && match && (
        <Vote
          players={assassinMode ? alivePlayers(match.players) : match.players}
          allowNull={assassinMode}
          allowKill={assassinMode}
          allowResenha={assassinMode && match.config.mode === 'dupla' && match.players.some((p) => p.role === 'resenha' && !p.eliminated)}
          onKill={killPlayers}
          onResenhaKill={resenhaKill}
          onConfirm={(id) => {
            if (assassinMode) settleVote(id)
            else if (id !== null) accuse(id)
          }}
        />
      )}
      {phase === 'result' && match && match.result && (
        <Result
          players={match.players}
          result={match.result}
          round={match.round}
          onNext={match.result?.status === 'continue' ? afterVoteExpelled : nextRound}
          onNewGame={newGame}
        />
      )}
      {phase === 'reveal' && match && outcome && (
        <Reveal
          players={match.players}
          word={match.word}
          accusedId={match.accusedId}
          outcome={outcome}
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
