/* Label that rolls on hover: each letter drops down out of its line
   while its copy falls in from above, one letter after another, so the
   word ripples over like a split-flap. Put `roll-host` on the hoverable
   parent. Screen readers get the plain label. */
export default function RollText({ children, className = '' }) {
  const text = String(children)
  return (
    <span className={`roll ${className}`} aria-label={text}>
      {text.split('').map((c, i) => (
        <span key={i} aria-hidden="true" style={{ '--i': i }}>
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </span>
  )
}
