import type { ComponentType } from 'react'
import Entrosa from './entrosa/App'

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
]

export const HUB_TITLE = 'Game Central'

/** A rota de cada jogo é o próprio slug: /entrosa, /outro-jogo. */
export function routeOf(game: Game): string {
  return `/${game.slug}`
}

/** Jogo da rota atual; rota desconhecida cai no hub. */
export function gameAt(pathname: string): Game | undefined {
  const path = pathname.replace(/\/+$/, '') || '/'
  return GAMES.find((game) => routeOf(game) === path)
}
