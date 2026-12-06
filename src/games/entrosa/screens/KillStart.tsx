import Btn from '../../../design/Btn'

type Props = {
  seconds: number
  mode: 'assassino' | 'dupla'
  round: number
  onStart: () => void
}

function clock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds))
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

export default function KillStart({ seconds, mode, round, onStart }: Props) {
  return (
    <section className="screen screen--kill">
      <header className="screen__head">
        <span className="eyebrow">Tempo de Kill</span>
        <h1 className="title">{round > 1 ? `Rodada ${round}` : 'Todo mundo viu a carta?'}</h1>
        <p className="muted">
          {round > 1
            ? 'Os papéis continuam os mesmos. O cronômetro reinicia.'
            : mode === 'dupla'
              ? 'O Entrosa e a Resenha estão no meio. Ninguém pode entregar o papel.'
              : 'O Entrosa está no meio. Ninguém pode entregar o papel.'}
        </p>
      </header>

      <div className="kill__clock" role="timer" aria-label={`Tempo de Kill: ${clock(seconds)}`}>
        <span>{clock(seconds)}</span>
        <p className="muted">O cronômetro só começa quando vocês apertarem.</p>
      </div>

      <div className="screen__foot">
        <Btn block onClick={onStart}>
          Começar o cronômetro
        </Btn>
      </div>
    </section>
  )
}
