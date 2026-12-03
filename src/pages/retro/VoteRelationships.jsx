import { useMemo } from 'react'
import { buildVoteRelationships } from '../../lib/retro.js'

const pts = count => `${count} ${count === 1 ? 'pt' : 'pts'}`
const rounds = count => `${count} ${count === 1 ? 'round' : 'rounds'}`

// Each pair is a block of two lines, one per direction, and each line reads as a sentence:
// giver → receiver, a bar, and the points. Names sit in aligned columns so the arrows line up.
function PairBlock({ lines, max, title }) {
  return (
    <li className="pair-block" title={title}>
      {lines.map(line => (
        <div key={line.from.id} className={`pair-line is-${line.tone}`}>
          <span className="pair-from">{line.from.name}</span>
          <span className="pair-arrow" aria-hidden="true">→</span>
          <span className="pair-to">{line.to.name}</span>
          <span className="pair-track">
            <i className="pair-bar" style={{ width: `${(line.points / max) * 100}%` }} />
          </span>
          <span className="pair-points">{pts(line.points)}</span>
        </div>
      ))}
    </li>
  )
}

export function WinTrading({ data, settings }) {
  const { trading, maxPoints } = useMemo(() => buildVoteRelationships(data, settings), [data, settings])
  if (trading.length === 0) return <p className="muted">Not enough shared rounds yet.</p>

  return (
    <div className="mirror">
      <ol className="pair-list">
        {trading.map(pair => (
          <PairBlock
            key={`${pair.a.id}:${pair.b.id}`}
            max={maxPoints}
            title={`${rounds(Math.min(pair.ab.sharedRounds, pair.ba.sharedRounds))} on the same side`}
            lines={[
              { from: pair.a, to: pair.b, points: pair.ab.points, tone: 'give' },
              { from: pair.b, to: pair.a, points: pair.ba.points, tone: 'give' },
            ]}
          />
        ))}
      </ol>
    </div>
  )
}

export function UnrequitedLove({ data, settings }) {
  const { unrequited, maxPoints } = useMemo(() => buildVoteRelationships(data, settings), [data, settings])
  if (unrequited.length === 0) return <p className="muted">Not enough shared rounds yet.</p>

  return (
    <div className="mirror">
      <ol className="pair-list">
        {unrequited.map(row => (
          <PairBlock
            key={`${row.from.id}:${row.to.id}`}
            max={maxPoints}
            title={`${rounds(Math.min(row.given.sharedRounds, row.returned.sharedRounds))} on the same side`}
            lines={[
              { from: row.from, to: row.to, points: row.given.points, tone: 'give' },
              { from: row.to, to: row.from, points: row.returned.points, tone: 'back' },
            ]}
          />
        ))}
      </ol>
    </div>
  )
}
