import { useEffect, useState } from 'react'
import Btn from '../../../design/Btn'
import Chips from '../../../design/Chips'
import Segmented from '../../../design/Segmented'
import AiPackDialog from '../../shared/AiPackDialog'
import PlayerRoster from '../../shared/PlayerRoster'
import { makeTheme, saveTheme } from '../../shared/themes'
import { RANDOM_SLUG, type Pack } from '../../entrosa/data/packs'
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  TURN_SECONDS,
  defaultNames,
  type TurnSeconds,
} from '../game/engine'

export type SetupConfig = {
  names: string[]
  pack: string
  seconds: TurnSeconds
}

type Props = {
  packs: Pack[]
  initial: SetupConfig | null
  onStart: (config: SetupConfig) => void
  onPackAdded: (pack: Pack) => void
  onBack: () => void
}

const TIME_LABEL: Record<TurnSeconds, string> = {
  0: 'Sem tempo',
  60: '1 min',
  90: '1:30',
  120: '2 min',
}

export default function Setup({ packs, initial, onStart, onPackAdded, onBack }: Props) {
  const [names, setNames] = useState<string[]>(() => initial?.names ?? defaultNames(4))
  const [pack, setPack] = useState(initial?.pack ?? RANDOM_SLUG)
  const [seconds, setSeconds] = useState<TurnSeconds>(initial?.seconds ?? 90)
  const [aiOpen, setAiOpen] = useState(false)
  const [note, setNote] = useState('')

  // Tema salvo que sumiu do baralho: volta pro primeiro em vez de ficar sem chip.
  useEffect(() => {
    const valid = pack === RANDOM_SLUG || packs.some((item) => item.slug === pack)
    if (!valid) setPack(packs[0]?.slug ?? RANDOM_SLUG)
  }, [pack, packs])

  const options = [
    ...packs.map((item) => ({ value: item.slug, label: item.name })),
    { value: RANDOM_SLUG, label: 'Aleatório' },
  ]

  const start = () => {
    onStart({
      names: names.map((name, index) => name.trim() || `Jogador ${index + 1}`),
      pack,
      seconds,
    })
  }

  const createPack = (result: { title: string; words: string[] }) => {
    const created = makeTheme('quem-sou-eu', packs, result.title, result.words)
    setAiOpen(false)
    if (!created) {
      setNote('A IA devolveu um pacote vazio. Tente de novo.')
      return
    }
    onPackAdded(created)
    setPack(created.slug)
    void saveTheme('quem-sou-eu', created).then((reply) => {
      setNote(
        reply.ok
          ? `“${created.name}” salvo no Supabase.`
          : `“${created.name}” vale só nesta partida: ${reply.reason}`,
      )
    })
  }

  return (
    <section className="screen screen--qse">
      <header className="screen__head">
        <button type="button" className="link" onClick={onBack}>
          Voltar
        </button>
        <h1 className="title">Quem sou eu?</h1>
        <p className="muted">Celular na testa: o grupo vê a carta e responde só sim ou não.</p>
      </header>

      <div className="panel">
        <PlayerRoster names={names} min={MIN_PLAYERS} max={MAX_PLAYERS} onChange={setNames} />

        <Chips
          label="Tema das cartas"
          options={options}
          value={pack}
          onChange={(value) => setPack(value)}
          note={note}
          action={
            <button
              type="button"
              className="chip-add"
              aria-label="Criar pacote de cartas com IA"
              title="Criar pacote com IA"
              onClick={() => setAiOpen(true)}
            >
              +
            </button>
          }
        />

        <Segmented
          label="Tempo por jogador"
          options={TURN_SECONDS.map((value) => ({ value, label: TIME_LABEL[value] }))}
          value={seconds}
          onChange={(value) => setSeconds(value as TurnSeconds)}
        />
      </div>

      <div className="screen__foot">
        <Btn block onClick={start}>
          Começar
        </Btn>
      </div>

      {aiOpen ? (
        <AiPackDialog
          game="quem-sou-eu"
          noun="palavras"
          onCreate={createPack}
          onClose={() => setAiOpen(false)}
        />
      ) : null}
    </section>
  )
}
