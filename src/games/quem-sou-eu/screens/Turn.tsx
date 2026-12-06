import { useCallback, useEffect, useRef, useState } from 'react'
import Btn from '../../../design/Btn'
import Timer from '../../entrosa/components/Timer'
import { TILT_NEUTRAL, tiltAction, type TiltAction } from '../game/engine'
import { useTilt } from '../lib/motion'
import type { TurnMode } from './Handoff'

type Props = {
  player: string
  word: string
  hits: number
  passes: number
  endsAt: number
  totalMs: number
  mode: TurnMode
  onHit: () => void
  onPass: () => void
  onTimeUp: () => void
}

type TiltPhase = 'calibrating' | 'armed' | 'recenter' | 'locked'

const LOCK_MS = 700
const FLASH_MS = 550
const SENSOR_GRACE_MS = 1500

export default function Turn({
  player,
  word,
  hits,
  passes,
  endsAt,
  totalMs,
  mode,
  onHit,
  onPass,
  onTimeUp,
}: Props) {
  const [flash, setFlash] = useState<TiltAction | null>(null)
  const [sensorDead, setSensorDead] = useState(mode === 'buttons')
  const phase = useRef<TiltPhase>('calibrating')
  const home = useRef(0)
  const latest = useRef<number | null>(null)
  const flashTimer = useRef<number | undefined>(undefined)
  const lockTimer = useRef<number | undefined>(undefined)

  const act = useCallback(
    (action: TiltAction) => {
      if (phase.current === 'locked') return
      phase.current = 'locked'
      setFlash(action)
      window.clearTimeout(flashTimer.current)
      flashTimer.current = window.setTimeout(() => setFlash(null), FLASH_MS)
      if (action === 'hit') onHit()
      else onPass()
      window.clearTimeout(lockTimer.current)
      lockTimer.current = window.setTimeout(() => {
        phase.current = 'recenter'
      }, LOCK_MS)
    },
    [onHit, onPass],
  )

  const onTilt = useCallback(
    (beta: number) => {
      latest.current = beta
      if (phase.current === 'calibrating') {
        home.current = beta
        phase.current = 'armed'
        return
      }
      // Depois de uma jogada o celular precisa voltar pro descanso antes de
      // valer outra inclinação; senão a mesma inclinação conta duas cartas.
      if (phase.current === 'recenter') {
        if (Math.abs(beta - home.current) <= TILT_NEUTRAL) {
          home.current = beta
          phase.current = 'armed'
        }
        return
      }
      const action = tiltAction(beta, home.current, phase.current === 'armed')
      if (action) act(action)
    },
    [act],
  )

  useTilt({ active: mode === 'tilt', onTilt })

  useEffect(() => {
    if (mode !== 'tilt') return
    const id = window.setTimeout(() => {
      if (latest.current === null) setSensorDead(true)
    }, SENSOR_GRACE_MS)
    return () => window.clearTimeout(id)
  }, [mode])

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        act('hit')
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        act('pass')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [act])

  useEffect(
    () => () => {
      window.clearTimeout(flashTimer.current)
      window.clearTimeout(lockTimer.current)
    },
    [],
  )

  return (
    <section className="screen screen--qse screen--qse-turn">
      <header className="qse__head">
        <span className="eyebrow">Vez de {player}</span>
        <span className="qse__mode">{mode === 'tilt' ? 'Inclinar' : 'Tocando'}</span>
      </header>

      {totalMs > 0 ? <Timer endsAt={endsAt} totalMs={totalMs} onTimeUp={onTimeUp} /> : null}

      <div className="qse__card">
        <span className="qse__word">{word || '—'}</span>
        <span className="qse__hint">Tela virada pro grupo</span>
      </div>

      {sensorDead ? (
        <p className="qse__note" role="status">
          Sensor sem resposta. Use os botões.
        </p>
      ) : null}

      <div className="qse__counts">
        <span>{hits} acertos</span>
        <span>{passes} passes</span>
      </div>

      <div className="qse__actions">
        <Btn className="qse__hit" onClick={() => act('hit')}>
          Acertou
        </Btn>
        <Btn variant="ghost" className="qse__pass" onClick={() => act('pass')}>
          Passei
        </Btn>
      </div>

      {totalMs === 0 ? (
        <Btn variant="ghost" block onClick={onTimeUp}>
          Encerrar turno
        </Btn>
      ) : null}

      <p className="qse__sr" aria-live="polite">
        {flash === 'hit' ? 'Acertou' : flash === 'pass' ? 'Passei' : ''}
      </p>

      {flash ? <div className={`qse__flash is-${flash}`} aria-hidden="true" /> : null}
    </section>
  )
}
