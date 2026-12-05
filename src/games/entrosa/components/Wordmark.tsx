export default function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark${className ? ` ${className}` : ''}`} role="img" aria-label="Entrosa">
      ENTR
      <span className="wordmark__knot" aria-hidden="true" />
      SA
    </span>
  )
}
