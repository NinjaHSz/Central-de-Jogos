// Regras do "Quem sou eu?" em funções puras: baralho, turnos, pontos e leitura
// da inclinação. Sem DOM, sem Supabase — tudo aqui é testável no bun test.
import { shuffle, type Rng } from '../../entrosa/game/engine'

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 12

// 0 = turno sem cronômetro, encerrado no botão.
export const TURN_SECONDS = [0, 60, 90, 120] as const
export type TurnSeconds = (typeof TURN_SECONDS)[number]

/** Zona morta: perto da posição de descanso nada conta. */
export const TILT_NEUTRAL = 15
/** Inclinação que vale acerto (para baixo) ou passe (para cima). */
export const TILT_THRESHOLD = 35

export type TiltAction = 'hit' | 'pass'

export type Player = {
  id: number
  name: string
  score: number
}

export type Deck = {
  words: string[]
  bag: string[]
}

export type Match = {
  players: Player[]
  order: number[]
  turnIndex: number
  seconds: TurnSeconds
  deck: Deck
  word: string
  lastWord?: string
}

export function defaultNames(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `Jogador ${index + 1}`)
}

export function clampPlayers(count: number): number {
  return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.floor(count) || MIN_PLAYERS))
}

/** Baralho com as palavras únicas do tema; o saquinho já sai embaralhado. */
export function createDeck(words: readonly string[], rng: Rng = Math.random): Deck {
  const pool = Array.from(
    new Set(
      words
        .map((word) => word.trim())
        .filter((word) => word.length > 0),
    ),
  )
  return { words: pool, bag: shuffle(pool, rng) }
}

/**
 * Saca a próxima carta. O saquinho só reembaralha ao esgotar, e nunca repete a
 * carta anterior na virada.
 */
export function drawCard(
  deck: Deck,
  lastWord?: string,
  rng: Rng = Math.random,
): { word: string; deck: Deck } {
  let bag = deck.bag.slice()
  if (bag.length === 0) {
    bag = shuffle(deck.words, rng)
    if (bag.length > 1 && bag[bag.length - 1] === lastWord) {
      const swapAt = Math.floor(rng() * (bag.length - 1))
      const last = bag[bag.length - 1]
      bag[bag.length - 1] = bag[swapAt]
      bag[swapAt] = last
    }
  }
  const word = bag.pop() ?? ''
  return { word, deck: { words: deck.words, bag } }
}

export function createMatch({
  names,
  seconds,
  words,
  rng = Math.random,
}: {
  names: readonly string[]
  seconds: TurnSeconds
  words: readonly string[]
  rng?: Rng
}): Match {
  const seats = names.slice(0, MAX_PLAYERS).map((name, id) => ({
    id,
    name: name.trim() || `Jogador ${id + 1}`,
    score: 0,
  }))
  const drawn = drawCard(createDeck(words, rng), undefined, rng)
  return {
    players: seats,
    order: shuffle(
      seats.map((player) => player.id),
      rng,
    ),
    turnIndex: 0,
    seconds,
    deck: drawn.deck,
    word: drawn.word,
    lastWord: drawn.word,
  }
}

/** Quem está com o celular na testa agora. */
export function turnPlayer(match: Match): Player {
  const id = match.order[match.turnIndex]
  return match.players.find((player) => player.id === id) ?? match.players[0]
}

export function isLastTurn(match: Match): boolean {
  return match.turnIndex >= match.order.length - 1
}

export function advanceTurn(match: Match): Match {
  return { ...match, turnIndex: Math.min(match.turnIndex + 1, match.order.length - 1) }
}

export function nextCard(match: Match, rng: Rng = Math.random): Match {
  const drawn = drawCard(match.deck, match.lastWord, rng)
  return { ...match, deck: drawn.deck, word: drawn.word, lastWord: drawn.word }
}

export function addPoint(players: readonly Player[], id: number): Player[] {
  return players.map((player) => (player.id === id ? { ...player, score: player.score + 1 } : player))
}

export function ranking(players: readonly Player[]): Player[] {
  return players.slice().sort((a, b) => b.score - a.score || a.id - b.id)
}

/**
 * Traduz a inclinação em jogada. `baseline` é o beta de descanso do celular na
 * testa: beta maior = topo desce (acertou), beta menor = topo sobe (passei).
 * Desarmado, ou dentro da zona morta, não devolve nada.
 */
export function tiltAction(beta: number, baseline: number, armed: boolean): TiltAction | null {
  if (!armed || !Number.isFinite(beta) || !Number.isFinite(baseline)) return null
  const delta = beta - baseline
  if (delta >= TILT_THRESHOLD) return 'hit'
  if (delta <= -TILT_THRESHOLD) return 'pass'
  return null
}
