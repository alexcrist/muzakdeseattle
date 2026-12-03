import { useMemo, useState } from 'react'
import { buildSideTogetherness } from '../../lib/retro.js'

export default function SideTogetherness({ data, settings }) {
  const model = useMemo(() => buildSideTogetherness(data, settings), [data, settings])
  const [hover, setHover] = useState(null)
  const { players, mean, pairs } = model

  const spread = useMemo(
    () => Math.max(1, ...pairs.map(pair => Math.abs(pair.together - mean))),
    [pairs, mean],
  )

  if (players.length < 2 || pairs.length === 0) return <p className="muted">No sides assigned yet.</p>

  const hoverCell = hover ? model.cell(hover.a.id, hover.b.id) : null

  return (
    <div className="vote-matrix side-together">
      <div className="vote-matrix-toolbar">
        <div className="vote-matrix-legend" aria-hidden="true">
          <span>Fewer rounds together</span>
          <span className="side-together-legend-bar" />
          <span>More</span>
        </div>
      </div>

      <div className="vote-matrix-scroll" onMouseLeave={() => setHover(null)}>
        <table className="vote-matrix-table">
          <caption className="sr-only">Rounds each pair of players spent on the same side</caption>
          <thead>
            <tr>
              <th className="vote-matrix-corner" scope="col" />
              {players.map(player => (
                <th
                  key={player.id}
                  scope="col"
                  className={`vote-matrix-col-head ${hover?.b.id === player.id ? 'is-hot' : ''}`}
                >
                  <span>{player.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {players.map(a => (
              <tr key={a.id}>
                <th scope="row" className={`vote-matrix-row-head ${hover?.a.id === a.id ? 'is-hot' : ''}`}>
                  {a.name}
                </th>
                {players.map(b => {
                  if (a.id === b.id) return <td key={b.id} className="vote-matrix-self" aria-label="Self" />
                  const { together } = model.cell(a.id, b.id)
                  const deviation = (together - mean) / spread
                  const strength = Math.round(Math.min(1, Math.abs(deviation)) * 85)
                  const isHover = hover?.a.id === a.id && hover?.b.id === b.id
                  return (
                    <td
                      key={b.id}
                      className={`vote-matrix-cell side-together-cell ${strength > 50 ? 'is-dark' : ''} ${isHover ? 'is-hover' : ''}`}
                      style={{
                        background: `color-mix(in oklab, ${deviation >= 0 ? 'var(--together-more)' : 'var(--together-less)'} ${strength}%, var(--together-mid))`,
                      }}
                      onMouseEnter={event => setHover({ a, b, rect: event.currentTarget.getBoundingClientRect() })}
                    >
                      {together}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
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
          <strong>{hover.a.name} & {hover.b.name}</strong>
          <span>Same side {hoverCell.together} of {hoverCell.played} rounds they both played</span>
          <span>
            {hoverCell.together >= mean ? '+' : '−'}{Math.abs(hoverCell.together - mean).toFixed(1)} vs the average pair
          </span>
        </div>
      )}
    </div>
  )
}
