import { useMemo } from 'react'
import { buildSpeed, formatPacificMoment, SPEED_WINDOW_DAYS } from '../../lib/retro.js'

// The track runs from the window opening to a quarter-window past the deadline.
const TRACK_END = 1.25
const left = share => `${(Math.min(TRACK_END, Math.max(0, share)) / TRACK_END) * 100}%`

function intoWindow(share) {
  if (share === null) return '—'
  if (share > 1) return 'late'
  const hours = Math.round(share * SPEED_WINDOW_DAYS * 24)
  if (hours < 24) return `${hours}h in`
  const days = Math.floor(hours / 24)
  const rest = hours % 24
  return rest ? `${days}d ${rest}h in` : `${days}d in`
}

function describe(event) {
  return `${event.player.name} (R${event.round.number} ${event.round.theme}, ${formatPacificMoment(new Date(event.time))})`
}

export default function Speed({ data, settings }) {
  const model = useMemo(() => buildSpeed(data, settings), [data, settings])
  const { players } = model

  if (players.length === 0) return <p className="muted">No submissions or ballots yet.</p>

  const earliest = players[0]
  const latest = players[players.length - 1]
  const mostLate = [...players].sort((a, b) => b.lateCount - a.lateCount)[0]

  return (
    <div className="speed">
      <ul className="gender-takeaways">
        <li>
          The typical song was in {intoWindow(model.medianSubmit)} to the Monday–Wednesday window, and the typical ballot{' '}
          {intoWindow(model.medianBallot)} to Thursday–Saturday. {Math.round(model.lastDayShare * 100)}% of everything
          landed on the final day.
        </li>
        <li>
          Earliest to do their duty: <strong>{earliest.player.name}</strong>, usually {intoWindow(earliest.pace)}. Latest:{' '}
          <strong>{latest.player.name}</strong>, usually {intoWindow(latest.pace)}.
        </li>
        {mostLate?.lateCount > 0 && (
          <li>
            {model.lateCount} {model.lateCount === 1 ? 'thing was' : 'things were'} handed in after the deadline;{' '}
            <strong>{mostLate.player.name}</strong> accounts for {mostLate.lateCount}.
          </li>
        )}
        {model.earliestSubmission && model.earliestBallot && (
          <li>
            Fastest song: {describe(model.earliestSubmission)}. Fastest ballot: {describe(model.earliestBallot)}.
          </li>
        )}
      </ul>

      <div className="gender-legend" aria-hidden="true">
        <span><i className="speed-swatch is-submission" />Song</span>
        <span><i className="speed-swatch is-ballot" />Ballot</span>
        <span><i className="speed-swatch is-median" />Their usual</span>
      </div>

      <div className="speed-grid">
        <div className="speed-row speed-axis" aria-hidden="true">
          <span />
          <div className="speed-axis-labels">
            {Array.from({ length: SPEED_WINDOW_DAYS }, (_, day) => <span key={day}>Day {day + 1}</span>)}
            <span className="speed-axis-late">Late</span>
          </div>
          <span className="speed-axis-head">Usually in</span>
        </div>
        {players.map(row => (
          <div key={row.player.id} className="speed-row">
            <span className="speed-name">{row.player.name}</span>
            <div className="speed-track">
              {[...row.submissions, ...row.ballots].map(event => (
                <i
                  key={event.id}
                  className={`speed-dot is-${event.type}`}
                  style={{ left: left(event.share) }}
                  title={`${event.type === 'submission' ? 'Song' : 'Ballot'}: R${event.round.number} ${event.round.theme}, ${formatPacificMoment(new Date(event.time))}`}
                />
              ))}
              {row.submitMedian !== null && <i className="speed-median is-submission" style={{ left: left(row.submitMedian) }} />}
              {row.ballotMedian !== null && <i className="speed-median is-ballot" style={{ left: left(row.ballotMedian) }} />}
            </div>
            <span className="speed-usual muted">
              Song {intoWindow(row.submitMedian)}
              <br />
              Ballot {intoWindow(row.ballotMedian)}
              {row.lateCount > 0 && <><br />{row.lateCount} late</>}
            </span>
          </div>
        ))}
      </div>
      <p className="muted taste-match-note">
        Songs are measured against Monday–Wednesday and ballots against Thursday–Saturday, so both run from the window
        opening to its midnight deadline. Each dot is one round; hover for the date. A ballot counts once all its points
        are spent. Players are ordered by how far into the window they usually finish.
      </p>
    </div>
  )
}
