import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import './design/base.css'
import { gameAt, HUB_TITLE } from './games/registry'
import Hub from './hub/Hub'

// Hub e jogos são páginas do mesmo app: cada jogo tem a sua rota e recebe uma
// navegação de verdade do navegador. Sem router, sem dependência nova.
const game = gameAt(window.location.pathname)
const Page = game?.element

document.title = game?.title ?? HUB_TITLE

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>{Page ? <Page /> : <Hub />}</StrictMode>,
)
