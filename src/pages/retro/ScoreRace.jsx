import { useEffect, useMemo, useRef, useState } from 'react'
import { buildScoreRace } from '../../lib/retro.js'

// Eight validated hues, then a deeper step of each for players nine to sixteen.
// Sixteen colors can't all be told apart by color alone, so end labels and the
// chip hover preview carry identity too.
const HUES = [
  '#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647',
  '#0d4f9e', '#a8431a', '#00735c', '#9a6a00', '#b8326e', '#7cbf2a', '#3b2a99', '#9c1f20',
]
const slotColor = slot => HUES[slot % HUES.length]

const HEIGHT = 360
const MARGIN = { top: 16, right: 116, bottom: 34, left: 40 }
const LABEL_GAP = 14

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(720)
  useEffect(() => {
    if (!ref.current) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(320, entry.contentRect.width)))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

function niceMax(value) {
  if (value <= 10) return 10
  const step = value <= 50 ? 10 : value <= 100 ? 20 : 25
  return Math.ceil(value / step) * step
}

// Push end labels apart so they never overlap, keeping them as close to their line as possible.
function spreadLabels(labels, min, max) {
  const sorted = [...labels].sort((a, b) => a.y - b.y)
  for (let i = 1; i < sorted.length; i += 1) {
    sorted[i].y = Math.max(sorted[i].y, sorted[i - 1].y + LABEL_GAP)
  }
  const overflow = sorted.length ? sorted[sorted.length - 1].y - max : 0
  if (overflow > 0) {
    sorted[sorted.length - 1].y -= overflow
    for (let i = sorted.length - 2; i >= 0; i -= 1) {
      sorted[i].y = Math.min(sorted[i].y, sorted[i + 1].y - LABEL_GAP)
    }
  }
  sorted.forEach(label => { label.y = Math.max(min, label.y) })
  return sorted
}

