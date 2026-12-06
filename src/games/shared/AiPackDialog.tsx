import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import Btn from '../../design/Btn'
import Segmented from '../../design/Segmented'
import { generateItems, ITEM_COUNT_OPTIONS, MAX_DESCRIPTION, MAX_TITLE } from './ai'
import { MAX_ITEM_CHARS, type GameId } from './themes'

type Props = {
  game: GameId
  noun: 'palavras' | 'acusações'
  onCreate: (pack: { title: string; words: string[] }) => void
  onClose: () => void
}

export default function AiPackDialog({ game, noun, onCreate, onClose }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [count, setCount] = useState<number>(ITEM_COUNT_OPTIONS[2])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [busy, onClose])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return

    const cleanTitle = title.trim()
    const cleanDescription = description.trim()
    if (cleanTitle.length < 2) {
      setError('Dê um título pro pacote.')
      return
    }
    if (cleanDescription.length < 8) {
      setError('Descreva o tema com um pouco mais de detalhe.')
      return
    }

    setBusy(true)
    setError('')
    try {
      const words = await generateItems(
        game,
        { title: cleanTitle, description: cleanDescription, count },
        MAX_ITEM_CHARS[game],
      )
      onCreate({ title: cleanTitle.slice(0, MAX_TITLE), words })
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'A IA não respondeu. Tente de novo.')
      setBusy(false)
    }
  }

  const dismiss = () => {
    if (!busy) onClose()
  }

  return createPortal(
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dismiss()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ai-pack-title">
        <div className="modal__head">
          <div>
            <h2 className="modal__title" id="ai-pack-title">
              Pacote com IA
            </h2>
            <p className="muted">Descreva o tema e a IA monta o baralho de {noun}.</p>
          </div>
          <button
            type="button"
            className="modal__close"
            aria-label="Fechar"
            disabled={busy}
            onClick={dismiss}
          >
            ×
          </button>
        </div>

        <form className="panel" onSubmit={submit}>
          <div className="field">
            <label className="field__label" htmlFor="ai-title">
              Título do pacote
            </label>
            <input
              id="ai-title"
              className="input"
              value={title}
              maxLength={MAX_TITLE}
              autoFocus
              placeholder={game === 'a-resenha' ? 'ex.: vergonha na casa da sogra' : 'ex.: praia com os primos'}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="ai-theme">
              Descrição do tema
            </label>
            <textarea
              id="ai-theme"
              className="textarea"
              value={description}
              maxLength={MAX_DESCRIPTION}
              rows={3}
              placeholder={
                game === 'a-resenha'
                  ? 'ex.: situações de vergonha adulta, flerte, família e ressaca'
                  : 'ex.: comidas de praia, bebidas geladas e o que rola no calçadão'
              }
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <Segmented
            label={`Quantidade de ${noun}`}
            options={ITEM_COUNT_OPTIONS.map((value) => ({ value, label: String(value) }))}
            value={count}
            onChange={setCount}
          />

          {error ? (
            <p className="form__error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="modal__actions">
            <Btn variant="ghost" disabled={busy} onClick={dismiss}>
              Cancelar
            </Btn>
            <Btn type="submit" disabled={busy}>
              {busy ? 'Gerando…' : 'Gerar pacote'}
            </Btn>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
