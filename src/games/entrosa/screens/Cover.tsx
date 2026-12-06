import Wordmark from '../components/Wordmark'

type Props = {
  onPlay: () => void
  onHistory: () => void
}

export default function Cover({ onPlay, onHistory }: Props) {
  return (
    <section className="screen screen--cover">
      <div className="cover__hero">
        <Wordmark className="wordmark--hero" />
        <p className="cover__tagline">Um de vocês não sabe a palavra.</p>
      </div>
      <div className="cover__hole">
        <button
          type="button"
          className="hole__history"
          aria-label="Histórico de palavras"
          onClick={onHistory}
        >
          Histórico
        </button>
        <button type="button" className="play" onClick={onPlay}>
          <span className="play__label">Jogar</span>
        </button>
      </div>
      <a className="cover__hub" href="/">
        Game Central
      </a>
    </section>
  )
}
