import { useState } from 'react'
import Btn from '../../../design/Btn'
import PackWordsDialog from '../components/PackWordsDialog'
import type { Pack } from '../data/packs'
import { loadWords, removeWord, type WordEntry } from '../lib/history'

type Props = {
  onBack: () => void
  packs: Pack[]
  onPacksChange: (packs: Pack[]) => void
}

function when(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

export default function History({ onBack, packs, onPacksChange }: Props) {
  const [words, setWords] = useState<WordEntry[]>(loadWords)
  const [showPacks, setShowPacks] = useState(false)

  return (
    <section className="screen screen--history">
      <header className="screen__head">
        <button type="button" className="link" onClick={onBack}>
          Voltar
        </button>
        <div className="head__row">
          <h1 className="title">Histórico de palavras</h1>
          <button type="button" className="head__action" onClick={() => setShowPacks(true)}>
            Ver temas
          </button>
        </div>
        <p className="muted">
          {words.length > 0
            ? `${words.length} palavra(s) já sorteadas neste aparelho.`
            : 'As palavras que saírem nas rodadas aparecem aqui.'}
        </p>
      </header>

      {words.length > 0 ? (
        <ol className="history">
          {words.map((entry, index) => (
            <li className="history__row" key={`${entry.at}-${index}`}>
              <span className="history__word">{entry.word}</span>
              <span className="history__pack">
                {entry.pack ? `${entry.pack} · ` : ''}
                {when(entry.at)}
              </span>
              <button
                type="button"
                className="history__drop"
                aria-label={`Remover ${entry.word} do histórico`}
                onClick={() => setWords(removeWord(index))}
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

      {showPacks ? (
        <PackWordsDialog
          packs={packs}
          onChange={onPacksChange}
          onClose={() => setShowPacks(false)}
        />
      ) : null}
    </section>
  )
}
