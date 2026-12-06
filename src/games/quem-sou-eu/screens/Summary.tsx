import Btn from '../../../design/Btn'

type Props = {
  player: string
  hits: number
  passes: number
  last: boolean
  onNext: () => void
}

export default function Summary({ player, hits, passes, last, onNext }: Props) {
  return (
    <section className="screen screen--qse">
      <header className="screen__head">
        <span className="eyebrow">Fim do turno</span>
        <h1 className="title">
          {player} acertou {hits}
        </h1>
        <p className="muted">
          {passes === 0
            ? 'Nenhum passe. O grupo foi cruel.'
            : `${passes} ${passes === 1 ? 'passe' : 'passes'} para as próximas.`}
        </p>
      </header>

      <div className="screen__foot">
        <Btn block onClick={onNext}>
          {last ? 'Ver placar' : 'Próximo jogador'}
        </Btn>
      </div>
    </section>
  )
}
