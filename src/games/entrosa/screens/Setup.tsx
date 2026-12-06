import { useEffect, useRef, useState, type PointerEvent } from 'react'
import Btn from '../../../design/Btn'
import Chips from '../../../design/Chips'
import NewPackDialog from '../components/NewPackDialog'
import Segmented from '../../../design/Segmented'
import Switch from '../../../design/Switch'
import { RANDOM_SLUG, type Pack } from '../data/packs'
import {
  defaultNames,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MINUTE_OPTIONS,
  PLAYERS_FOR_TWO_ENTROSAS,
  type Config,
} from '../game/engine'
import { loadPresets, removePreset, savePreset, type Preset } from '../lib/presets'
import { newPackSlug, saveGeneratedPack } from '../lib/store'

type Props = {
  config: Config
  group: string
  packs: Pack[]
  onPackAdded: (pack: Pack) => void
  onStart: (config: Config, group: string) => void
  onBack: () => void
}

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export default function Setup({ config, group, packs, onPackAdded, onStart, onBack }: Props) {
  const [names, setNames] = useState<string[]>(() => defaultNames(config.players))
  const [entrosas, setEntrosas] = useState(config.entrosas)
  const [pack, setPack] = useState(config.pack)
  const [minutes, setMinutes] = useState(config.minutes)
  const [lastChance, setLastChance] = useState(config.lastChance)
  const [groupName, setGroupName] = useState(group)
  const [presets, setPresets] = useState<Preset[]>(loadPresets)
  const [justSaved, setJustSaved] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [packDialog, setPackDialog] = useState(false)
  const [packNote, setPackNote] = useState('')
  const [rolling, setRolling] = useState(false)

  const rows = useRef<Array<HTMLDivElement | null>>([])
  const dragFrom = useRef<number | null>(null)
  const flash = useRef<number | undefined>(undefined)
  const packFlash = useRef<number | undefined>(undefined)
  const rollTimer = useRef<number | undefined>(undefined)

  const maxEntrosas = names.length >= PLAYERS_FOR_TWO_ENTROSAS ? 2 : 1

  useEffect(() => {
    setEntrosas((current) => Math.min(current, maxEntrosas))
  }, [maxEntrosas])

  // Pacote salvo que não existe mais (IA sem Supabase, por exemplo): volta pro
  // primeiro da lista em vez de ficar sem chip selecionado.
  useEffect(() => {
    if (!packs.some((item) => item.slug === pack)) setPack(packs[0]?.slug ?? RANDOM_SLUG)
  }, [pack, packs])

  useEffect(
    () => () => {
      window.clearTimeout(flash.current)
      window.clearTimeout(packFlash.current)
      window.clearInterval(rollTimer.current)
    },
    [],
  )

  const packOptions = [
    ...packs.map((item) => ({ value: item.slug, label: item.name })),
    { value: RANDOM_SLUG, label: 'Aleatório' },
  ]

  const addPlayer = () => {
    if (names.length < MAX_PLAYERS) setNames([...names, `Jogador ${names.length + 1}`])
  }

  const removePlayer = (index: number) => {
    if (names.length > MIN_PLAYERS) setNames(names.filter((_, position) => position !== index))
  }

  const renamePlayer = (index: number, value: string) => {
    setNames(names.map((name, position) => (position === index ? value : name)))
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
    setNames((current) => move(current, from, to))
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
    setNames(move(names, index, to))
    window.requestAnimationFrame(() => {
      rows.current[to]?.querySelector<HTMLButtonElement>('.drag')?.focus()
    })
  }

  const save = () => {
    const name = groupName.trim() || `Turma de ${names.length}`
    setGroupName(name)
    setPresets(savePreset(name, names))
    setJustSaved(true)
    window.clearTimeout(flash.current)
    flash.current = window.setTimeout(() => setJustSaved(false), 1800)
  }

  const applyPreset = (preset: Preset) => {
    const seats = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, preset.names.length))
    setNames(preset.names.slice(0, seats))
    setGroupName(preset.name)
  }

  const drop = (id: string) => {
    setPresets(removePreset(id))
  }

  const announce = (message: string) => {
    setPackNote(message)
    window.clearTimeout(packFlash.current)
    packFlash.current = window.setTimeout(() => setPackNote(''), 4200)
  }

  // "Aleatório" funciona como um dado: acende um tema por vez e para num
  // sorteado, em vez de juntar todas as palavras num pacote só.
  const rollPack = () => {
    if (packs.length === 0) return
    window.clearInterval(rollTimer.current)
    const from = Math.max(
      0,
      packs.findIndex((item) => item.slug === pack),
    )
    const steps = packs.length * 2
    let step = 0
    setRolling(true)
    rollTimer.current = window.setInterval(() => {
      step += 1
      if (step < steps) {
        setPack(packs[(from + step) % packs.length].slug)
        return
      }
      window.clearInterval(rollTimer.current)
      const others = packs.filter((item) => item.slug !== pack)
      const pool = others.length > 0 ? others : packs
      setPack(pool[Math.floor(Math.random() * pool.length)].slug)
      setRolling(false)
    }, 80)
  }

  const selectPack = (value: string) => {
    if (value === RANDOM_SLUG) {
      rollPack()
      return
    }
    setPack(value)
  }

  const createPack = ({ title, words }: { title: string; words: string[] }) => {
    const pack: Pack = { slug: newPackSlug(title, packs.map((item) => item.slug)), name: title, words }
    onPackAdded(pack)
    setPack(pack.slug)
    setPackDialog(false)
    void saveGeneratedPack(pack).then((result) => {
      announce(
        result === 'saved'
          ? `“${pack.name}” salvo no Supabase.`
          : `“${pack.name}” vale só nesta partida: Supabase não configurado.`,
      )
    })
  }

  const start = () => {
    const clean = names.map((name, index) => name.trim() || `Jogador ${index + 1}`)
    onStart(
      {
        players: clean.length,
        entrosas: Math.min(entrosas, maxEntrosas),
        pack,
        minutes,
        lastChance,
      },
      groupName.trim(),
    )
  }

  return (
    <section className="screen screen--setup">
      <header className="screen__head">
        <button type="button" className="link" onClick={onBack}>
          Voltar
        </button>
        <h1 className="title">Quem vai jogar?</h1>
      </header>

      <div className="panel">
        <div className="field">
          <span className="field__label">Turma</span>
          <div className="preset">
            <input
              className="input"
              value={groupName}
              maxLength={40}
              placeholder="ex.: sexta na casa do Pedro"
              aria-label="Nome da turma"
              onChange={(event) => setGroupName(event.target.value)}
            />
            <button type="button" className="preset__save" onClick={save}>
              Salvar
            </button>
          </div>
          {presets.length > 0 ? (
            <div className="presets">
              {presets.map((preset) => (
                <div className="presets__item" key={preset.id}>
                  <button type="button" className="presets__load" onClick={() => applyPreset(preset)}>
                    {preset.name}
                    <span className="presets__count">{preset.names.length}</span>
                  </button>
                  <button
                    type="button"
                    className="presets__drop"
                    aria-label={`Apagar turma ${preset.name}`}
                    onClick={() => drop(preset.id)}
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
                onChange={(event) => renamePlayer(index, event.target.value)}
              />
              <button
                type="button"
                className="players__remove"
                aria-label={`Remover ${name.trim() || `jogador ${index + 1}`}`}
                disabled={names.length <= MIN_PLAYERS}
                onClick={() => removePlayer(index)}
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            className="players__add"
            disabled={names.length >= MAX_PLAYERS}
            onClick={addPlayer}
          >
            + adicionar jogador
          </button>
        </div>

        <Chips
          label="Entrosas"
          options={
            maxEntrosas === 2
              ? [
                  { value: 1, label: '1' },
                  { value: 2, label: '2' },
                ]
              : [{ value: 1, label: '1' }]
          }
          value={entrosas}
          onChange={setEntrosas}
        />

        <Chips
          label="Pacote de palavras"
          options={packOptions}
          value={pack}
          onChange={selectPack}
          action={
            <button
              type="button"
              className="chip-add"
              aria-label="Criar pacote de palavras com IA"
              title="Criar pacote com IA"
              onClick={() => setPackDialog(true)}
            >
              +
            </button>
          }
          note={packNote}
        />

        <Segmented
          label="Tempo de discussão"
          options={MINUTE_OPTIONS.map((value) => ({
            value,
            label: value === 0 ? 'Sem tempo' : `${value} min`,
          }))}
          value={minutes}
          onChange={setMinutes}
        />

        <Switch
          label="Última chance"
          hint="se o Entrosa escapar, ele tenta adivinhar a palavra"
          checked={lastChance}
          onChange={setLastChance}
        />
      </div>

      <div className="screen__foot">
        <Btn block onClick={start} disabled={rolling}>
          Começar
        </Btn>
      </div>

      {packDialog ? (
        <NewPackDialog onClose={() => setPackDialog(false)} onCreate={createPack} />
      ) : null}
    </section>
  )
}
