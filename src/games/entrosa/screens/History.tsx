import Btn from '../../../design/Btn'
import { loadWords } from '../lib/history'

type Props = {
  onBack: () => void
}

function when(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  } catch {
    return ''
  }
}

export default function History({ onBack }: Props) {
  const words = loadWords()

  return (
    <section className="screen screen--history">
      <header className="screen__head">
        <button type="button" className="link" onClick={onBack}>
          Voltar
        </button>
        <h1 className="title">Histórico de palavras</h1>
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
            </li>
          ))}
        </ol>
      ) : null}

      <div className="screen__foot">
        <Btn block onClick={onBack}>
          Voltar ao início
        </Btn>
      </div>
    </section>
  )
}
