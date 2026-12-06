// Regras do Entrosa em funções puras: sem DOM, sem Supabase.
// Tudo que pode dar errado em partida (papéis, baralho, pontuação, eliminação) é testado aqui.

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 12
export const PLAYERS_FOR_TWO_ENTROSAS = 6
// 0 = discussão sem cronômetro.
export const MINUTE_OPTIONS = [0, 2, 3, 5] as const
// Tempo de Kill em segundos; 0 abre o campo personalizado na tela.
export const KILL_OPTIONS = [40, 60] as const
export const CUSTOM_KILL_MIN = 10
export const CUSTOM_KILL_MAX = 900
export const DEFAULT_KILL_SECONDS = 60

export type Mode = 'classico' | 'assassino' | 'dupla'
export type PlayerRole = 'entrosa' | 'resenha' | 'beta'

export type Config = {
  players: number
  entrosas: number
  pack: string
  minutes: number
  mode: Mode
  killSeconds: number
  names?: string[]
}

export type Player = {
  id: number
  name: string
  role: PlayerRole
  score: number
  eliminated: boolean
}

export type Outcome = {
  accusedId: number
  /** O acusado era um Entrosa. */
  caught: boolean
  crewWin: boolean
  /** Pontos ganhos por jogador, indexado pelo id. */
  deltas: number[]
  entrosaIds: number[]
}

export type EliminationStatus = 'continue' | 'entrosa-out' | 'entrosa-win'

export type Elimination = {
  players: Player[]
  /** Ninguém saiu (voto nulo). */
  skipped: boolean
  eliminatedId: number | null
  role: PlayerRole | null
  status: EliminationStatus
}

export type Rng = () => number

export type RoundSetup = {
  names: string[]
  words: string[]
  bag: string[]
  lastWord?: string
  entrosas: number
  mode?: Mode
  rng?: Rng
}

export type Round = {
  word: string
  players: Player[]
  order: number[]
  bag: string[]
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const value = out[i]
    out[i] = out[j]
    out[j] = value
  }
  return out
}

/** 2 Entrosas só entram com 6 ou mais jogadores; nunca menos de 1. */
export function entrosaCount(playerCount: number, requested: number): number {
  const max = playerCount >= PLAYERS_FOR_TWO_ENTROSAS ? 2 : 1
  return Math.max(1, Math.min(requested, max))
}

/**
 * Sorteia os papéis. No modo dupla, além dos Entrosas, um jogador vira a
 * Resenha (o detetive); o resto é Beta.
 */
export function assignRoles(
  playerCount: number,
  entrosas: number,
  mode: Mode = 'classico',
  rng: Rng = Math.random,
): PlayerRole[] {
  const roles: PlayerRole[] = Array.from({ length: playerCount }, () => 'beta')
  const picked = shuffle(
    Array.from({ length: playerCount }, (_, index) => index),
    rng,
  )
  const count = entrosaCount(playerCount, entrosas)
  picked.slice(0, count).forEach((index) => {
    roles[index] = 'entrosa'
  })
  if (mode === 'dupla') {
    const detective = picked.find((index) => roles[index] === 'beta')
    // Com 2 jogadores não sobra Beta para a Resenha; o mínimo é 3, então
    // sempre existe uma vaga, mas a guarda evita papel duplicado.
    if (detective !== undefined) roles[detective] = 'resenha'
  }
  return roles
}

export function isEntrosa(role: PlayerRole): boolean {
  return role === 'entrosa'
}

export function isCrew(role: PlayerRole): boolean {
  return role !== 'entrosa'
}

export function roleLabel(role: PlayerRole): string {
  if (role === 'entrosa') return 'Entrosa'
  if (role === 'resenha') return 'Resenha'
  return 'Beta'
}

/**
 * Sorteia a próxima palavra do baralho. Quando o baralho esgota ele é
 * reembaralhado, evitando repetir a palavra imediatamente anterior.
 */
