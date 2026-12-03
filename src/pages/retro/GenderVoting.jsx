import { useMemo } from 'react'
import { buildGenderVoting } from '../../lib/retro.js'

const pct = value => `${Math.round(value * 100)}%`

function leanLabel(lean) {
  const size = Math.abs(Math.round(lean * 100))
  if (size === 0) return 'As expected'
  return `${size}% more to ${lean > 0 ? 'girls' : 'boys'} than expected`
}

// One diverging row: the centre line is what this voter (or group) would have given
// girls' songs if gender didn't matter, so the stem is how far they strayed from it.
function LeanRow({ name, gender, row, position, isGroup = false }) {
  const zero = position(0)
  const end = position(row.lean)
  const expected = 1 - row.expectedBoysShare
  const rounded = Math.round(row.lean * 100)
  const direction = rounded > 0 ? 'right' : rounded < 0 ? 'left' : null
  return (
    <li className={`gender-lean-row ${isGroup ? 'is-group' : ''}`}>
      <span className="gender-lean-name">
        <i className={`gender-swatch is-${gender}`} aria-hidden="true" />
        {name}
      </span>
      <span
        className="gender-lean-plot"
        role="img"
        aria-label={`${name}: ${pct(1 - row.boysShare)} of points to girls’ songs, ${pct(expected)} expected if gender didn’t matter.`}
      >
        <span className="gender-lean-zero" />
        {/* The stem ends at the arrowhead's centre, well inside it, so it never pokes past the tip. */}
        {direction && (
          <span className={`gender-lean-stem is-${gender}`} style={{ left: `${Math.min(zero, end)}%`, width: `${Math.abs(end - zero)}%` }} />
        )}
        {/* An arrowhead shows which way they leaned; anyone who rounds to "As expected" keeps a dot. */}
        <span
          className={`gender-lean-dot is-${gender} ${direction ? `is-arrow-${direction}` : ''}`}
          style={{ left: `${end}%` }}
        />
      </span>
      <span className="gender-lean-value">
        <strong>{leanLabel(row.lean)}</strong>
        <span className="muted">
          {pct(1 - row.boysShare)} to girls, {pct(expected)} expected
        </span>
      </span>
    </li>
  )
}

function LeanAxis() {
  return (
    <div className="gender-lean-axis" aria-hidden="true">
      <span />
      <div className="gender-lean-axis-labels">
        <span>← More to boys</span>
        <span className="gender-lean-axis-mid">As expected</span>
        <span>More to girls →</span>
      </div>
      <span />
    </div>
  )
}

export default function GenderVoting({ data, settings }) {
  const result = useMemo(() => buildGenderVoting(data, settings), [data, settings])
  const { groups, players, counts } = result

  if (players.length === 0) return <p className="muted">No votes yet.</p>

  // Group rows carry a lean too, so they share the players' scale and read side by side.
  const groupRows = ['boys', 'girls'].map(gender => {
    const group = groups[gender]
    return { gender, row: { ...group, lean: group.expectedBoysShare - group.boysShare } }
  })
  const leans = [...players, ...groupRows.map(({ row }) => row)].map(row => Math.abs(row.lean))
  const extent = Math.max(0.1, Math.ceil(Math.max(...leans) * 20) / 20)
  const position = value => 50 + (value / extent) * 50

  return (
    <div className="gender-voting">

      <div className="gender-lean">
        <LeanAxis />
        <ol className="gender-lean-list">
          {groupRows.map(({ gender, row }) => (
            <LeanRow
              key={gender}
              name={`All ${gender} (${counts[gender]})`}
              gender={gender}
              row={row}
              position={position}
              isGroup
            />
          ))}
        </ol>
      </div>

      <div className="gender-lean is-players">
        <div className="gender-lean-heading">
          <h3>Each player</h3>
        </div>
        <LeanAxis />
        <ol className="gender-lean-list">
          {players.map(row => (
            <LeanRow key={row.player.id} name={row.player.name} gender={row.gender} row={row} position={position} />
          ))}
        </ol>
      </div>
    </div>
  )
}
