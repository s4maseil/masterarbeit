// Leichte, dependency-freie SVG-Charts (mobile-tauglich, theme-fähig über CSS-Variablen).

interface LinePoint {
  label: string
  value: number
}

interface LineChartProps {
  data: LinePoint[]
  title: string
  unit?: string
  formatValue?: (v: number) => string
}

export function LineChart({ data, title, unit = '', formatValue }: LineChartProps) {
  const width = 320
  const height = 140
  const padding = { top: 14, right: 12, bottom: 24, left: 34 }

  if (data.length === 0) {
    return <p className="chart-empty">Noch keine Daten vorhanden.</p>
  }

  const max = Math.max(...data.map((d) => d.value), 1)
  const innerW = width - padding.left - padding.right
  const innerH = height - padding.top - padding.bottom
  const x = (i: number) =>
    padding.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const y = (v: number) => padding.top + innerH - (v / max) * innerH

  const path = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ')
  const fmt = formatValue ?? ((v: number) => `${Math.round(v)}${unit}`)

  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${title}: ${data.map((d) => `${d.label} ${fmt(d.value)}`).join(', ')}`}
      >
        <line className="chart-axis" x1={padding.left} y1={y(0)} x2={width - padding.right} y2={y(0)} />
        <text className="chart-tick" x={padding.left - 6} y={y(max) + 4} textAnchor="end">
          {fmt(max)}
        </text>
        <text className="chart-tick" x={padding.left - 6} y={y(0) + 4} textAnchor="end">
          0
        </text>
        <path className="chart-line" d={path} fill="none" />
        {data.map((d, i) => (
          <circle key={i} className="chart-dot" cx={x(i)} cy={y(d.value)} r={3} />
        ))}
        {data.map((d, i) =>
          data.length <= 8 || i % Math.ceil(data.length / 6) === 0 ? (
            <text key={`l${i}`} className="chart-tick" x={x(i)} y={height - 6} textAnchor="middle">
              {d.label}
            </text>
          ) : null,
        )}
      </svg>
    </figure>
  )
}

interface BarChartProps {
  data: LinePoint[]
  title: string
}

export function BarChart({ data, title }: BarChartProps) {
  const width = 320
  const height = 140
  const padding = { top: 14, right: 8, bottom: 24, left: 26 }

  if (data.length === 0) {
    return <p className="chart-empty">Noch keine Daten vorhanden.</p>
  }

  const max = Math.max(...data.map((d) => d.value), 1)
  const innerW = width - padding.left - padding.right
  const innerH = height - padding.top - padding.bottom
  const band = innerW / data.length
  const barW = Math.min(28, band * 0.6)

  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${title}: ${data.map((d) => `${d.label}: ${d.value}`).join(', ')}`}
      >
        <line
          className="chart-axis"
          x1={padding.left}
          y1={padding.top + innerH}
          x2={width - padding.right}
          y2={padding.top + innerH}
        />
        <text className="chart-tick" x={padding.left - 6} y={padding.top + 4} textAnchor="end">
          {max}
        </text>
        {data.map((d, i) => {
          const h = (d.value / max) * innerH
          const cx = padding.left + band * i + band / 2
          return (
            <g key={i}>
              <rect
                className="chart-bar"
                x={cx - barW / 2}
                y={padding.top + innerH - h}
                width={barW}
                height={Math.max(h, d.value > 0 ? 2 : 0)}
                rx={3}
              />
              <text className="chart-tick" x={cx} y={height - 6} textAnchor="middle">
                {d.label}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
