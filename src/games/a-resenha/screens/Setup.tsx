import { useState } from 'react'
import Btn from '../../../design/Btn'
import Chips from '../../../design/Chips'
import Segmented from '../../../design/Segmented'
import AiPackDialog from '../../shared/AiPackDialog'
import PlayerRoster from '../../shared/PlayerRoster'
import { makeTheme, saveTheme } from '../../shared/themes'
import type { Pack } from '../../entrosa/data/packs'
import { CASE_PACKS, RANDOM_CASE_SLUG } from '../data/cases'
import {
  DEFENSE_SECONDS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  defaultNames,
  type DefenseSeconds,
  type Mode,
} from '../game/engine'

export type SetupConfig = {
  names: string[]
  mode: Mode
  seconds: DefenseSeconds
  pack: string
}

type Props = {
  packs: Pack[]
  initial: SetupConfig | null
  onStart: (config: SetupConfig) => void
  onPackAdded: (pack: Pack) => void
  onBack: () => void
}

const TIME_LABEL: Record<DefenseSeconds, string> = {
  0: 'Sem tempo',
  45: '45s',
  60: '1 min',
  90: '1:30',
}

export default function Setup({ packs, initial, onStart, onPackAdded, onBack }: Props) {
  const [names, setNames] = useState<string[]>(() => initial?.names ?? defaultNames(4))
  const [mode, setMode] = useState<Mode>(initial?.mode ?? 'solo')
  const [seconds, setSeconds] = useState<DefenseSeconds>(initial?.seconds ?? 60)
  const [pack, setPack] = useState(initial?.pack ?? CASE_PACKS[0].slug)
  const [aiOpen, setAiOpen] = useState(false)
  const [note, setNote] = useState('')

  const packOptions = [
    ...packs.map((item) => ({ value: item.slug, label: item.name })),
    { value: RANDOM_CASE_SLUG, label: 'Aleatório' },
  ]

  const start = () => {
    onStart({
      names: names.map((name, index) => name.trim() || `Jogador ${index + 1}`),
      mode,
      seconds,
      pack,
    })
  }

  const createPack = (result: { title: string; words: string[] }) => {
    const created = makeTheme('a-resenha', packs, result.title, result.words)
    setAiOpen(false)
    if (!created) {
      setNote('A IA devolveu um pacote vazio. Tente de novo.')
      return
    }
    onPackAdded(created)
    setPack(created.slug)
    void saveTheme('a-resenha', created).then((reply) => {
      setNote(
        reply.ok
          ? `“${created.name}” salvo no Supabase.`
          : `“${created.name}” vale só nesta partida: ${reply.reason}`,
      )
    })
  }

  return (
    <section className="screen screen--ars">
      <header className="screen__head">
        <button type="button" className="link" onClick={onBack}>
          Voltar
        </button>
        <h1 className="title">A Resenha</h1>
        <p className="muted">
          Um acusado, uma situação absurda e o grupo inteiro atacando. Sobreviva ao julgamento.
        </p>
      </header>

      <div className="panel">
        <PlayerRoster names={names} min={MIN_PLAYERS} max={MAX_PLAYERS} onChange={setNames} />

        <Chips
          label="Modo de julgamento"
          options={[
            { value: 'solo', label: 'Sozinho' },
            { value: 'lawyer', label: 'Com advogado' },
          ]}
          value={mode}
          onChange={(value) => setMode(value as Mode)}
          note={
            mode === 'lawyer'
              ? 'A cada caso, alguém da mesa é sorteado advogado e defende junto.'
              : 'O acusado se defende sem ajuda. Boa sorte.'
          }
        />

        <Chips
          label="Pacote de acusações"
          options={packOptions}
          value={pack}
          onChange={(value) => setPack(value)}
          note={note}
          action={
            <button
              type="button"
              className="chip-add"
              aria-label="Criar pacote de acusações com IA"
              title="Criar pacote com IA"
              onClick={() => setAiOpen(true)}
            >
              +
            </button>
          }
        />

        <Segmented
          label="Tempo de defesa"
          options={DEFENSE_SECONDS.map((value) => ({ value, label: TIME_LABEL[value] }))}
          value={seconds}
          onChange={(value) => setSeconds(value as DefenseSeconds)}
        />
      </div>

      <div className="screen__foot">
        <Btn block onClick={start}>
          Abrir o tribunal
        </Btn>
      </div>

      {aiOpen ? (
        <AiPackDialog
          game="a-resenha"
          noun="acusações"
          onCreate={createPack}
          onClose={() => setAiOpen(false)}
        />
      ) : null}
    </section>
  )
}