export default function ScoreRace({ data, settings }) {
  const race = useMemo(() => buildScoreRace(data, settings), [data, settings])
  const [mode, setMode] = useState('rank')
  const [hoverIndex, setHoverIndex] = useState(null)
  // A chip being hovered or focused previews that player's line without changing the selection.
  const [previewId, setPreviewId] = useState(null)
  const [containerRef, width] = useWidth()
  const { rounds, series } = race

  // Highlights keep their color slot until removed, so a color always means the same player.
  const [highlights, setHighlights] = useState(null)
  const defaultHighlights = useMemo(
    () => series.map((row, slot) => ({ id: row.player.id, slot })),
    [series],
  )
  const active = highlights ?? defaultHighlights
  const slotOf = new Map(active.map(item => [item.id, item.slot]))

  const toggle = id => {
    const current = highlights ?? defaultHighlights
    if (current.some(item => item.id === id)) {
      setHighlights(current.filter(item => item.id !== id))
      return
    }
    const used = new Set(current.map(item => item.slot))
    let slot = 0
    while (used.has(slot)) slot += 1
    setHighlights([...current, { id, slot }])
  }

  if (rounds.length === 0 || series.length === 0) return <p className="muted">No scored rounds yet.</p>

  const plotW = width - MARGIN.left - MARGIN.right
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom
  const x = index => MARGIN.left + (rounds.length === 1 ? plotW / 2 : (index / (rounds.length - 1)) * plotW)
  const maxPoints = niceMax(Math.max(...series.map(row => row.cumulative[row.cumulative.length - 1])))
  const y = value => (mode === 'points'
    ? MARGIN.top + plotH - (value / maxPoints) * plotH
    : MARGIN.top + ((value - 1) / Math.max(1, series.length - 1)) * plotH)
  const valuesOf = row => (mode === 'points' ? row.cumulative : row.rank)
  const pathOf = row => valuesOf(row).map((value, index) => `${index ? 'L' : 'M'}${x(index)},${y(value)}`).join('')

  const ticks = mode === 'points'
    ? Array.from({ length: 6 }, (_, index) => Math.round((maxPoints / 5) * index))
    : [1, 4, 8, 12, 16].filter(rank => rank <= series.length)
  const labelEvery = Math.ceil(rounds.length / Math.max(1, Math.floor(plotW / 34)))
  const lastIndex = rounds.length - 1
  const inProgressFrom = rounds.findIndex(round => round.inProgress)

  const highlighted = series.filter(row => slotOf.has(row.player.id))
  const previewRow = previewId ? series.find(row => row.player.id === previewId) : null
  const drawn = previewRow && !slotOf.has(previewId) ? [...highlighted, previewRow] : highlighted
  const colorOf = row => (slotOf.has(row.player.id) ? slotColor(slotOf.get(row.player.id)) : 'var(--ink)')
  const dimmed = row => previewId && row.player.id !== previewId
  const labels = spreadLabels(
    drawn.map(row => ({ row, y: y(valuesOf(row)[lastIndex]) })),
    MARGIN.top,
    MARGIN.top + plotH,
  )

  const onMove = event => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = event.clientX - rect.left
    const index = Math.round(((px - MARGIN.left) / plotW) * (rounds.length - 1))
    setHoverIndex(Math.max(0, Math.min(lastIndex, index)))
  }

  const hoverRows = hoverIndex == null ? [] : [...drawn]
    .sort((a, b) => a.rank[hoverIndex] - b.rank[hoverIndex])

  return (
    <div className="score-race">
      <div className="vote-matrix-toolbar">
        <div className="vote-matrix-toggle" role="group" aria-label="Chart values">
          {[['rank', 'Rank'], ['points', 'Total points']].map(([key, label]) => (
            <button key={key} type="button" className={mode === key ? 'active' : ''} aria-pressed={mode === key} onClick={() => setMode(key)}>
              {label}
            </button>
          ))}
        </div>
        <div className="score-race-bulk">
          <button type="button" onClick={() => setHighlights(null)} disabled={highlights === null}>Select all</button>
          <button type="button" onClick={() => setHighlights([])} disabled={active.length === 0}>Clear</button>
        </div>
      </div>

      <div className="score-race-chips">
        {series.map(row => {
          const slot = slotOf.get(row.player.id)
          const on = slot !== undefined
          return (
            <button
              key={row.player.id}
              type="button"
              className={`score-race-chip ${on ? 'is-on' : ''}`}
              style={on ? { '--chip': slotColor(slot) } : undefined}
              aria-pressed={on}
              onClick={() => toggle(row.player.id)}
              onMouseEnter={() => setPreviewId(row.player.id)}
              onMouseLeave={() => setPreviewId(null)}
              onFocus={() => setPreviewId(row.player.id)}
              onBlur={() => setPreviewId(null)}
            >
              <i aria-hidden="true" />
              {row.player.name}
            </button>
          )
        })}
      </div>

      <div className="score-race-plot" ref={containerRef}>
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`${mode === 'points' ? 'Cumulative points' : 'Rank'} for each player across ${rounds.length} rounds`}
          onMouseMove={onMove}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {ticks.map(tick => (
            <g key={tick}>
              <line className="score-race-grid" x1={MARGIN.left} x2={MARGIN.left + plotW} y1={y(tick)} y2={y(tick)} />
              <text className="score-race-axis" x={MARGIN.left - 8} y={y(tick)} textAnchor="end" dominantBaseline="central">
                {mode === 'rank' ? `#${tick}` : tick}
              </text>
            </g>
          ))}
          {rounds.map((round, index) => (index % labelEvery === 0 || index === lastIndex) && (
            <text key={round.id} className="score-race-axis" x={x(index)} y={HEIGHT - MARGIN.bottom + 18} textAnchor="middle">
              R{round.number}
            </text>
          ))}

          {inProgressFrom >= 0 && (
            <g>
              <rect
                className="score-race-pending"
                x={x(Math.max(0, inProgressFrom - 0.5))}
                y={MARGIN.top}
                width={x(lastIndex) - x(Math.max(0, inProgressFrom - 0.5)) + 6}
                height={plotH}
              />
              <text className="score-race-axis" x={x(lastIndex)} y={MARGIN.top - 4} textAnchor="end">voting open</text>
            </g>
          )}

          {series.filter(row => !drawn.includes(row)).map(row => (
            <path key={row.player.id} className="score-race-line is-muted" d={pathOf(row)} />
          ))}
          {[...drawn].sort((a, b) => (a.player.id === previewId) - (b.player.id === previewId)).map(row => (
            <g key={row.player.id} className={dimmed(row) ? 'score-race-dimmed' : ''}>
              <path
                className={`score-race-line ${row.player.id === previewId ? 'is-focus' : ''}`}
                d={pathOf(row)}
                stroke={colorOf(row)}
              />
              <circle
                cx={x(lastIndex)}
                cy={y(valuesOf(row)[lastIndex])}
                r="4"
                fill={colorOf(row)}
                stroke="var(--surface)"
                strokeWidth="2"
              />
            </g>
          ))}
          {labels.map(({ row, y: labelY }) => Math.abs(labelY - y(valuesOf(row)[lastIndex])) > 3 && (
            <line
              key={`leader-${row.player.id}`}
              className={`score-race-leader ${dimmed(row) ? 'score-race-dimmed' : ''}`}
              x1={x(lastIndex) + 4}
              y1={y(valuesOf(row)[lastIndex])}
              x2={x(lastIndex) + 9}
              y2={labelY}
            />
          ))}
          {labels.map(({ row, y: labelY }) => (
            <text key={row.player.id} className={`score-race-label ${dimmed(row) ? 'score-race-dimmed' : ''}`} x={x(lastIndex) + 12} y={labelY} dominantBaseline="central">
              {row.player.name.length > 13 ? `${row.player.name.slice(0, 12)}…` : row.player.name}
              <tspan className="score-race-label-value"> {mode === 'points' ? valuesOf(row)[lastIndex] : `#${valuesOf(row)[lastIndex]}`}</tspan>
            </text>
          ))}

          {hoverIndex != null && (
            <g pointerEvents="none">
              <line className="score-race-crosshair" x1={x(hoverIndex)} x2={x(hoverIndex)} y1={MARGIN.top} y2={MARGIN.top + plotH} />
              {hoverRows.map(row => (
                <circle
                  key={row.player.id}
                  cx={x(hoverIndex)}
                  cy={y(valuesOf(row)[hoverIndex])}
                  r="4.5"
                  fill={colorOf(row)}
                  stroke="var(--surface)"
                  strokeWidth="2"
                />
              ))}
            </g>
          )}
        </svg>

        {hoverIndex != null && (
          <div
            className="score-race-tooltip"
            style={{
              left: Math.min(x(hoverIndex) + 12, width - 230),
              top: MARGIN.top,
            }}
          >
            <strong>R{rounds[hoverIndex].number} · {rounds[hoverIndex].theme_name}</strong>
            {rounds[hoverIndex].inProgress && <span className="muted">Voting still open</span>}
            {hoverRows.map(row => (
              <span key={row.player.id} className="score-race-tooltip-row">
                <i style={{ background: colorOf(row) }} />
                <span>{row.player.name}</span>
                <span>#{row.rank[hoverIndex]}</span>
                <span>{row.cumulative[hoverIndex]} pts</span>
                <span className="muted">+{row.perRound[hoverIndex]}</span>
              </span>
            ))}
            {hoverRows.length === 0 && <span className="muted">Highlight players to compare them here.</span>}
          </div>
        )}
      </div>

      <p className="vote-matrix-note muted">
        Running totals use the same scoring as the Players standings, duplicates and courtesy points included.
        Rank breaks ties on points with running fair score, same as the final standings, so no two players share a place.
        Grey lines are everyone else.
        {inProgressFrom >= 0 && ' The shaded final stretch is still open for votes, so it can still move.'}
      </p>
    </div>
  )
}
