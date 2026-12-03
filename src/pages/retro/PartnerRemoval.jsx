import { useMemo } from 'react'
import { buildVoterRemoval } from '../../lib/retro.js'

const ordinal = rank => {
  const mod100 = rank % 100
  if (mod100 >= 11 && mod100 <= 13) return `${rank}th`
  return `${rank}${{ 1: 'st', 2: 'nd', 3: 'rd' }[rank % 10] || 'th'}`
}

function changeLabel(row) {
  const places = row.rankWithout - row.rank
  if (places === 0) return 'No change'
  const word = Math.abs(places) === 1 ? 'place' : 'places'
  // Read as the card's question: where they'd land if their partner sat out.
  return places > 0 ? `Drops ${places} ${word}` : `Rises ${-places} ${word}`
}

function Dumbbell({ row, fieldSize }) {
  // 1st place sits on the far right, last place on the far left, so climbing moves right.
  const position = rank => ((fieldSize - rank) / Math.max(1, fieldSize - 1)) * 100
  const x = rank => `${position(rank)}%`
  const places = row.rankWithout - row.rank
  const tone = places > 0 ? 'is-down' : places < 0 ? 'is-up' : 'is-same'
  const left = Math.min(position(row.rank), position(row.rankWithout))
  const right = Math.max(position(row.rank), position(row.rankWithout))
  return (
    <li className={`partner-row ${tone}`}>
      <div className="partner-row-label">
        <span className="partner-row-name">
          <strong>{row.player.name}</strong>
        </span>
        <span className="muted">without {row.removed.name}</span>
      </div>
      <div
        className="partner-track"
        role="img"
        aria-label={`${row.player.name} finished ${ordinal(row.rank)}; without ${row.removed.name}'s votes, ${ordinal(row.rankWithout)}`}
      >
        <span className="partner-axis" />
        {places !== 0 && (
          // The arrow runs from the actual finish to the finish without the partner, the same
          // order as the "1st → 2nd" text. Its head is centred on the new finish, where a dot would sit.
          <span
            className={`partner-arrow ${places > 0 ? 'points-left' : 'points-right'}`}
            style={{ left: `${left}%`, width: `${right - left}%` }}
            title={`Without: ${ordinal(row.rankWithout)}`}
          />
        )}
        <span className="partner-dot is-actual" style={{ left: x(row.rank) }} title={`Actual: ${ordinal(row.rank)}`} />
        {places === 0 && (
          <span className="partner-dot is-without" style={{ left: x(row.rankWithout) }} title={`Without: ${ordinal(row.rankWithout)}`} />
        )}
      </div>
      <div className="partner-row-value">
        <strong>{ordinal(row.rank)} → {ordinal(row.rankWithout)}</strong>
        <span className="muted">
          {changeLabel(row)} · {row.pointsFromRemoved} pts from {row.removed.name}
        </span>
      </div>
    </li>
  )
}

export default function PartnerRemoval({ data, settings }) {
  const result = useMemo(() => buildVoterRemoval(data, settings), [data, settings])
  const { couples, honorary } = result
  const groups = [
    ...couples.map(rows => ({ key: rows.map(row => row.player.id).join(':'), rows, honorary: false })),
    ...(honorary ? [{ key: 'honorary', rows: honorary, honorary: true }] : []),
  ]
  if (groups.length === 0) return <p className="muted">Not enough ballots yet.</p>

  const fieldSize = groups[0].rows[0].fieldSize

  return (
    <div className="partner-removal">
      <div className="partner-groups">
        {groups.map(group => [
          group.honorary && <span key="honorary-tag" className="partner-honorary-tag">Honorary couple</span>,
          <section
            key={group.key}
            className={`partner-group ${group.honorary ? 'is-honorary' : ''}`}
            aria-label={`${group.honorary ? 'Honorary couple' : 'Couple'}: ${group.rows[0].player.name} & ${group.rows[1].player.name}`}
          >
            <ul>
              {group.rows.map(row => <Dumbbell key={row.player.id} row={row} fieldSize={fieldSize} />)}
            </ul>
          </section>,
        ])}
      </div>
    </div>
  )
}
