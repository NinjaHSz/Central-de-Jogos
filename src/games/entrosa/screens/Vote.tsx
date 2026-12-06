import { useState } from 'react'
import Btn from '../../../design/Btn'
import type { Player } from '../game/engine'

type Props = {
  players: Player[]
  allowNull?: boolean
  onConfirm: (id: number | null) => void
}

type Choice = number | 'nulo' | null

export default function Vote({ players, allowNull = false, onConfirm }: Props) {
  const [selected, setSelected] = useState<Choice>(null)
  const isNull = selected === 'nulo'
  const selectedName = players.find((player) => player.id === selected)?.name ?? ''

  return (
    <section className="screen screen--vote">
      <header className="screen__head">
        <span className="eyebrow">Votação</span>
        <h1 className="title">Quem foi o mais votado?</h1>
        <p className="muted">
          {allowNull
            ? 'O celular registra o voto do grupo. Ninguém sai se o voto for nulo.'
            : 'Toquem no nome acusado pelo grupo. Uma pessoa só.'}
        </p>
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
        {allowNull ? (
          <button
            type="button"
            aria-pressed={isNull}
            className={`vote__card vote__null${isNull ? ' is-active' : ''}`}
            onClick={() => setSelected('nulo')}
          >
            NULO
          </button>
        ) : null}
      </div>

      <div className="screen__foot">
        {selected === null ? (
          <Btn block disabled>
            Escolham alguém
          </Btn>
        ) : (
          <div className="confirm">
            <p className="confirm__text">
              {isNull ? 'Registrar voto nulo?' : `Tirar ${selectedName}?`}
            </p>
            <div className="confirm__actions">
              <Btn variant="ghost" onClick={() => setSelected(null)}>
                Cancelar
              </Btn>
              <Btn onClick={() => onConfirm(isNull ? null : selected)}>
                {isNull ? 'Confirmar nulo' : 'Tirar'}
              </Btn>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
