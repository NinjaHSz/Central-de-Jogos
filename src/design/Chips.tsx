import type { ReactNode } from 'react'

type Option<T extends string | number> = { value: T; label: string }

type Props<T extends string | number> = {
  label: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  /** Botão de ação ao lado do rótulo (ex.: criar pacote com IA). */
  action?: ReactNode
  /** Recado abaixo dos chips (aviso, confirmação). */
  note?: ReactNode
}

export default function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
  action,
  note,
}: Props<T>) {
  return (
    <div className="field">
      <div className="field__head">
        <span className="field__label">{label}</span>
        {action}
      </div>
      <div className="chips" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={value === option.value}
            className={`chip${value === option.value ? ' is-active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {note ? (
        <p className="preset__note" aria-live="polite">
          {note}
        </p>
      ) : null}
    </div>
  )
}