export function drawWord(
  words: readonly string[],
  bag: readonly string[],
  lastWord?: string,
  rng: Rng = Math.random,
): { word: string; bag: string[] } {
  let next = bag.slice()
  if (next.length === 0) {
    next = shuffle(words, rng)
    if (next.length > 1 && next[next.length - 1] === lastWord) {
      const swapAt = Math.floor(rng() * (next.length - 1))
      const last = next[next.length - 1]
      next[next.length - 1] = next[swapAt]
      next[swapAt] = last
    }
  }
  const word = next.pop() as string
  return { word, bag: next }
}

export function createRound({
  names,
  words,
  bag,
  lastWord,
  entrosas,
  mode = 'classico',
  rng = Math.random,
}: RoundSetup): Round {
  const drawn = drawWord(words, bag, lastWord, rng)
  const roles = assignRoles(names.length, entrosas, mode, rng)
  const players: Player[] = names.map((name, id) => ({
    id,
    name,
    role: roles[id],
    score: 0,
    eliminated: false,
  }))
  return {
    word: drawn.word,
    players,
    order: shuffle(players.map((player) => player.id), rng),
    bag: drawn.bag,
  }
}

/**
 * Próxima rodada do modo assassino: nova palavra, mesmos papéis e eliminados,
 * ordem sorteada só entre quem continua vivo.
 */
export function nextAssassinRound(
  players: readonly Player[],
  words: readonly string[],
  bag: readonly string[],
  lastWord?: string,
  rng: Rng = Math.random,
): Round {
  const drawn = drawWord(words, bag, lastWord, rng)
  const alive = players.filter((player) => !player.eliminated)
  return {
    word: drawn.word,
    players: players.slice(),
    order: shuffle(alive.map((player) => player.id), rng),
    bag: drawn.bag,
  }
}

/**
 * Pontuação do modo clássico: turma ganha +1 cada quando acusa um Entrosa;
 * cada Entrosa que escapa ganha +2.
 */
export function scoreRound(players: readonly Player[], accusedId: number): Outcome {
  const entrosaIds = players.filter((player) => isEntrosa(player.role)).map((player) => player.id)
  const caught = entrosaIds.includes(accusedId)
  const deltas = players.map((player) => {
    if (isEntrosa(player.role)) return player.id !== accusedId ? 2 : 0
    return caught ? 1 : 0
  })
  return {
    accusedId,
    caught,
    crewWin: caught,
    deltas,
    entrosaIds,
  }
}

export function applyScores(players: readonly Player[], deltas: readonly number[]): Player[] {
  return players.map((player) => ({ ...player, score: player.score + (deltas[player.id] ?? 0) }))
}

export function alivePlayers(players: readonly Player[]): Player[] {
  return players.filter((player) => !player.eliminated)
}

/** Fim de jogo: Entrosa fora (turma vence) ou assassinos em maioria. */
export function assassinStatus(players: readonly Player[]): EliminationStatus {
  const alive = alivePlayers(players)
  const assassins = alive.filter((player) => isEntrosa(player.role)).length
  if (assassins === 0) return 'entrosa-out'
  if (assassins >= alive.length - assassins) return 'entrosa-win'
  return 'continue'
}

/**
 * Aplica o voto do celular. `null` é voto nulo: ninguém sai e o jogo segue.
 */
export function eliminate(players: readonly Player[], accusedId: number | null): Elimination {
  if (accusedId === null) {
    return {
      players: players.slice(),
      skipped: true,
      eliminatedId: null,
      role: null,
      status: assassinStatus(players),
    }
  }
  const target = players.find((player) => player.id === accusedId)
  if (!target || target.eliminated) {
    return {
      players: players.slice(),
      skipped: true,
      eliminatedId: null,
      role: null,
      status: assassinStatus(players),
    }
  }
  const updated = players.map((player) =>
    player.id === accusedId ? { ...player, eliminated: true } : { ...player },
  )
  return {
    players: updated,
    skipped: false,
    eliminatedId: accusedId,
    role: target.role,
    status: assassinStatus(updated),
  }
}

export function defaultNames(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `Jogador ${index + 1}`)
}
