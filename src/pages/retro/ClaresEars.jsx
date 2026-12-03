import { useMemo } from 'react'
import { buildVoteMatrix } from '../../lib/retro.js'

// clare plays as "cfare". Keyed by id so a rename doesn't break the joke.
const CLARE_ID = 'f890dbf8-e839-4631-ab5f-d75b3c8ba6b4'

const rateText = value => value.toFixed(1)

// Everyone clare could have voted for, ranked by the points she gave them per round their
// song was on her ballot, fewest first. Per round, so sharing her side less often isn't
// mistaken for her ears giving out.
export default function ClaresEars({ data, settings }) {
  const rows = useMemo(() => {
    const matrix = buildVoteMatrix(data, settings)
    return matrix.players
      .filter(player => player.id !== CLARE_ID)
      .map(player => {
        const cell = matrix.cell(CLARE_ID, player.id)
        return { player, points: cell.points, rounds: cell.sharedRounds, rate: cell.sharedRounds ? cell.points / cell.sharedRounds : 0 }
      })
      .filter(row => row.rounds > 0)
      .sort((a, b) => a.rate - b.rate || b.rounds - a.rounds || a.player.name.localeCompare(b.player.name))
  }, [data, settings])

  if (rows.length === 0) return <p className="muted">clare hasn’t voted yet.</p>

  const maxRate = Math.max(0.1, ...rows.map(row => row.rate))
  // The award goes to the lowest rate; a tie shares it.
  const winningRate = rows[0].rate

  return (
    <div className="activity ears">
      <div className="activity-grid">
        <div className="ears-row activity-head" aria-hidden="true">
          <span />
          <span>clare’s points per round</span>
          <span />
        </div>
        {rows.map(row => (
          <div
            key={row.player.id}
            className={`ears-row ${row.rate === winningRate ? 'is-winner' : ''}`}
            title={row.rate === winningRate ? 'Winner' : undefined}
          >
            <span className="reception-name">{row.player.name}</span>
            <span
              className="reception-rate"
              title={`clare gave ${row.player.name} ${row.points} points over ${row.rounds} rounds on her ballot`}
            >
              <span className="reception-stem" style={{ width: `calc((100% - 3.2rem) * ${row.rate / maxRate})` }} />
              <span className="reception-dot" />
              <span className="activity-value">{rateText(row.rate)}</span>
            </span>
            <span className="muted ears-detail">
              {row.points} pts in {row.rounds} {row.rounds === 1 ? 'round' : 'rounds'}
            </span>
          </div>
        ))}
      </div>

      <table className="sr-only">
        <caption>Points clare gave each player</caption>
        <thead>
          <tr><th scope="col">Player</th><th scope="col">Points from clare</th><th scope="col">Rounds on her ballot</th><th scope="col">Per round</th></tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.player.id}>
              <th scope="row">{row.player.name}</th>
              <td>{row.points}</td>
              <td>{row.rounds}</td>
              <td>{rateText(row.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
