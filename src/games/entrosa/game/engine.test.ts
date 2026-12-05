import { describe, expect, test } from 'bun:test'
import {
  applyScores,
  createRound,
  drawWord,
  entrosaCount,
  guessMatches,
  normalizeGuess,
  scoreRound,
  shuffle,
  type Player,
} from './engine'

const WORDS = ['pastel', 'sushi', 'pizza', 'coxinha', 'açaí', 'tapioca']

function names(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `Jogador ${index + 1}`)
}

function crewAndEntrosa(entrosas: number): Player[] {
  return names(5).map((name, id) => ({ id, name, entrosa: id < entrosas, score: 0 }))
}

describe('papéis', () => {
  test('um Entrosa por padrão, nunca dois abaixo de 6 jogadores', () => {
    expect(entrosaCount(3, 1)).toBe(1)
    expect(entrosaCount(3, 2)).toBe(1)
    expect(entrosaCount(5, 2)).toBe(1)
    expect(entrosaCount(6, 2)).toBe(2)
    expect(entrosaCount(12, 2)).toBe(2)
    expect(entrosaCount(12, 0)).toBe(1)
  })

  test('a rodada distribui exatamente o número de Entrosas pedido', () => {
    const small = createRound({ names: names(3), words: WORDS, bag: [], entrosas: 2 })
    expect(small.players.filter((player) => player.entrosa)).toHaveLength(1)

    const big = createRound({ names: names(6), words: WORDS, bag: [], entrosas: 2 })
    expect(big.players.filter((player) => player.entrosa)).toHaveLength(2)

    const full = createRound({ names: names(12), words: WORDS, bag: [], entrosas: 1 })
    expect(full.players.filter((player) => player.entrosa)).toHaveLength(1)
  })

  test('a ordem de dica tem todos os jogadores uma vez', () => {
    const round = createRound({ names: names(7), words: WORDS, bag: [], entrosas: 1 })
    expect(round.order).toHaveLength(7)
    expect(new Set(round.order).size).toBe(7)
  })
})

describe('baralho', () => {
  test('cada palavra sai uma vez antes de repetir', () => {
    let bag: string[] = []
    let last: string | undefined
    const drawn: string[] = []
    for (let i = 0; i < WORDS.length; i += 1) {
      const next = drawWord(WORDS, bag, last)
      drawn.push(next.word)
      bag = next.bag
      last = next.word
    }
    expect(new Set(drawn).size).toBe(WORDS.length)
    expect(bag).toHaveLength(0)
  })

  test('ao esgotar, reembaralha sem repetir a palavra anterior', () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const first = drawWord(['um', 'dois'], [])
      const second = drawWord(['um', 'dois'], first.bag, first.word)
      const third = drawWord(['um', 'dois'], second.bag, second.word)
      expect(third.word).not.toBe(second.word)
    }
  })
})

describe('pontuação', () => {
  test('turma acerta: +1 para cada jogador que não é Entrosa', () => {
    const players = crewAndEntrosa(1)
    const outcome = scoreRound(players, 0, false)
    expect(outcome.caught).toBe(true)
    expect(outcome.crewWin).toBe(true)
    expect(outcome.deltas).toEqual([0, 1, 1, 1, 1])
  })

  test('Entrosa escapa: +2 para ele, turma fica zerada', () => {
    const players = crewAndEntrosa(1)
    const outcome = scoreRound(players, 1, false)
    expect(outcome.caught).toBe(false)
    expect(outcome.crewWin).toBe(false)
    expect(outcome.deltas).toEqual([2, 0, 0, 0, 0])
    expect(outcome.guesserId).toBe(0)
  })

  test('palpite certo soma +1 para quem palpitou', () => {
    const players = crewAndEntrosa(1)
    const outcome = scoreRound(players, 1, true)
    expect(outcome.guessCorrect).toBe(true)
    expect(outcome.deltas).toEqual([3, 0, 0, 0, 0])
  })

  test('placar acumula entre rodadas', () => {
    const players = crewAndEntrosa(1)
    const scored = applyScores(players, scoreRound(players, 1, false).deltas)
    const again = applyScores(scored, scoreRound(scored, 0, false).deltas)
    expect(again.map((player) => player.score)).toEqual([2, 1, 1, 1, 1])
  })
})

describe('palpite', () => {
  test('ignora acento, caixa e espaço extra', () => {
    expect(normalizeGuess('  Pão   de Açúcar ')).toBe('pao de acucar')
    expect(guessMatches('  Pão   de Açúcar ', 'pão de açúcar')).toBe(true)
    expect(guessMatches('PAO DE ACUCAR', 'Pão de Açúcar')).toBe(true)
    expect(guessMatches('pao', 'pão de queijo')).toBe(false)
    expect(guessMatches('   ', 'pizza')).toBe(false)
  })
})

test('shuffle devolve uma cópia embaralhada sem perder itens', () => {
  const source = [1, 2, 3, 4, 5]
  const result = shuffle(source)
  expect(result).not.toBe(source)
  expect(source).toEqual([1, 2, 3, 4, 5])
  expect(result.slice().sort()).toEqual([1, 2, 3, 4, 5])
})
