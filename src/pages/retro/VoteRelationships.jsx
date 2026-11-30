import { useMemo } from 'react'
import { buildVoteRelationships } from '../../lib/retro.js'

const perRound = rate => rate.toFixed(1)
const rounds = count => `${count} ${count === 1 ? 'round' : 'rounds'}`

// One direction of a pair: a caption naming the direction, then a bar with its value
// attached to the end of the fill so it can only belong to that bar.
function Direction({ label, value, max, tone, slot }) {
  const pct = max ? (value / max) * 100 : 0
  const inside = pct > 78
  return (
    <span className={`love-dir is-${slot}`}>
      <span className="love-dir-label">{label}</span>
      <span className="love-bar">
        <span className={`love-bar-fill is-${tone}`} style={{ width: `${pct}%` }} />
        <span
          className={`love-num ${inside ? 'is-inside' : ''}`}
          style={inside ? { right: `calc(${100 - pct}% + 0.35rem)` } : { left: `calc(${pct}% + 0.35rem)` }}
        >
          {perRound(value)}
        </span>
      </span>
    </span>
  )
}

export function UnrequitedLove({ data, settings }) {
  const { unrequited, leagueRate } = useMemo(() => buildVoteRelationships(data, settings), [data, settings])
  if (unrequited.length === 0) return <p className="muted">Not enough shared rounds yet.</p>
  const max = Math.max(...unrequited.map(row => row.given.rate))

  return (
    <div className="love">
      <p className="muted love-note">
        Points per round in the same pool. The average player gives another {perRound(leagueRate)} a round.
      </p>
      <ol className="love-list">
        {unrequited.map(row => (
          <li key={`${row.from.id}:${row.to.id}`} className="love-row">
            <span className="love-names">
              <strong>{row.from.name}</strong> <span className="muted">→</span> <strong>{row.to.name}</strong>
            </span>
            <Direction slot="first" label="Given" value={row.given.rate} max={max} tone="give" />
            <Direction slot="second" label="Returned" value={row.returned.rate} max={max} tone="back" />
            <span className="love-detail muted">
              {row.given.points} pts given, {row.returned.points} back, over {rounds(Math.min(row.given.sharedRounds, row.returned.sharedRounds))}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function WinTrading({ data, settings }) {
  const { trading, leagueRate } = useMemo(() => buildVoteRelationships(data, settings), [data, settings])
  if (trading.length === 0) return <p className="muted">Not enough shared rounds yet.</p>
  const max = Math.max(...trading.flatMap(pair => [pair.ab.rate, pair.ba.rate]))

  return (
    <div className="love">
      <p className="muted love-note">
        Pairs who kept voting for each other, ranked by the weaker direction. Points per round in the same pool; the
        average is {perRound(leagueRate)}.
      </p>
      <ol className="love-list">
        {trading.map(pair => (
          <li key={`${pair.a.id}:${pair.b.id}`} className="love-row">
            <span className="love-names">
              <strong>{pair.a.name}</strong> <span className="muted">⇄</span> <strong>{pair.b.name}</strong>
            </span>
            <Direction slot="first" label={`${pair.a.name} → ${pair.b.name}`} value={pair.ab.rate} max={max} tone="give" />
            <Direction slot="second" label={`${pair.b.name} → ${pair.a.name}`} value={pair.ba.rate} max={max} tone="give" />
            <span className="love-detail muted">
              {pair.ab.points} and {pair.ba.points} pts over {rounds(Math.min(pair.ab.sharedRounds, pair.ba.sharedRounds))}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
