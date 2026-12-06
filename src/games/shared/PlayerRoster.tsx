import { useEffect, useRef, useState, type PointerEvent } from 'react'
import './player-roster.css'
import { loadPresets, removePreset, savePreset, type Preset } from '../entrosa/lib/presets'

type Props = {
  names: string[]
  min: number
  max: number
  onChange: (names: string[]) => void
  /** Nome da turma controlado pelo jogo (o Entrosa usa como placar). */
  team?: string
  onTeam?: (name: string) => void
}

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/**
 * Turma + jogadores usados por todos os jogos de um celular só: salva a lista
 * de nomes no aparelho e deixa arrastar as linhas para mudar a ordem.
 */
export default function PlayerRoster({ names, min, max, onChange, team, onTeam }: Props) {
  const [localTeam, setLocalTeam] = useState('')
  const teamName = team ?? localTeam
  const setTeamName = (value: string) => {
    if (onTeam) onTeam(value)
    else setLocalTeam(value)
  }
  const [presets, setPresets] = useState<Preset[]>(loadPresets)
  const [justSaved, setJustSaved] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const rows = useRef<Array<HTMLDivElement | null>>([])
  const dragFrom = useRef<number | null>(null)
  const namesRef = useRef(names)
  const flash = useRef<number | undefined>(undefined)

  namesRef.current = names

  useEffect(
    () => () => {
      window.clearTimeout(flash.current)
    },
    [],
  )

  // O arraste lê da ref para não perder uma troca quando dois movimentos caem
  // antes do próximo render.
  const commit = (next: string[]) => {
    namesRef.current = next
    onChange(next)
  }

  const rename = (index: number, value: string) => {
    commit(namesRef.current.map((name, position) => (position === index ? value : name)))
  }

  const add = () => {
    if (names.length >= max) return
    commit([...namesRef.current, `Jogador ${namesRef.current.length + 1}`])
  }

  const remove = (index: number) => {
    if (names.length <= min) return
    commit(namesRef.current.filter((_, position) => position !== index))
  }

  const startDrag = (index: number) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Sem captura ainda dá pra arrastar com o dedo sobre a alça.
    }
    dragFrom.current = index
    setDragIndex(index)
  }

  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const from = dragFrom.current
    if (from === null) return
    const y = event.clientY
    const to = rows.current.findIndex((row) => {
      if (!row) return false
      const box = row.getBoundingClientRect()
      return y >= box.top && y <= box.bottom
    })
    if (to < 0 || to === from) return
    commit(move(namesRef.current, from, to))
    dragFrom.current = to
    setDragIndex(to)
  }

  const endDrag = () => {
    dragFrom.current = null
    setDragIndex(null)
  }

  const nudge = (index: number, direction: -1 | 1) => {
    const to = index + direction
    if (to < 0 || to >= names.length) return
    commit(move(namesRef.current, index, to))
    window.requestAnimationFrame(() => {
      rows.current[to]?.querySelector<HTMLButtonElement>('.drag')?.focus()
    })
  }

  const save = () => {
    const label = teamName.trim() || `Turma de ${names.length}`
    setTeamName(label)
    setPresets(savePreset(label, names))
    setJustSaved(true)
    window.clearTimeout(flash.current)
    flash.current = window.setTimeout(() => setJustSaved(false), 1800)
  }

  const apply = (preset: Preset) => {
    const seats = Math.min(max, Math.max(min, preset.names.length))
    commit(preset.names.slice(0, seats))
    setTeamName(preset.name)
  }

  return (
    <>
      <div className="field">
        <span className="field__label">Turma</span>
        <div className="preset">
          <input
            className="input"
            value={teamName}
            maxLength={40}
            placeholder="ex.: sexta na casa do Pedro"
            aria-label="Nome da turma"
            onChange={(event) => setTeamName(event.target.value)}
          />
          <button type="button" className="preset__save" onClick={save}>
            Salvar
          </button>
        </div>
        {presets.length > 0 ? (
          <div className="presets">
            {presets.map((preset) => (
              <div className="presets__item" key={preset.id}>
                <button type="button" className="presets__load" onClick={() => apply(preset)}>
                  {preset.name}
                  <span className="presets__count">{preset.names.length}</span>
                </button>
                <button
                  type="button"
                  className="presets__drop"
                  aria-label={`Apagar turma ${preset.name}`}
                  onClick={() => setPresets(removePreset(preset.id))}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted preset__hint">Salve a turma pra não digitar os nomes de novo.</p>
        )}
        <p className="preset__note" aria-live="polite">
          {justSaved ? 'Turma salva neste celular.' : ''}
        </p>
      </div>

      <div className="players">
        <span className="field__label">Jogadores ({names.length})</span>
        {names.map((name, index) => (
          <div
            className={`players__row${dragIndex === index ? ' is-dragging' : ''}`}
            key={index}
            ref={(node) => {
              rows.current[index] = node
            }}
          >
            <button
              type="button"
              className="drag"
              aria-label={`Arrastar ${name.trim() || `jogador ${index + 1}`} para mudar a ordem`}
              onPointerDown={startDrag(index)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
                event.preventDefault()
                nudge(index, event.key === 'ArrowUp' ? -1 : 1)
              }}
            >
              <span aria-hidden="true">⠿</span>
            </button>
            <input
              className="input"
              value={name}
              maxLength={20}
              aria-label={`Nome do jogador ${index + 1}`}
              onChange={(event) => rename(index, event.target.value)}
            />
            <button
              type="button"
              className="players__remove"
              aria-label={`Remover ${name.trim() || `jogador ${index + 1}`}`}
              disabled={names.length <= min}
              onClick={() => remove(index)}
            >
              ×
            </button>
          </div>
        ))}
        <button type="button" className="players__add" disabled={names.length >= max} onClick={add}>
          + adicionar jogador
        </button>
      </div>
    </>
  )
}
