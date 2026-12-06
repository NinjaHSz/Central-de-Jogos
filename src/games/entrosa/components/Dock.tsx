type Props = {
  onHistory: () => void
}

export default function Dock({ onHistory }: Props) {
  return (
    <nav className="dock" aria-label="Navegação do Entrosa">
      <a className="dock__item" href="/">
        <span className="dock__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="2" />
            <rect x="14" y="3" width="7" height="7" rx="2" />
            <rect x="3" y="14" width="7" height="7" rx="2" />
            <rect x="14" y="14" width="7" height="7" rx="2" />
          </svg>
        </span>
        Game Central
      </a>
      <button type="button" className="dock__item" onClick={onHistory}>
        <span className="dock__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7" />
            <path d="M3 4v5h5" />
            <path d="M12 8v4l3 2" />
          </svg>
        </span>
        Histórico
      </button>
    </nav>
  )
}
