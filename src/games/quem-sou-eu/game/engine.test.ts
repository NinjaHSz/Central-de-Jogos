import { describe, expect, test } from 'bun:test'
import {
  addPoint,
  advanceTurn,
  createMatch,
  drawCard,
  isLastTurn,
  ranking,
  tiltAction,
  turnPlayer,
  TILT_THRESHOLD,
  type Player,
} from './engine'

const WORDS = ['pastel', 'sushi', 'pizza', 'coxinha', 'açaí']

function seats(count: number): Player[] {
  return Array.from({ length: count }, (_, id) => ({ id, name: `Jogador ${id + 1}`, score: 0 }))
}

describe('baralho', () => {
  test('cada palavra sai uma vez antes de repetir', () => {
    let deck = { words: WORDS.slice(), bag: [] as string[] }
    let last: string | undefined
    const drawn: string[] = []
    for (let index = 0; index < WORDS.length; index += 1) {
      const next = drawCard(deck, last)
      drawn.push(next.word)
      deck = next.deck
      last = next.word
    }
    expect(new Set(drawn).size).toBe(WORDS.length)
    expect(deck.bag).toHaveLength(0)
  })

  test('ao esgotar, reembaralha sem repetir a carta anterior', () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const first = drawCard({ words: ['um', 'dois'], bag: [] })
      const second = drawCard(first.deck, first.word)
      const third = drawCard(second.deck, second.word)
      expect(third.word).not.toBe(second.word)
    }
  })

  test('palavras repetidas no tema viram uma carta só', () => {
    const match = createMatch({
      names: ['Ana', 'Bia', 'Caio'],
      seconds: 60,
      words: ['pizza', 'pizza', '  sushi  ', '   '],
    })
    expect(match.deck.words).toEqual(['pizza', 'sushi'])
  })
})

describe('pontuação', () => {
  test('acerto soma um ponto só para quem acertou', () => {
    const scored = addPoint(seats(4), 2)
    expect(scored.map((player) => player.score)).toEqual([0, 0, 1, 0])
    expect(addPoint(scored, 2).map((player) => player.score)).toEqual([0, 0, 2, 0])
  })

  test('ranking ordena por pontos e desempata pelo id', () => {
    const players = seats(3)
    players[0].score = 1
    players[1].score = 3
    players[2].score = 1
    expect(ranking(players).map((player) => player.id)).toEqual([1, 0, 2])
  })
})

describe('turnos', () => {
  test('a ordem tem todos os jogadores uma vez', () => {
    const match = createMatch({ names: ['Ana', 'Bia', 'Caio', 'Duda'], seconds: 90, words: WORDS })
    expect(match.order).toHaveLength(4)
    expect(new Set(match.order).size).toBe(4)
    expect(turnPlayer(match).name).toBe(match.players[match.order[0]].name)
  })

  test('avança até o último turno e trava lá', () => {
    const match = createMatch({ names: ['Ana', 'Bia', 'Caio'], seconds: 60, words: WORDS })
    expect(isLastTurn(match)).toBe(false)
    const second = advanceTurn(match)
    expect(second.turnIndex).toBe(1)
    const third = advanceTurn(second)
    expect(isLastTurn(third)).toBe(true)
    expect(advanceTurn(third).turnIndex).toBe(2)
  })
})

describe('inclinação', () => {
  const base = 90

  test('zona morta não conta', () => {
    expect(tiltAction(base, base, true)).toBeNull()
    expect(tiltAction(base + TILT_THRESHOLD - 1, base, true)).toBeNull()
    expect(tiltAction(base - TILT_THRESHOLD + 1, base, true)).toBeNull()
  })

  test('topo desce = acertou; topo sobe = passei', () => {
    expect(tiltAction(base + TILT_THRESHOLD, base, true)).toBe('hit')
    expect(tiltAction(base + 70, base, true)).toBe('hit')
    expect(tiltAction(base - TILT_THRESHOLD, base, true)).toBe('pass')
    expect(tiltAction(base - 70, base, true)).toBe('pass')
  })

  test('desarmado não dispara, mesmo com inclinação forte', () => {
    expect(tiltAction(base + 80, base, false)).toBeNull()
    expect(tiltAction(base - 80, base, false)).toBeNull()
  })

  test('leitura inválida do sensor é ignorada', () => {
    expect(tiltAction(Number.NaN, base, true)).toBeNull()
    expect(tiltAction(base, Number.NaN, true)).toBeNull()
    expect(tiltAction(Number.POSITIVE_INFINITY, base, true)).toBeNull()
  })
})
