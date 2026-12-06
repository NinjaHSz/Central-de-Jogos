import './entry.css'
import Dock from './Dock'

type Props = {
  title: string
  tagline: string
  onPlay: () => void
  onHistory: () => void
}

/** Capa igual à do Entrosa: marca grande, aposta e dock com o histórico. */
export default function Entry({ title, tagline, onPlay, onHistory }: Props) {
  return (
    <section className="screen screen--cover screen--dock">
      <div className="cover__hero">
        <h1 className="wordmark wordmark--hero">{title}</h1>
        <p className="cover__tagline">{tagline}</p>
      </div>
      <button type="button" className="play" onClick={onPlay}>
        <span className="play__label">Jogar</span>
      </button>
      <Dock onHistory={onHistory} />
    </section>
  )
}
