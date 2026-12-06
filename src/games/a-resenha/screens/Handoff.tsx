import Btn from '../../../design/Btn'
import BackLink from '../components/BackLink'

type Props = {
  accused: string
  index: number
  total: number
  onStart: () => void
}

export default function Handoff({ accused, index, total, onStart }: Props) {
  return (
    <section className="screen screen--ars">
      <header className="screen__head">
        <BackLink />
        <span className="eyebrow">
          Caso {index + 1} de {total}
        </span>
        <h1 className="title">Passe o celular para {accused}</h1>
        <p className="muted">Ninguém espia a acusação. O grupo só vê na hora do julgamento.</p>
      </header>

      <ol className="ars__rules">
        <li>
          <span className="ars__step" aria-hidden="true">
            1
          </span>
          Leia a acusação em silêncio e respire fundo.
        </li>
        <li>
          <span className="ars__step" aria-hidden="true">
            2
          </span>
          O grupo ataca: pergunta, duvida, exagera.
        </li>
        <li>
          <span className="ars__step" aria-hidden="true">
            3
          </span>
          No fim, a plateia decide o veredito.
        </li>
      </ol>

      <div className="screen__foot">
        <Btn block onClick={onStart}>
          Ver acusação
        </Btn>
      </div>
    </section>
  )
}
