import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Pack } from '../data/packs'
import { addTheme, deleteTheme, renameTheme, setThemeWords } from '../lib/themes'

type Props = {
  packs: Pack[]
  onChange: (packs: Pack[]) => void
  onClose: () => void
}

export default function PackWordsDialog({ packs, onChange, onClose }: Props) {
  const [open, setOpen] = useState('')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [words, setWords] = useState('')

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

  const create = () => {
    const next = addTheme(packs, name, words.split(/[\n,;]+/))
    if (next.length === packs.length) return
    onChange(next)
    setOpen(next[next.length - 1].slug)
    setName('')
    setWords('')
    setCreating(false)
  }

  // Portal pelo mesmo motivo do NewPackDialog: o .screen tem transform de
  // entrada e prenderia o position: fixed dentro da página.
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
            <p className="muted">Toque num tema para abrir e mexer nas palavras.</p>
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
              create()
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
              placeholder="ex.: Praia com os primos"
              onChange={(event) => setName(event.target.value)}
            />
            <label className="theme__label" htmlFor="theme-words">
              Palavras
            </label>
            <textarea
              id="theme-words"
              className="input theme__textarea"
              value={words}
              placeholder="uma por linha, ou separadas por vírgula"
              onChange={(event) => setWords(event.target.value)}
            />
            <div className="theme__actions">
              <button
                type="submit"
                className="theme__btn theme__btn--on"
                disabled={name.trim().length < 2 || words.trim().length === 0}
              >
                Criar tema
              </button>
              <button type="button" className="theme__btn" onClick={() => setCreating(false)}>
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button type="button" className="theme__btn theme__btn--on" onClick={() => setCreating(true)}>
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
                      {pack.words.length} {pack.words.length === 1 ? 'palavra' : 'palavras'}
                    </span>
                    <span className="theme__mark" aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen ? (
                    <ThemeEditor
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
      </div>
    </div>,
    document.body,
  )
}

type EditorProps = {
  pack: Pack
  packs: Pack[]
  onChange: (packs: Pack[]) => void
  onDeleted: () => void
}

function ThemeEditor({ pack, packs, onChange, onDeleted }: EditorProps) {
  const [name, setName] = useState(pack.name)
  const [word, setWord] = useState('')
  const [sure, setSure] = useState(false)

  const commitName = () => {
    const next = renameTheme(packs, pack.slug, name)
    onChange(next)
    setName(next.find((item) => item.slug === pack.slug)?.name ?? name)
  }

  const addWord = () => {
    if (word.trim().length === 0) return
    onChange(setThemeWords(packs, pack.slug, [...pack.words, word]))
    setWord('')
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
          onChange={(event) => setName(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
      </div>

      <div className="theme__field">
        <span className="theme__label">Palavras ({pack.words.length})</span>
        <div className="theme__words">
          {pack.words.map((item, index) => (
            <span className="theme__word" key={`${item}-${index}`}>
              {item}
              <button
                type="button"
                className="theme__drop"
                aria-label={`Remover ${item}`}
                disabled={pack.words.length <= 1}
                onClick={() =>
                  onChange(
                    setThemeWords(
                      packs,
                      pack.slug,
                      pack.words.filter((_, position) => position !== index),
                    ),
                  )
                }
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
            maxLength={40}
            placeholder="nova palavra"
            aria-label={`Nova palavra em ${pack.name}`}
            onChange={(event) => setWord(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              addWord()
            }}
          />
          <button
            type="button"
            className="theme__btn"
            aria-label={`Adicionar palavra em ${pack.name}`}
            disabled={word.trim().length === 0}
            onClick={addWord}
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
              onClick={() => {
                onChange(deleteTheme(packs, pack.slug))
                onDeleted()
              }}
            >
              Apagar de vez
            </button>
            <button type="button" className="theme__btn" onClick={() => setSure(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" className="theme__btn" onClick={() => setSure(true)}>
            Apagar tema
          </button>
        )}
      </div>
    </div>
  )
}
