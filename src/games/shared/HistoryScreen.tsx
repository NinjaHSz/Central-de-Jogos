import { useState } from 'react'
import Btn from '../../design/Btn'
import type { Pack } from '../entrosa/data/packs'
import { loadUses, removeUse, type UseEntry } from './history'
import ThemesDialog from './ThemesDialog'
import type { GameId } from './themes'

type Props = {
  game: GameId
  title: string
  empty: string
  noun: 'palavras' | 'acusações'
  packs: Pack[]
  onPacksChange: (packs: Pack[]) => void
  onBack: () => void
}

function when(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

export default function HistoryScreen({
  game,
  title,
  empty,
  noun,
  packs,
  onPacksChange,
  onBack,
}: Props) {
  const [entries, setEntries] = useState<UseEntry[]>(() => loadUses(game))
  const [showThemes, setShowThemes] = useState(false)

  return (
    <section className="screen screen--history">
      <header className="screen__head">
        <button type="button" className="link" onClick={onBack}>
          Voltar
        </button>
        <div className="head__row">
          <h1 className="title">{title}</h1>
          <button type="button" className="head__action" onClick={() => setShowThemes(true)}>
            Ver temas
          </button>
        </div>
        <p className="muted">
          {entries.length > 0
            ? `${entries.length} ${noun} já sorteadas neste aparelho.`
            : empty}
        </p>
      </header>

      {entries.length > 0 ? (
        <ol className="history">
          {entries.map((entry, index) => (
            <li className="history__row" key={`${entry.at}-${index}`}>
              <span className="history__word">{entry.label}</span>
              <span className="history__pack">
                {entry.pack ? `${entry.pack} · ` : ''}
                {when(entry.at)}
              </span>
              <button
                type="button"
                className="history__drop"
                aria-label={`Remover ${entry.label} do histórico`}
                onClick={() => setEntries(removeUse(game, index))}
              >
                ×
              </button>
            </li>
          ))}
        </ol>
      ) : null}

      <div className="screen__foot">
        <Btn block onClick={onBack}>
          Voltar ao início
        </Btn>
      </div>

      {showThemes ? (
        <ThemesDialog
          game={game}
          noun={noun}
          packs={packs}
          onChange={onPacksChange}
          onClose={() => setShowThemes(false)}
        />
      ) : null}
    </section>
  )
}
