import { useEffect, useRef, useState } from 'react'
import Btn from '../../../design/Btn'
import Chips from '../../../design/Chips'
import NewPackDialog from '../components/NewPackDialog'
import ModeSelect from '../components/ModeSelect'
import PlayerRoster from '../../shared/PlayerRoster'
import Segmented from '../../../design/Segmented'
import { RANDOM_SLUG, type Pack } from '../data/packs'
import {
  CUSTOM_KILL_MAX,
  CUSTOM_KILL_MIN,
  DEFAULT_KILL_SECONDS,
  KILL_OPTIONS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MINUTE_OPTIONS,
  PLAYERS_FOR_TWO_ENTROSAS,
  defaultNames,
  type Config,
  type Mode,
} from '../game/engine'
import { newPackSlug, saveGeneratedPack } from '../lib/store'

type Props = {
  config: Config
  group: string
  names?: string[]
  packs: Pack[]
  onPackAdded: (pack: Pack) => void
  onStart: (config: Config, group: string) => void
  onBack: () => void
}

function clampKill(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_KILL_SECONDS
  return Math.min(CUSTOM_KILL_MAX, Math.max(CUSTOM_KILL_MIN, Math.round(value)))
}

export default function Setup({ config, group, names: initialNames, packs, onPackAdded, onStart, onBack }: Props) {
  const [names, setNames] = useState<string[]>(() => {
    const source = initialNames && initialNames.length > 0 ? initialNames : (config.names ?? [])
    if (source.length === config.players) return source.slice()
    const base = source.length > 0 ? source.slice() : defaultNames(config.players)
    while (base.length < config.players) base.push(`Jogador ${base.length + 1}`)
    return base.slice(0, config.players)
  })
  const [entrosas, setEntrosas] = useState(config.entrosas)
  const [pack, setPack] = useState(config.pack)
  const [minutes, setMinutes] = useState(config.minutes)
  const [mode, setMode] = useState<Mode>(config.mode)
  const [killSeconds, setKillSeconds] = useState(config.killSeconds)
  const [killChoice, setKillChoice] = useState(() =>
    KILL_OPTIONS.includes(config.killSeconds as (typeof KILL_OPTIONS)[number])
      ? config.killSeconds
      : 0,
  )
  const [customKill, setCustomKill] = useState(String(config.killSeconds))
  const [groupName, setGroupName] = useState(group)
  const [packDialog, setPackDialog] = useState(false)
  const [packNote, setPackNote] = useState('')
  const [rolling, setRolling] = useState(false)

  const packFlash = useRef<number | undefined>(undefined)
  const rollTimer = useRef<number | undefined>(undefined)

  const maxEntrosas = names.length >= PLAYERS_FOR_TWO_ENTROSAS ? 2 : 1
  const classic = mode === 'classico'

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
      window.clearTimeout(packFlash.current)
      window.clearInterval(rollTimer.current)
    },
    [],
  )

  const packOptions = [
    ...packs.map((item) => ({ value: item.slug, label: item.name })),
    { value: RANDOM_SLUG, label: 'Aleatório' },
  ]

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
        result.ok
          ? `“${pack.name}” salvo no Supabase.`
          : `“${pack.name}” vale só nesta partida: ${result.reason}`,
      )
    })
  }

  const selectMode = (next: Mode) => {
    setMode(next)
  }

  const selectKill = (value: number) => {
    setKillChoice(value)
    if (value === 0) {
      if (!(Number(customKill) >= CUSTOM_KILL_MIN)) setCustomKill('90')
      return
    }
    setKillSeconds(value)
    setCustomKill(String(value))
  }

  const start = () => {
    const clean = names.map((name, index) => name.trim() || `Jogador ${index + 1}`)
    const seconds = classic
      ? killSeconds
      : killChoice === 0
        ? clampKill(Number(customKill))
        : killChoice
    onStart(
      {
        players: clean.length,
        entrosas: Math.min(entrosas, maxEntrosas),
        pack,
        minutes,
        mode,
        killSeconds: seconds,
        names: clean,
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
        <PlayerRoster
          names={names}
          min={MIN_PLAYERS}
          max={MAX_PLAYERS}
          onChange={setNames}
          team={groupName}
          onTeam={setGroupName}
        />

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

        <ModeSelect value={mode} onChange={selectMode} />

        {classic ? (
          <>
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
          </>
        ) : (
          <>
            <Chips
              label="Tempo de Kill"
              options={[
                ...KILL_OPTIONS.map((value) => ({ value, label: `${value}s` })),
                { value: 0, label: 'Personalizado' },
              ]}
              value={killChoice}
              onChange={selectKill}
            />

            {killChoice === 0 ? (
              <div className="field">
                <label className="field__label" htmlFor="kill-seconds">
                  Segundos
                </label>
                <input
                  id="kill-seconds"
                  className="input"
                  type="number"
                  inputMode="numeric"
                  min={CUSTOM_KILL_MIN}
                  max={CUSTOM_KILL_MAX}
                  step={5}
                  value={customKill}
                  onChange={(event) => {
                    setCustomKill(event.target.value)
                    setKillSeconds(clampKill(Number(event.target.value)))
                  }}
                />
                <p className="muted">
                  De {CUSTOM_KILL_MIN} a {CUSTOM_KILL_MAX} segundos.
                </p>
              </div>
            ) : null}

            <p className="muted">
              {mode === 'dupla'
                ? 'Um Entrosa e uma Resenha. A turma precisa descobrir o assassino antes de virar minoria.'
                : 'Um ou dois Entrosas escondidos. A turma vota a cada rodada.'}
            </p>
          </>
        )}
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
