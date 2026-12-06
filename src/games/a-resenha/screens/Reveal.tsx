import Btn from '../../../design/Btn'
import BackLink from '../components/BackLink'

type Props = {
  accused: string
  accusation: string
  lawyer: string | null
  seconds: number
  onStart: () => void
}

export default function Reveal({ accused, accusation, lawyer, seconds, onStart }: Props) {
  return (
    <section className="screen screen--ars">
      <header className="screen__head">
        <BackLink />
        <span className="eyebrow">Auto de acusação</span>
        <h1 className="title">O caso de {accused}</h1>
        <p className="muted">Leia em silêncio. Depois mostre pro grupo e comece a defesa.</p>
      </header>

      <article className="ars__case">
        <span className="ars__case-label">Consta nos autos</span>
        <p className="ars__case-text">{accusation}</p>
      </article>

      {lawyer ? (
        <div className="ars__role">
          <span className="ars__role-mark" aria-hidden="true">
            §
          </span>
          <span className="ars__role-text">
            <span className="ars__role-label">Advogado sorteado</span>
            <span className="ars__role-name">{lawyer} defende com você</span>
          </span>
        </div>
      ) : (
        <div className="ars__role is-solo">
          <span className="ars__role-mark" aria-hidden="true">
            !
          </span>
          <span className="ars__role-text">
            <span className="ars__role-label">Sem advogado</span>
            <span className="ars__role-name">Você está por sua conta</span>
          </span>
        </div>
      )}

      <div className="screen__foot">
        <Btn block onClick={onStart}>
          Começar defesa ({seconds}s)
        </Btn>
      </div>
    </section>
  )
}
