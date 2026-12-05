// Regras do Entrosa em funções puras: sem DOM, sem Supabase.
// Tudo que pode dar errado em partida (papéis, baralho, pontuação, palpite) é testado aqui.

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 12
export const PLAYERS_FOR_TWO_ENTROSAS = 6
// 0 = discussão sem cronômetro.
export const MINUTE_OPTIONS = [0, 2, 3, 5] as const

export type Config = {
  players: number
  entrosas: number
  pack: string
  minutes: number
  lastChance: boolean
}

export type Player = {
  id: number
  name: string
  entrosa: boolean
  score: number
}

export type Outcome = {
  accusedId: number
  /** O acusado era um Entrosa. */
  caught: boolean
  /** Quem dá o palpite da última chance. */
  guesserId: number | null
  guessCorrect: boolean
  crewWin: boolean
  /** Pontos ganhos por jogador, indexado pelo id. */
  deltas: number[]
  entrosaIds: number[]
}

export type Rng = () => number

export type RoundSetup = {
  names: string[]
  words: string[]
  bag: string[]
  lastWord?: string
  entrosas: number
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

export function createRound({ names, words, bag, lastWord, entrosas, rng = Math.random }: RoundSetup): Round {
  const drawn = drawWord(words, bag, lastWord, rng)
  const count = entrosaCount(names.length, entrosas)
  const picked = new Set(shuffle(names.map((_, index) => index), rng).slice(0, count))
  const players: Player[] = names.map((name, id) => ({
    id,
    name,
    entrosa: picked.has(id),
    score: 0,
  }))
  return {
    word: drawn.word,
    players,
    order: shuffle(players.map((player) => player.id), rng),
    bag: drawn.bag,
  }
}

/**
 * Pontuação: a turma ganha +1 cada quando acusa um Entrosa; cada Entrosa que
 * escapa ganha +2; quem dá o palpite ganha +1 se acertar.
 */
export function scoreRound(players: readonly Player[], accusedId: number, guessCorrect: boolean): Outcome {
  const entrosaIds = players.filter((player) => player.entrosa).map((player) => player.id)
  const caught = entrosaIds.includes(accusedId)
  const escaped = players.filter((player) => player.entrosa && player.id !== accusedId)
  const guesser = escaped[0] ?? players.find((player) => player.entrosa) ?? null
  const hit = guessCorrect && guesser !== null
  const deltas = players.map((player) => {
    let delta = 0
    if (player.entrosa) {
      if (player.id !== accusedId) delta += 2
      if (hit && player.id === guesser.id) delta += 1
    } else if (caught) {
      delta += 1
    }
    return delta
  })
  return {
    accusedId,
    caught,
    guesserId: guesser?.id ?? null,
    guessCorrect: hit,
    crewWin: caught,
    deltas,
    entrosaIds,
  }
}

export function applyScores(players: readonly Player[], deltas: readonly number[]): Player[] {
  return players.map((player) => ({ ...player, score: player.score + (deltas[player.id] ?? 0) }))
}

/** Compara o palpite sem acento, caixa, pontuação ou espaço extra. */
export function normalizeGuess(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function guessMatches(guess: string, word: string): boolean {
  const normalized = normalizeGuess(guess)
  return normalized.length > 0 && normalized === normalizeGuess(word)
}

export function defaultNames(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `Jogador ${index + 1}`)
}
