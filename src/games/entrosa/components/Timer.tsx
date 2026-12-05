import { useEffect, useRef, useState } from 'react'

type Props = {
  endsAt: number
  totalMs: number
  onTimeUp: () => void
}

export default function Timer({ endsAt, totalMs, onTimeUp }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const fired = useRef(false)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])

  const remaining = Math.max(0, endsAt - now)
  const urgent = remaining > 0 && remaining <= 10_000

  useEffect(() => {
    if (remaining === 0 && !fired.current) {
      fired.current = true
      onTimeUp()
    }
  }, [remaining, onTimeUp])

  const totalSeconds = Math.ceil(remaining / 1000)
  const clock = `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`
  const progress = totalMs > 0 ? Math.min(100, Math.max(0, (remaining / totalMs) * 100)) : 0

  return (
    <div className={`timer${urgent ? ' is-urgent' : ''}`}>
      <div className="timer__clock" role="timer" aria-live="off">
        {clock}
      </div>
      <div className="timer__track" aria-hidden="true">
        <div className="timer__bar" style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}
