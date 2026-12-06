import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Pack } from '../entrosa/data/packs'
import {
  MAX_ITEM_CHARS,
  cleanItems,
  cleanName,
  makeTheme,
  removeTheme,
  saveTheme,
  type GameId,
} from './themes'

type Props = {
  game: GameId
  noun: 'palavras' | 'acusações'
  packs: Pack[]
  onChange: (packs: Pack[]) => void
  onClose: () => void
}

export default function ThemesDialog({ game, noun, packs, onChange, onClose }: Props) {
  const [open, setOpen] = useState('')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [words, setWords] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const singular = noun === 'acusações' ? 'acusação' : 'palavra'

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  const create = async () => {
    const pack = makeTheme(game, packs, name, words.split(/[\n,;]+/))
    if (!pack) {
      setNote(`Dê um nome com 2 letras ou mais e pelo menos uma ${singular}.`)
      return
    }
    setBusy(true)
    const result = await saveTheme(game, pack)
    setBusy(false)
    if (!result.ok) {
      setNote(result.reason)
      return
    }
    onChange([...packs, pack])
    setOpen(pack.slug)
    setName('')
    setWords('')
    setCreating(false)
    setNote('')
  }

  return createPortal(
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="themes-title">
        <div className="modal__head">
          <div>
            <h2 className="modal__title" id="themes-title">
              Temas
            </h2>
            <p className="muted">Toque num tema para abrir e mexer nas {noun}.</p>
          </div>
          <button type="button" className="modal__close" aria-label="Fechar" onClick={onClose}>
            ×
          </button>
        </div>

        {creating ? (
          <form
            className="theme__form"
            onSubmit={(event) => {
              event.preventDefault()
              void create()
            }}
          >
            <label className="theme__label" htmlFor="theme-name">
              Nome do tema
            </label>
            <input
              id="theme-name"
              className="input"
              value={name}
              maxLength={30}
              placeholder="ex.: vergonha da família"
              onChange={(event) => setName(event.target.value)}
            />
            <label className="theme__label" htmlFor="theme-words">
              {noun === 'acusações' ? 'Acusações' : 'Palavras'}
            </label>
            <textarea
              id="theme-words"
              className="input theme__textarea"
              value={words}
              placeholder={`uma ${singular} por linha, ou separadas por vírgula`}
              onChange={(event) => setWords(event.target.value)}
            />
            <div className="theme__actions">
              <button
                type="submit"
                className="theme__btn theme__btn--on"
                disabled={busy || name.trim().length < 2 || words.trim().length === 0}
              >
                {busy ? 'Salvando…' : 'Criar tema'}
              </button>
              <button
                type="button"
                className="theme__btn"
                disabled={busy}
                onClick={() => setCreating(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            className="theme__btn theme__btn--on"
            onClick={() => {
              setCreating(true)
              setNote('')
            }}
          >
            + Novo tema
          </button>
        )}

        {packs.length === 0 ? (
          <p className="muted">Nenhum tema ainda. Crie o primeiro acima.</p>
        ) : (
          <ul className="themes">
            {packs.map((pack) => {
              const isOpen = open === pack.slug
              return (
                <li className={`theme${isOpen ? ' is-open' : ''}`} key={pack.slug}>
                  <button
                    type="button"
                    className="theme__head"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? '' : pack.slug)}
                  >
                    <span className="theme__name">{pack.name}</span>
                    <span className="theme__count">
                      {pack.words.length} {pack.words.length === 1 ? singular : noun}
                    </span>
                    <span className="theme__mark" aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen ? (
                    <ThemeEditor
                      game={game}
                      pack={pack}
                      packs={packs}
                      onChange={onChange}
                      onDeleted={() => setOpen('')}
                    />
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}

        <p className="theme__note" role="status" aria-live="polite">
          {note}
        </p>
      </div>
    </div>,
    document.body,
  )
}

type EditorProps = {
  game: GameId
  pack: Pack
  packs: Pack[]
  onChange: (packs: Pack[]) => void
  onDeleted: () => void
}

function ThemeEditor({ game, pack, packs, onChange, onDeleted }: EditorProps) {
  const [name, setName] = useState(pack.name)
  const [word, setWord] = useState('')
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const maxChars = MAX_ITEM_CHARS[game]

  const commit = async (next: Pack) => {
    setBusy(true)
    const result = await saveTheme(game, next)
    setBusy(false)
    if (!result.ok) {
      setNote(result.reason)
      return false
    }
    onChange(packs.map((item) => (item.slug === next.slug ? next : item)))
    setNote('')
    return true
  }

  const commitName = async () => {
    const title = cleanName(name)
    if (title.length < 2 || title === pack.name) {
      setName(pack.name)
      return
    }
    if (await commit({ ...pack, name: title })) setName(title)
  }

  const addWord = async () => {
    const list = cleanItems([...pack.words, word], maxChars)
    if (list.length === pack.words.length) return
    if (await commit({ ...pack, words: list })) setWord('')
  }

  const dropWord = (index: number) => {
    if (pack.words.length <= 1) return
    void commit({ ...pack, words: pack.words.filter((_, position) => position !== index) })
  }

  const drop = async () => {
    setBusy(true)
    const result = await removeTheme(game, pack.slug)
    setBusy(false)
    if (!result.ok) {
      setNote(result.reason)
      setSure(false)
      return
    }
    onChange(packs.filter((item) => item.slug !== pack.slug))
    onDeleted()
  }

  return (
    <div className="theme__body">
      <div className="theme__field">
        <label className="theme__label" htmlFor={`theme-name-${pack.slug}`}>
          Nome
        </label>
        <input
          id={`theme-name-${pack.slug}`}
          className="input"
          value={name}
          maxLength={30}
          disabled={busy}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => {
            void commitName()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
      </div>

      <div className="theme__field">
        <span className="theme__label">Itens ({pack.words.length})</span>
        <div className="theme__words">
          {pack.words.map((item, index) => (
            <span className="theme__word" key={`${item}-${index}`}>
              {item}
              <button
                type="button"
                className="theme__drop"
                aria-label={`Remover ${item}`}
                disabled={busy || pack.words.length <= 1}
                onClick={() => dropWord(index)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="theme__add">
          <input
            className="input"
            value={word}
            maxLength={maxChars}
            placeholder="novo item"
            aria-label={`Novo item em ${pack.name}`}
            disabled={busy}
            onChange={(event) => setWord(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              void addWord()
            }}
          />
          <button
            type="button"
            className="theme__btn"
            aria-label={`Adicionar item em ${pack.name}`}
            disabled={busy || word.trim().length === 0}
            onClick={() => {
              void addWord()
            }}
          >
            +
          </button>
        </div>
      </div>

      <div className="theme__actions">
        {sure ? (
          <>
            <button
              type="button"
              className="theme__btn theme__btn--danger"
              disabled={busy}
              onClick={() => {
                void drop()
              }}
            >
              {busy ? 'Apagando…' : 'Apagar de vez'}
            </button>
            <button
              type="button"
              className="theme__btn"
              disabled={busy}
              onClick={() => setSure(false)}
            >
              Cancelar
            </button>
          </>
        ) : (
          <button
            type="button"
            className="theme__btn"
            disabled={busy}
            onClick={() => setSure(true)}
          >
            Apagar tema
          </button>
        )}
      </div>

      <p className="theme__note" role="status" aria-live="polite">
        {note}
      </p>
    </div>
  )
}
