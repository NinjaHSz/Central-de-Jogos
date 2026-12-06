import { describe, expect, test } from 'bun:test'
import {
  ACCUSED_POINTS,
  LAWYER_POINTS,
  advanceTurn,
  applyVerdict,
  createDeck,
  createMatch,
  drawCase,
  isLastTurn,
  lawyerOf,
  pickLawyer,
  ranking,
  turnPlayer,
  type Player,
} from './engine'

const CASES = ['Caso um', 'Caso dois', 'Caso três', 'Caso quatro']

function seats(count: number): Player[] {
  return Array.from({ length: count }, (_, id) => ({ id, name: `Jogador ${id + 1}`, score: 0 }))
}

describe('baralho', () => {
  test('cada acusação sai uma vez antes de repetir', () => {
    let deck = createDeck(CASES)
    let last: string | undefined
    const drawn: string[] = []
    for (let index = 0; index < CASES.length; index += 1) {
      const next = drawCase(deck, last)
      drawn.push(next.accusation)
      deck = next.deck
      last = next.accusation
    }
    expect(new Set(drawn).size).toBe(CASES.length)
    expect(deck.bag).toHaveLength(0)
  })

  test('ao esgotar, reembaralha sem repetir o caso anterior', () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const first = drawCase({ cases: ['um', 'dois'], bag: [] })
      const second = drawCase(first.deck, first.accusation)
      const third = drawCase(second.deck, second.accusation)
      expect(third.accusation).not.toBe(second.accusation)
    }
  })

  test('acusações repetidas viram uma carta só', () => {
    const deck = createDeck(['Mesmo caso', 'Mesmo caso', '  Outro  ', '   '])
    expect(deck.cases).toEqual(['Mesmo caso', 'Outro'])
  })
})

describe('advogado', () => {
  test('nunca é o acusado', () => {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const picked = pickLawyer(seats(4), 1, 'lawyer')
      expect(picked).not.toBeNull()
      expect(picked).not.toBe(1)
    }
  })

  test('modo solo não sorteia advogado', () => {
    expect(pickLawyer(seats(5), 2, 'solo')).toBeNull()
  })
})

describe('partida', () => {
  test('a ordem tem todos os jogadores uma vez e o advogado é válido', () => {
    const match = createMatch({ names: ['Ana', 'Bia', 'Caio', 'Duda'], mode: 'lawyer', seconds: 60, cases: CASES })
    expect(match.order).toHaveLength(4)
    expect(new Set(match.order).size).toBe(4)
    expect(turnPlayer(match).name).toBe(match.players[match.order[0]].name)
    const lawyer = lawyerOf(match)
    expect(lawyer).not.toBeNull()
    expect(lawyer?.id).not.toBe(turnPlayer(match).id)
  })

  test('modo solo começa sem advogado', () => {
    const match = createMatch({ names: ['Ana', 'Bia', 'Caio'], mode: 'solo', seconds: 45, cases: CASES })
    expect(match.lawyerId).toBeNull()
    expect(lawyerOf(match)).toBeNull()
  })

  test('avança até o último turno, com caso e advogado novos, e trava lá', () => {
    const match = createMatch({ names: ['Ana', 'Bia', 'Caio'], mode: 'lawyer', seconds: 90, cases: CASES })
    expect(isLastTurn(match)).toBe(false)
    const second = advanceTurn(match)
    expect(second.turnIndex).toBe(1)
    expect(second.accusation).not.toBe(match.accusation)
    expect(lawyerOf(second)?.id).not.toBe(turnPlayer(second).id)
    const third = advanceTurn(second)
    expect(isLastTurn(third)).toBe(true)
    expect(advanceTurn(third).turnIndex).toBe(2)
  })
})

describe('veredito', () => {
  test('absolvido rende pontos ao acusado e ao advogado', () => {
    const scored = applyVerdict(seats(4), { accusedId: 1, lawyerId: 2, verdict: 'absolvido' })
    expect(scored.map((player) => player.score)).toEqual([0, ACCUSED_POINTS, LAWYER_POINTS, 0])
  })

  test('absolvido sem advogado rende só ao acusado', () => {
    const scored = applyVerdict(seats(3), { accusedId: 0, lawyerId: null, verdict: 'absolvido' })
    expect(scored.map((player) => player.score)).toEqual([ACCUSED_POINTS, 0, 0])
  })

  test('culpado não rende ponto a ninguém', () => {
    const scored = applyVerdict(seats(4), { accusedId: 0, lawyerId: 1, verdict: 'culpado' })
    expect(scored.every((player) => player.score === 0)).toBe(true)
  })

  test('ranking ordena por pontos e desempata pelo id', () => {
    const players = seats(3)
    players[0].score = 1
    players[1].score = 3
    players[2].score = 1
    expect(ranking(players).map((player) => player.id)).toEqual([1, 0, 2])
  })
})
