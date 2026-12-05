type Props = {
  label: string
  options: readonly { value: number; label: string }[]
  value: number
  onChange: (value: number) => void
}

export default function Segmented({ label, options, value, onChange }: Props) {
  return (
    <div className="field">
      <span className="field__label">{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            className={`segmented__item${value === option.value ? ' is-active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
