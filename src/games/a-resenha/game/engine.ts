// Regras do "A Resenha" em funções puras: baralho de acusações, turnos, sorteio
// de advogado e pontos do veredito. Sem DOM, sem Supabase — tudo testável.
import { shuffle, type Rng } from '../../entrosa/game/engine'

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 12

// 0 = defesa sem cronômetro, encerrada pela plateia.
export const DEFENSE_SECONDS = [0, 45, 60, 90] as const
export type DefenseSeconds = (typeof DEFENSE_SECONDS)[number]

export const ACCUSED_POINTS = 2
export const LAWYER_POINTS = 1

/** "solo": acusado se defende sozinho. "lawyer": sorteia um advogado junto. */
export type Mode = 'solo' | 'lawyer'
export type Verdict = 'absolvido' | 'culpado'

export type Player = {
  id: number
  name: string
  score: number
}

export type Deck = {
  cases: string[]
  bag: string[]
}

export type Match = {
  players: Player[]
  order: number[]
  turnIndex: number
  mode: Mode
  seconds: DefenseSeconds
  deck: Deck
  accusation: string
  lawyerId: number | null
}

export function defaultNames(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `Jogador ${index + 1}`)
}

/** Baralho com acusações únicas; o saquinho já sai embaralhado. */
export function createDeck(cases: readonly string[], rng: Rng = Math.random): Deck {
  const pool = Array.from(
    new Set(
      cases
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    ),
  )
  return { cases: pool, bag: shuffle(pool, rng) }
}

/**
 * Saca a próxima acusação. O saquinho só reembaralha ao esgotar, e nunca repete
 * o caso anterior na virada.
 */
export function drawCase(
  deck: Deck,
  lastCase?: string,
  rng: Rng = Math.random,
): { accusation: string; deck: Deck } {
  let bag = deck.bag.slice()
  if (bag.length === 0) {
    bag = shuffle(deck.cases, rng)
    if (bag.length > 1 && bag[bag.length - 1] === lastCase) {
      const swapAt = Math.floor(rng() * (bag.length - 1))
      const last = bag[bag.length - 1]
      bag[bag.length - 1] = bag[swapAt]
      bag[swapAt] = last
    }
  }
  const accusation = bag.pop() ?? ''
  return { accusation, deck: { cases: deck.cases, bag } }
}

/**
 * Advogado do caso: sempre um jogador da mesa que não é o acusado. No modo solo
 * não existe advogado e a resposta é null.
 */
export function pickLawyer(
  players: readonly Player[],
  accusedId: number,
  mode: Mode,
  rng: Rng = Math.random,
): number | null {
  if (mode !== 'lawyer') return null
  const candidates = players.filter((player) => player.id !== accusedId).map((player) => player.id)
  if (candidates.length === 0) return null
  return shuffle(candidates, rng)[0]
}

export function createMatch({
  names,
  mode,
  seconds,
  cases,
  rng = Math.random,
}: {
  names: readonly string[]
  mode: Mode
  seconds: DefenseSeconds
  cases: readonly string[]
  rng?: Rng
}): Match {
  const seats = names.slice(0, MAX_PLAYERS).map((name, id) => ({
    id,
    name: name.trim() || `Jogador ${id + 1}`,
    score: 0,
  }))
  const drawn = drawCase(createDeck(cases, rng), undefined, rng)
  const order = shuffle(
    seats.map((player) => player.id),
    rng,
  )
  return {
    players: seats,
    order,
    turnIndex: 0,
    mode,
    seconds,
    deck: drawn.deck,
    accusation: drawn.accusation,
    lawyerId: pickLawyer(seats, order[0], mode, rng),
  }
}

/** Jogador no banco dos réus agora. */
export function turnPlayer(match: Match): Player {
  const id = match.order[match.turnIndex]
  return match.players.find((player) => player.id === id) ?? match.players[0]
}

export function lawyerOf(match: Match): Player | null {
  if (match.lawyerId === null) return null
  return match.players.find((player) => player.id === match.lawyerId) ?? null
}

export function isLastTurn(match: Match): boolean {
  return match.turnIndex >= match.order.length - 1
}

/** Passa o banco dos réus para o próximo jogador, com acusação e advogado novos. */
export function advanceTurn(match: Match, rng: Rng = Math.random): Match {
  const turnIndex = Math.min(match.turnIndex + 1, match.order.length - 1)
  if (turnIndex === match.turnIndex) return match
  const drawn = drawCase(match.deck, match.accusation, rng)
  const accusedId = match.order[turnIndex]
  return {
    ...match,
    turnIndex,
    deck: drawn.deck,
    accusation: drawn.accusation,
    lawyerId: pickLawyer(match.players, accusedId, match.mode, rng),
  }
}

/** Pontos que o veredito rende, por papel. Culpado não rende nada. */
export function verdictPoints(
  verdict: Verdict,
  hasLawyer: boolean,
): { accused: number; lawyer: number } {
  if (verdict !== 'absolvido') return { accused: 0, lawyer: 0 }
  return { accused: ACCUSED_POINTS, lawyer: hasLawyer ? LAWYER_POINTS : 0 }
}

/**
 * Sentença: absolvido rende 2 pontos ao acusado e 1 ao advogado (se houver).
 * Culpado não rende ponto a ninguém.
 */
export function applyVerdict(
  players: readonly Player[],
  {
    accusedId,
    lawyerId,
    verdict,
  }: { accusedId: number; lawyerId: number | null; verdict: Verdict },
): Player[] {
  const points = verdictPoints(verdict, lawyerId !== null)
  if (points.accused === 0 && points.lawyer === 0) return players.slice()
  return players.map((player) => {
    if (player.id === accusedId) return { ...player, score: player.score + points.accused }
    if (lawyerId !== null && player.id === lawyerId) {
      return { ...player, score: player.score + points.lawyer }
    }
    return player
  })
}

export function ranking(players: readonly Player[]): Player[] {
  return players.slice().sort((a, b) => b.score - a.score || a.id - b.id)
}
