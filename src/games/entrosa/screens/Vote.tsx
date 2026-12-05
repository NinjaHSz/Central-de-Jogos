import { useState } from 'react'
import Btn from '../../../design/Btn'
import type { Player } from '../game/engine'

type Props = {
  players: Player[]
  onConfirm: (id: number) => void
}

export default function Vote({ players, onConfirm }: Props) {
  const [selected, setSelected] = useState<number | null>(null)
  const selectedName = players.find((player) => player.id === selected)?.name ?? ''

  return (
    <section className="screen screen--vote">
      <header className="screen__head">
        <span className="eyebrow">Votação</span>
        <h1 className="title">Quem é o Entrosa?</h1>
        <p className="muted">Toquem no nome acusado pelo grupo. Uma pessoa só.</p>
      </header>

      <div className="vote__grid" role="group" aria-label="Jogadores">
        {players.map((player) => (
          <button
            key={player.id}
            type="button"
            aria-pressed={selected === player.id}
            className={`vote__card${selected === player.id ? ' is-active' : ''}`}
            onClick={() => setSelected(player.id)}
          >
            {player.name}
          </button>
        ))}
      </div>

      <div className="screen__foot">
        {selected === null ? (
          <Btn block disabled>
            Escolham alguém
          </Btn>
        ) : (
          <div className="confirm">
            <p className="confirm__text">Acusar {selectedName}?</p>
            <div className="confirm__actions">
              <Btn variant="ghost" onClick={() => setSelected(null)}>
                Cancelar
              </Btn>
              <Btn onClick={() => onConfirm(selected)}>Acusar</Btn>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
