import { describe, expect, test } from 'bun:test'
import {
  alivePlayers,
  applyScores,
  assignRoles,
  createRound,
  drawWord,
  eliminate,
  entrosaCount,
  nextAssassinRound,
  scoreRound,
  shuffle,
  type Player,
} from './engine'

const WORDS = ['pastel', 'sushi', 'pizza', 'coxinha', 'açaí', 'tapioca']

function names(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `Jogador ${index + 1}`)
}

function playersWith(roles: Player['role'][]): Player[] {
  return roles.map((role, id) => ({
    id,
    name: `Jogador ${id + 1}`,
    role,
    score: 0,
    eliminated: false,
  }))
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

  test('a rodada clássica distribui exatamente o número de Entrosas pedido', () => {
    const small = createRound({ names: names(3), words: WORDS, bag: [], entrosas: 2 })
    expect(small.players.filter((player) => player.role === 'entrosa')).toHaveLength(1)

    const big = createRound({ names: names(6), words: WORDS, bag: [], entrosas: 2 })
    expect(big.players.filter((player) => player.role === 'entrosa')).toHaveLength(2)

    const full = createRound({ names: names(12), words: WORDS, bag: [], entrosas: 1 })
    expect(full.players.filter((player) => player.role === 'entrosa')).toHaveLength(1)
    expect(full.players.filter((player) => player.role === 'resenha')).toHaveLength(0)
  })

  test('modo dupla soma uma Resenha sem roubar vaga de Beta', () => {
    const round = createRound({
      names: names(5),
      words: WORDS,
      bag: [],
      entrosas: 1,
      mode: 'dupla',
    })
    expect(round.players.filter((player) => player.role === 'entrosa')).toHaveLength(1)
    expect(round.players.filter((player) => player.role === 'resenha')).toHaveLength(1)
    expect(round.players.filter((player) => player.role === 'beta')).toHaveLength(3)
  })

  test('dois Entrosas no modo dupla continuam valendo', () => {
    const roles = assignRoles(6, 2, 'dupla')
    expect(roles.filter((role) => role === 'entrosa')).toHaveLength(2)
    expect(roles.filter((role) => role === 'resenha')).toHaveLength(1)
    expect(roles.filter((role) => role === 'beta')).toHaveLength(3)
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

  test('rodada do assassino mantém papéis e zera só a ordem dos vivos', () => {
    const base = playersWith(['entrosa', 'beta', 'beta', 'resenha'])
    base[1].eliminated = true
    const round = nextAssassinRound(base, WORDS, [], undefined)
    expect(round.players.map((player) => player.role)).toEqual([
      'entrosa',
      'beta',
      'beta',
      'resenha',
    ])
    expect(round.players[1].eliminated).toBe(true)
    expect(round.order.slice().sort()).toEqual([0, 2, 3])
  })
})

describe('pontuação clássica', () => {
  test('turma acerta: +1 para cada jogador que não é Entrosa', () => {
    const players = playersWith(['entrosa', 'beta', 'beta', 'beta', 'beta'])
    const outcome = scoreRound(players, 0)
    expect(outcome.caught).toBe(true)
    expect(outcome.crewWin).toBe(true)
    expect(outcome.deltas).toEqual([0, 1, 1, 1, 1])
  })

  test('Entrosa escapa: +2 para ele, turma fica zerada', () => {
    const players = playersWith(['entrosa', 'beta', 'beta', 'beta', 'beta'])
    const outcome = scoreRound(players, 1)
    expect(outcome.caught).toBe(false)
    expect(outcome.crewWin).toBe(false)
    expect(outcome.deltas).toEqual([2, 0, 0, 0, 0])
  })

  test('placar acumula entre rodadas', () => {
    const players = playersWith(['entrosa', 'beta', 'beta', 'beta', 'beta'])
    const scored = applyScores(players, scoreRound(players, 1).deltas)
    const again = applyScores(scored, scoreRound(scored, 0).deltas)
    expect(again.map((player) => player.score)).toEqual([2, 1, 1, 1, 1])
  })
})

describe('eliminação do assassino', () => {
  test('voto nulo não tira ninguém e o jogo continua', () => {
    const players = playersWith(['entrosa', 'beta', 'beta', 'beta', 'beta'])
    const result = eliminate(players, null)
    expect(result.skipped).toBe(true)
    expect(result.status).toBe('continue')
    expect(alivePlayers(result.players)).toHaveLength(5)
  })

  test('Beta fora: jogo continua e ninguém revela o Entrosa', () => {
    const players = playersWith(['entrosa', 'beta', 'beta', 'beta', 'beta'])
    const result = eliminate(players, 1)
    expect(result.skipped).toBe(false)
    expect(result.role).toBe('beta')
    expect(result.status).toBe('continue')
    expect(result.players[1].eliminated).toBe(true)
  })

  test('Entrosa fora: jogo acaba', () => {
    const players = playersWith(['entrosa', 'beta', 'beta', 'beta', 'beta'])
    const result = eliminate(players, 0)
    expect(result.status).toBe('entrosa-out')
    expect(result.role).toBe('entrosa')
  })

  test('assassinos em maioria: Entrosa vence', () => {
    const players = playersWith(['entrosa', 'beta', 'beta'])
    players[1].eliminated = true
    players[2].eliminated = true
    const result = eliminate(players, null)
    expect(result.status).toBe('entrosa-win')
  })

  test('Resenha fora não encerra o jogo', () => {
    const players = playersWith(['entrosa', 'resenha', 'beta', 'beta', 'beta'])
    const result = eliminate(players, 1)
    expect(result.role).toBe('resenha')
    expect(result.status).toBe('continue')
  })
})

test('shuffle devolve uma cópia embaralhada sem perder itens', () => {
  const source = [1, 2, 3, 4, 5]
  const result = shuffle(source)
  expect(result).not.toBe(source)
  expect(source).toEqual([1, 2, 3, 4, 5])
  expect(result.slice().sort()).toEqual([1, 2, 3, 4, 5])
})
