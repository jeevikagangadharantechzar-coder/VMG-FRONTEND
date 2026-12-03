export function MetricCard({ label, value, detail }) {
  return (
    <article className="metric-card">
      <p className="muted">{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  )
}
