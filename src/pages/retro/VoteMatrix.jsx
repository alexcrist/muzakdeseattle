import { useMemo, useState } from 'react'
import { buildVoteMatrix } from '../../lib/retro.js'

const MODES = [
  { key: 'total', label: 'Total points', short: 'pts' },
  { key: 'rate', label: 'Per round together', short: 'pts / round' },
]

function formatValue(value, mode) {
  if (!value) return ''
  return mode === 'rate' ? value.toFixed(1) : String(value)
}

function cellValue(cell, mode) {
  if (mode === 'rate') return cell.sharedRounds ? cell.points / cell.sharedRounds : 0
  return cell.points
}

export default function VoteMatrix({ data, settings }) {
  const [mode, setMode] = useState('total')
  const [hover, setHover] = useState(null)
  const matrix = useMemo(() => buildVoteMatrix(data, settings), [data, settings])
  const { players } = matrix

  const max = useMemo(() => {
    let highest = 0
    for (const voter of players) {
      for (const recipient of players) {
        if (voter.id !== recipient.id) highest = Math.max(highest, cellValue(matrix.cell(voter.id, recipient.id), mode))
      }
    }
    return highest
  }, [matrix, players, mode])

  const topPair = useMemo(() => {
    let best = null
    for (const voter of players) {
      for (const recipient of players) {
        if (voter.id === recipient.id) continue
        const cell = matrix.cell(voter.id, recipient.id)
        if (!best || cell.points > best.cell.points) best = { voter, recipient, cell }
      }
    }
    return best
  }, [matrix, players])

  if (players.length === 0) {
    return <p className="muted">No votes yet.</p>
  }

  const hoverCell = hover ? matrix.cell(hover.voter.id, hover.recipient.id) : null
  const shortLabel = MODES.find(option => option.key === mode).short

  return (
    <div className="vote-matrix">
      <div className="vote-matrix-toolbar">
        <div className="vote-matrix-toggle" role="group" aria-label="Matrix values">
          {MODES.map(option => (
            <button
              type="button"
              key={option.key}
              className={mode === option.key ? 'active' : ''}
              aria-pressed={mode === option.key}
              onClick={() => setMode(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="vote-matrix-legend" aria-hidden="true">
          <span>0</span>
          <span className="vote-matrix-legend-bar" />
          <span>{formatValue(max, mode) || '0'} {shortLabel}</span>
        </div>
      </div>

      <div className="vote-matrix-scroll" onMouseLeave={() => setHover(null)}>
        <table className="vote-matrix-table">
          <caption className="sr-only">
            Points each voter (rows) gave each submitter (columns) across {matrix.roundCount} rounds
          </caption>
          <thead>
            <tr>
              <th className="vote-matrix-corner" scope="col">
                <span>Voter ↓</span>
                <span>Got the points →</span>
              </th>
              {players.map(recipient => (
                <th
                  key={recipient.id}
                  scope="col"
                  className={`vote-matrix-col-head ${hover?.recipient.id === recipient.id ? 'is-hot' : ''}`}
                >
                  <span>{recipient.name}</span>
                </th>
              ))}
              <th scope="col" className="vote-matrix-col-head vote-matrix-total-head"><span>Given</span></th>
            </tr>
          </thead>
          <tbody>
            {players.map(voter => (
              <tr key={voter.id}>
                <th scope="row" className={`vote-matrix-row-head ${hover?.voter.id === voter.id ? 'is-hot' : ''}`}>
                  {voter.name}
                </th>
                {players.map(recipient => {
                  if (voter.id === recipient.id) {
                    return <td key={recipient.id} className="vote-matrix-self" aria-label="Self" />
                  }
                  const cell = matrix.cell(voter.id, recipient.id)
                  const value = cellValue(cell, mode)
                  const t = max ? value / max : 0
                  const isHover = hover?.voter.id === voter.id && hover?.recipient.id === recipient.id
                  return (
                    <td
                      key={recipient.id}
                      className={`vote-matrix-cell ${t > 0.55 ? 'is-dark' : ''} ${isHover ? 'is-hover' : ''}`}
                      style={value ? { '--t': `${Math.round(12 + t * 88)}%` } : undefined}
                      onMouseEnter={event => setHover({ voter, recipient, rect: event.currentTarget.getBoundingClientRect() })}
                    >
                      {formatValue(value, mode)}
                    </td>
                  )
                })}
                <td className="vote-matrix-total">{matrix.given(voter.id)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="vote-matrix-row-head">Received</th>
              {players.map(recipient => (
                <td key={recipient.id} className="vote-matrix-total">{matrix.received(recipient.id)}</td>
              ))}
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      {hover && hoverCell && (
        <div
          className="vote-matrix-tooltip"
          role="status"
          style={{
            left: Math.min(hover.rect.left + hover.rect.width / 2, window.innerWidth - 120),
            top: hover.rect.top - 8,
          }}
        >
          <strong>{hover.voter.name} → {hover.recipient.name}</strong>
          <span>{hoverCell.points} pts over {hoverCell.votes} {hoverCell.votes === 1 ? 'vote' : 'votes'}</span>
          <span>
            Same pool {hoverCell.sharedRounds} {hoverCell.sharedRounds === 1 ? 'round' : 'rounds'}
            {hoverCell.sharedRounds ? ` · ${(hoverCell.points / hoverCell.sharedRounds).toFixed(1)} per round` : ''}
          </span>
        </div>
      )}

      <p className="vote-matrix-note muted">
        Rows are voters, columns are who received the points. “Per round together” divides by the rounds where
        the voter cast a ballot and the other player’s song was on their side, so splits don’t punish pairs who rarely met.
        Self-votes and votes on your own duplicate are excluded; courtesy points aren’t votes, so they’re left out.
        {topPair?.cell.points ? ` Biggest fan: ${topPair.voter.name} gave ${topPair.recipient.name} ${topPair.cell.points} points.` : ''}
      </p>
    </div>
  )
}
