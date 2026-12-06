import Btn from '../../../design/Btn'
import Timer from '../../entrosa/components/Timer'

type Props = {
  accused: string
  accusation: string
  lawyer: string | null
  endsAt: number
  totalMs: number
  onTimeUp: () => void
  onStop: () => void
}

export default function Trial({
  accused,
  accusation,
  lawyer,
  endsAt,
  totalMs,
  onTimeUp,
  onStop,
}: Props) {
  return (
    <section className="screen screen--ars screen--ars-trial">
      <header className="ars__head">
        <span className="eyebrow">Réu: {accused}</span>
        <span className="ars__pill">{lawyer ? `Advogado: ${lawyer}` : 'Sem advogado'}</span>
      </header>

      {totalMs > 0 ? (
        <Timer endsAt={endsAt} totalMs={totalMs} onTimeUp={onTimeUp} />
      ) : (
        <p className="ars__attack">Sem cronômetro: encerre quando a plateia cansar.</p>
      )}

      <article className="ars__case ars__case--compact">
        <span className="ars__case-label">Acusação</span>
        <p className="ars__case-text">{accusation}</p>
      </article>

      <p className="ars__attack">Ataquem: perguntem, duvidem, exagerem. O réu e o advogado respondem.</p>

      <div className="screen__foot">
        <Btn variant="ghost" block onClick={onStop}>
          Encerrar defesa
        </Btn>
      </div>
    </section>
  )
}
