import { useEffect, useState } from 'react'
import Btn from '../../../design/Btn'
import Chips from '../../../design/Chips'
import Segmented from '../../../design/Segmented'
import PlayerRoster from '../../shared/PlayerRoster'
import { RANDOM_SLUG, type Pack } from '../../entrosa/data/packs'
import BackLink from '../components/BackLink'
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
}

export default function Setup({ packs, initial, onStart }: Props) {
  const [names, setNames] = useState<string[]>(() => initial?.names ?? defaultNames(4))
  const [pack, setPack] = useState(initial?.pack ?? RANDOM_SLUG)
  const [seconds, setSeconds] = useState<TurnSeconds>(initial?.seconds ?? 90)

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

  return (
    <section className="screen screen--qse">
      <header className="screen__head">
        <BackLink />
        <h1 className="title">Quem sou eu?</h1>
        <p className="muted">Celular na testa: o grupo vê a carta e responde só sim ou não.</p>
      </header>

      <div className="panel">
        <PlayerRoster
          names={names}
          min={MIN_PLAYERS}
          max={MAX_PLAYERS}
          onChange={setNames}
        />

        <Chips
          label="Tema das cartas"
          options={options}
          value={pack}
          onChange={(value) => setPack(value)}
        />

        <Segmented
          label="Tempo por jogador"
          options={TURN_SECONDS.map((value) => ({
            value,
            label: value === 60 ? '1 min' : value === 90 ? '1:30' : '2 min',
          }))}
          value={seconds}
          onChange={(value) => setSeconds(value as TurnSeconds)}
        />
      </div>

      <div className="screen__foot">
        <Btn block onClick={start}>
          Começar
        </Btn>
      </div>
    </section>
  )
}
