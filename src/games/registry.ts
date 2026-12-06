import type { ComponentType } from 'react'
import Entrosa from './entrosa/App'
import AResenha from './a-resenha/App'
import QuemSouEu from './quem-sou-eu/App'

// Lista única de jogos do Game Central: rota, título do documento e card do hub
// saem daqui. Para somar um jogo, importe o componente e acrescente um item.
export type Game = {
  slug: string
  title: string
  players: string
  description: string
  element: ComponentType
}

export const GAMES: Game[] = [
  {
    slug: 'entrosa',
    title: 'Entrosa',
    players: '3 a 12',
    description:
      'Um de vocês não sabe a palavra. Dê dicas, descubra quem está blefando e tente adivinhar.',
    element: Entrosa,
  },
  {
    slug: 'a-resenha',
    title: 'A Resenha',
    players: '3 a 12',
    description:
      'Tribunal de mesa: um acusado se defende de uma situação absurda enquanto o grupo ataca. Com advogado, se quiser.',
    element: AResenha,
  },
  {
    slug: 'quem-sou-eu',
    title: 'Quem sou eu?',
    players: '3 a 12',
    description:
      'Celular na testa: o grupo vê a carta, você faz perguntas e adivinha quem você é.',
    element: QuemSouEu,
  },
]

export const HUB_TITLE = 'Game Central'

/** A rota de cada jogo é o próprio slug: /entrosa, /outro-jogo. */
export function routeOf(game: Game): string {
  return `/${game.slug}`
}

/** Jogo da rota atual; rota desconhecida cai no hub. Aceita sub-rotas (inicio, historico, jogo). */
export function gameAt(pathname: string): Game | undefined {
  const path = pathname.replace(/\/+$/, '') || '/'
  return GAMES.find((game) => path === `/${game.slug}` || path.startsWith(`/${game.slug}/`))
}
