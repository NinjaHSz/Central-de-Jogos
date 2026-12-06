import Btn from '../../../design/Btn'
import { ACCUSED_POINTS, LAWYER_POINTS, type Verdict as VerdictKind } from '../game/engine'

type Props = {
  accused: string
  lawyer: string | null
  accusation: string
  verdict: VerdictKind | null
  last: boolean
  onDecide: (verdict: VerdictKind) => void
  onNext: () => void
}

export default function Verdict({
  accused,
  lawyer,
  accusation,
  verdict,
  last,
  onDecide,
  onNext,
}: Props) {
  if (!verdict) {
    return (
      <section className="screen screen--ars">
        <header className="screen__head">
          <span className="eyebrow">A plateia decide</span>
          <h1 className="title">Absolvido ou culpado?</h1>
          <p className="muted">Sem discussão longa: o grupo levanta a mão e toca no veredito.</p>
        </header>

        <article className="ars__case ars__case--compact">
          <span className="ars__case-label">O caso de {accused}</span>
          <p className="ars__case-text">{accusation}</p>
        </article>

        <div className="screen__foot">
          <div className="ars__actions">
            <Btn className="ars__absolve" onClick={() => onDecide('absolvido')}>
              Absolvido
            </Btn>
            <Btn variant="ghost" className="ars__convict" onClick={() => onDecide('culpado')}>
              Culpado
            </Btn>
          </div>
        </div>
      </section>
    )
  }

  const absolved = verdict === 'absolvido'

  return (
    <section className="screen screen--ars">
      <header className="screen__head">
        <span className="eyebrow">Sentença</span>
        <h1 className="title">{absolved ? `${accused} está livre` : `${accused} foi condenado`}</h1>
        <p className="muted">{accusation}</p>
      </header>

      <div className={`ars__stamp is-${verdict}`}>{absolved ? 'Absolvido' : 'Culpado'}</div>

      <ul className="ars__points">
        {absolved ? (
          <>
            <li className="ars__point">
              <span>{accused}</span>
              <strong>+{ACCUSED_POINTS} pts</strong>
            </li>
            {lawyer ? (
              <li className="ars__point">
                <span>{lawyer}, advogado</span>
                <strong>+{LAWYER_POINTS} pt</strong>
              </li>
            ) : null}
          </>
        ) : (
          <li className="ars__point">
            <span>Ninguém pontua nesta rodada</span>
            <strong>0 pt</strong>
          </li>
        )}
      </ul>

      <div className="screen__foot">
        <Btn block onClick={onNext}>
          {last ? 'Ver placar' : 'Próximo caso'}
        </Btn>
      </div>
    </section>
  )
}
