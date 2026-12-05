type Props = {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export default function Switch({ label, hint, checked, onChange }: Props) {
  return (
    <label className="switch">
      <span className="switch__text">
        <span className="switch__label">{label}</span>
        {hint ? <span className="switch__hint">{hint}</span> : null}
      </span>
      <input
        className="sr-only"
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switch__track" aria-hidden="true">
        <span className="switch__thumb" />
      </span>
    </label>
  )
}
