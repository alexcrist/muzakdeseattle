import { useMemo } from 'react'
import { buildBandwagon } from '../../lib/retro.js'

const pct = value => `${Math.round(value * 100)}%`

export default function Bandwagon({ data, settings }) {
  const { players, league } = useMemo(() => buildBandwagon(data, settings), [data, settings])

  if (players.length === 0) return <p className="muted">Not enough ballots yet.</p>

  // Scale the bars to the widest gap from 50%, so the spread is readable. The longest bar
  // stops 2.4rem short of the edge, leaving room for its percentage label.
  const reach = Math.max(0.1, ...players.map(row => Math.abs(row.score - 0.5)))
  const offset = value => `calc(50% + ${(value - 0.5) / reach} * (50% - 2.4rem))`

  return (
    <div className="bandwagon">
      <div className="bandwagon-grid">
        <div className="bandwagon-row bandwagon-head" aria-hidden="true">
          <span />
          <span className="bandwagon-axis">
            <span>← Maverick</span>
            <span>Mainstream →</span>
          </span>
        </div>
        {players.map(row => {
          const isUp = row.score >= 0.5
          return (
            <div key={row.player.id} className="bandwagon-row">
              <span className="bandwagon-name">{row.player.name}</span>
              <span
                className="bandwagon-track"
                title={`${row.player.name}: ${pct(row.score)} across ${row.ballots} ballots`}
              >
                <span className="bandwagon-mid" />
                <span className="bandwagon-league" style={{ left: offset(league) }} />
                <span
                  className={`bandwagon-fill ${isUp ? 'is-up' : 'is-down'}`}
                  style={isUp
                    ? { left: '50%', width: `calc(${offset(row.score)} - 50%)` }
                    : { left: offset(row.score), width: `calc(50% - ${offset(row.score)})` }}
                />
                <span
                  className={`bandwagon-value ${isUp ? 'is-up' : 'is-down'}`}
                  style={isUp ? { left: `calc(${offset(row.score)} + 0.3rem)` } : { right: `calc(100% - ${offset(row.score)} + 0.3rem)` }}
                >
                  {pct(row.score)}
                </span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
