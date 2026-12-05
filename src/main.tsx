import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import './design/base.css'
import App from './games/entrosa/App'
import Hub from './hub/Hub'

// Hub e jogos são páginas do mesmo app: cada jogo tem a sua rota e recebe uma
// navegação de verdade do navegador. Sem router, sem dependência nova.
const ENTROSA = '/entrosa'
const path = window.location.pathname.replace(/\/+$/, '') || '/'
const inGame = path === ENTROSA

document.title = inGame ? 'Entrosa' : 'Game Central'

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>{inGame ? <App /> : <Hub />}</StrictMode>,
)
