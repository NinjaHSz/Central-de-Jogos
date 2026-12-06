import Wordmark from '../components/Wordmark'

type Props = {
  onPlay: () => void
}

export default function Cover({ onPlay }: Props) {
  return (
    <section className="screen screen--cover screen--dock">
      <div className="cover__hero">
        <Wordmark className="wordmark--hero" />
        <p className="cover__tagline">Um de vocês não sabe a palavra.</p>
      </div>
      <button type="button" className="play" onClick={onPlay}>
        <span className="play__label">Jogar</span>
      </button>
    </section>
  )
}
