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
  return places > 0 ? `Down ${places} ${word}` : `Up ${-places} ${word}`
}

function Dumbbell({ row, fieldSize }) {
  const x = rank => `${((rank - 1) / Math.max(1, fieldSize - 1)) * 100}%`
  const places = row.rankWithout - row.rank
  const tone = places > 0 ? 'is-down' : places < 0 ? 'is-up' : 'is-same'
  const left = Math.min(row.rank, row.rankWithout)
  const right = Math.max(row.rank, row.rankWithout)
  return (
    <li className={`partner-row ${tone}`}>
      <div className="partner-row-label">
        <strong>{row.player.name}</strong>
        <span className="muted">without {row.removed.name}</span>
      </div>
      <div
        className="partner-track"
        role="img"
        aria-label={`${row.player.name} finished ${ordinal(row.rank)}; without ${row.removed.name}'s votes, ${ordinal(row.rankWithout)}`}
      >
        <span className="partner-axis" />
        {places !== 0 && (
          // The arrow runs from the actual finish to the finish without the partner,
          // stopping short of the dot so the arrowhead stays visible.
          <span
            className={`partner-arrow ${places > 0 ? 'points-right' : 'points-left'}`}
            style={{
              left: `calc(${x(left)} + ${places > 0 ? '0.45rem' : '1.1rem'})`,
              width: `calc(${x(right)} - ${x(left)} - 1.55rem)`,
            }}
          />
        )}
        <span className="partner-dot is-actual" style={{ left: x(row.rank) }} title={`Actual: ${ordinal(row.rank)}`} />
        <span className="partner-dot is-without" style={{ left: x(row.rankWithout) }} title={`Without: ${ordinal(row.rankWithout)}`} />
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
  const allRows = groups.flatMap(group => group.rows)
  const lostTitle = allRows.find(row => row.rank === 1 && row.rankWithout > 1)
  const biggest = couples.flat().reduce((best, row) => (
    !best || row.rankWithout - row.rank > best.rankWithout - best.rank ? row : best
  ), null)

  return (
    <div className="partner-removal">
      <div className="gender-legend" aria-hidden="true">
        <span><i className="partner-legend-dot is-actual" />Actual finish</span>
        <span><i className="partner-legend-dot is-without" />Without that voter</span>
        <span className="partner-legend-axis">#1 on the left, #{fieldSize} on the right</span>
      </div>

      <ul className="gender-takeaways">
        {lostTitle && (
          <li>
            Without {lostTitle.removed.name}’s votes, <strong>{lostTitle.player.name}</strong> would have finished{' '}
            {ordinal(lostTitle.rankWithout)}, not 1st.
          </li>
        )}
        {biggest && biggest !== lostTitle && biggest.rankWithout > biggest.rank && (
          <li>
            Most partner-powered: <strong>{biggest.player.name}</strong>, {ordinal(biggest.rank)} →{' '}
            {ordinal(biggest.rankWithout)} without {biggest.removed.name}.
          </li>
        )}
        {honorary && (
          <li>
            Honorary couple <strong>{honorary[0].player.name} & {honorary[1].player.name}</strong> prop each other up:{' '}
            {honorary[0].player.name} goes {ordinal(honorary[0].rank)} → {ordinal(honorary[0].rankWithout)} without{' '}
            {honorary[1].player.name}, and {honorary[1].player.name} goes {ordinal(honorary[1].rank)} →{' '}
            {ordinal(honorary[1].rankWithout)} without {honorary[0].player.name}.
          </li>
        )}
      </ul>

      <div className="partner-groups">
        {groups.map(group => (
          <section key={group.key} className={`partner-group ${group.honorary ? 'is-honorary' : ''}`}>
            <h3>
              {group.honorary && <span className="partner-honorary-tag">Honorary couple</span>}
              {group.rows[0].player.name} & {group.rows[1].player.name}
            </h3>
            <ul>
              {group.rows.map(row => <Dumbbell key={row.player.id} row={row} fieldSize={fieldSize} />)}
            </ul>
          </section>
        ))}
      </div>

      <p className="vote-matrix-note muted">
        Each row removes every vote the partner cast all season, rescored with the standings rules. Both finishes
        are ranked without the partner, so a move comes only from their votes, not from them leaving the table.
        Their songs stay in, because there’s no way to know where those points would have gone instead.
        The honorary couple is two players outside the real couples whose votes held each other up the most.
      </p>
    </div>
  )
}
