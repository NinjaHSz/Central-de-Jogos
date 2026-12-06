import { useState } from 'react'
import Btn from '../../../design/Btn'
import BackLink from '../components/BackLink'
import { requestMotion } from '../lib/motion'

export type TurnMode = 'tilt' | 'buttons'

type Props = {
  player: string
  index: number
  total: number
  onStart: (mode: TurnMode) => void
}

export default function Handoff({ player, index, total, onStart }: Props) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const startTilt = async () => {
    setBusy(true)
    const state = await requestMotion()
    setBusy(false)
    if (state === 'granted') {
      onStart('tilt')
      return
    }
    setNote(
      state === 'unsupported'
        ? 'Este aparelho não tem sensor de movimento. Jogue tocando na tela.'
        : 'Sensor bloqueado nas permissões do navegador. Jogue tocando na tela.',
    )
  }

  return (
    <section className="screen screen--qse">
      <header className="screen__head">
        <BackLink />
        <span className="eyebrow">
          Jogador {index + 1} de {total}
        </span>
        <h1 className="title">Celular na testa de {player}</h1>
        <p className="muted">Tela virada pro grupo. O grupo responde só sim ou não.</p>
      </header>

      <ol className="qse__rules">
        <li>
          <span className="qse__arrow" aria-hidden="true">
            ↓
          </span>
          Topo pra baixo: acertou, vem a próxima carta
        </li>
        <li>
          <span className="qse__arrow" aria-hidden="true">
            ↑
          </span>
          Topo pra cima: passei, sem perder ponto
        </li>
      </ol>

      {note ? (
        <p className="qse__note" role="status">
          {note}
        </p>
      ) : null}

      <div className="screen__foot">
        <Btn block disabled={busy} onClick={() => void startTilt()}>
          Pôr na testa e começar
        </Btn>
        <Btn variant="ghost" block onClick={() => onStart('buttons')}>
          Jogar tocando na tela
        </Btn>
      </div>
    </section>
  )
}
