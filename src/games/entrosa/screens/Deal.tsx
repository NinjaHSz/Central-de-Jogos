import { useEffect, useState, type KeyboardEvent, type PointerEvent } from 'react'
import Btn from '../../../design/Btn'
import FlipCard from '../components/FlipCard'
import { roleLabel, type Mode, type Player } from '../game/engine'

type Props = {
  player: Player
  index: number
  total: number
  word: string
  mode: Mode
  onNext: () => void
}

export default function Deal({ player, index, total, word, mode, onNext }: Props) {
  const [held, setHeld] = useState(false)
  const [seen, setSeen] = useState(false)
  const assassin = mode !== 'classico'

  useEffect(() => {
    const hide = () => setHeld(false)
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('blur', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('blur', hide)
    }
  }, [])

  const reveal = () => {
    setHeld(true)
    setSeen(true)
  }

  const hide = () => setHeld(false)

  const press = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Sem captura o dedo ainda funciona; só perdemos o pointerup fora da carta.
    }
    reveal()
  }

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      reveal()
    }
  }

  return (
    <section className="screen screen--deal">
      <header className="deal__head">
        <span className="eyebrow">
          Carta {index + 1} de {total}
        </span>
        <div className="dots" aria-hidden="true">
          {Array.from({ length: total }, (_, position) => (
            <span key={position} className={`dot${position <= index ? ' is-on' : ''}`} />
          ))}
        </div>
      </header>

      <div className="deal__who">
        <h1 className="deal__name">{player.name}</h1>
        <p className="muted">Só você pode ver. Não mostre pra ninguém.</p>
      </div>

      <div
        role="button"
        tabIndex={0}
        className="deal__card"
        aria-label={`Segure a carta de ${player.name} para ver o que ela diz`}
        onPointerDown={press}
        onPointerUp={hide}
        onPointerCancel={hide}
        onLostPointerCapture={hide}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={keyDown}
        onKeyUp={hide}
        onBlur={hide}
      >
        <FlipCard flipped={held}>
          {assassin ? (
            <span className={`deal__role deal__role--${player.role}`}>
              {roleLabel(player.role)}
            </span>
          ) : player.role === 'entrosa' ? (
            <span className="deal__entrosa">Entrosa</span>
          ) : (
            <span className="deal__word">{word}</span>
          )}
        </FlipCard>
      </div>

      <div className="deal__actions">
        <Btn block disabled={!seen} onClick={onNext}>
          Já vi, passar
        </Btn>
      </div>
    </section>
  )
}
