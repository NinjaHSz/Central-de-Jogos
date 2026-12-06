import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Pack } from '../data/packs'
import { loadPacks } from '../lib/store'

type Props = {
  onClose: () => void
}

export default function PackWordsDialog({ onClose }: Props) {
  const [packs, setPacks] = useState<Pack[] | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    let alive = true
    void loadPacks().then((list) => {
      if (alive) setPacks(list)
    })

    return () => {
      alive = false
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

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
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="pack-words-title">
        <div className="modal__head">
          <div>
            <h2 className="modal__title" id="pack-words-title">
              Palavras por tema
            </h2>
            <p className="muted">O que pode sair em cada pacote.</p>
          </div>
          <button type="button" className="modal__close" aria-label="Fechar" onClick={onClose}>
            ×
          </button>
        </div>

        {packs === null ? (
          <p className="muted">Carregando temas…</p>
        ) : (
          <ul className="packlist">
            {packs.map((pack) => (
              <li className="packlist__item" key={pack.slug}>
                <div className="packlist__head">
                  <span className="packlist__name">{pack.name}</span>
                  <span className="packlist__count">
                    {pack.words.length} {pack.words.length === 1 ? 'palavra' : 'palavras'}
                  </span>
                </div>
                <p className="packlist__words">{pack.words.join(' · ')}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body,
  )
}
