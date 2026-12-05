import type { ReactNode } from 'react'

type Props = {
  flipped: boolean
  children: ReactNode
}

export default function FlipCard({ flipped, children }: Props) {
  return (
    <div className={`flipcard${flipped ? ' is-flipped' : ''}`}>
      <div className="flipcard__inner">
        <div className="flipcard__face flipcard__face--back" aria-hidden={flipped}>
          <span className="knot" aria-hidden="true" />
          <span className="flipcard__brand">ENTROSA</span>
          <span className="flipcard__hint">segure a carta</span>
        </div>
        <div className="flipcard__face flipcard__face--front">{flipped ? children : null}</div>
      </div>
    </div>
  )
}
