import { useMemo } from 'react'
import { buildSpeed, formatPacificMoment, SPEED_WINDOW_DAYS } from '../../lib/retro.js'

// Each track runs from its window opening to a quarter-window past the deadline.
const TRACK_END = 1.25
const left = share => `${(Math.min(TRACK_END, Math.max(0, share)) / TRACK_END) * 100}%`

const WINDOWS = {
  submission: { label: 'Song', days: ['Mon', 'Tue', 'Wed'], list: 'submissions', median: 'submitMedian' },
  ballot: { label: 'Ballot', days: ['Thu', 'Fri', 'Sat'], list: 'ballots', median: 'ballotMedian' },
}

// A share of the window as a Pacific day and hour, e.g. "Tue 4pm".
function clock(share, type) {
  if (share === null) return '—'
  if (share > 1) return 'late'
  const hours = Math.min(SPEED_WINDOW_DAYS * 24 - 1, Math.floor(share * SPEED_WINDOW_DAYS * 24))
  const hour = hours % 24
  const label = hour === 0 ? '12am' : hour < 12 ? `${hour}am` : hour === 12 ? '12pm' : `${hour - 12}pm`
  return `${WINDOWS[type].days[Math.floor(hours / 24)]} ${label}`
}

function describe(event) {
  return `${event.player.name} (R${event.round.number} ${event.round.theme}, ${formatPacificMoment(new Date(event.time))})`
}

function Track({ row, type }) {
  const { list, median, label } = WINDOWS[type]
  const usual = row[median]
  return (
    <div className={`speed-track is-${type}`} aria-label={`${label}: usually ${clock(usual, type)}`}>
      {row[list].map(event => (
        <i
          key={event.id}
          className="speed-dot"
          style={{ left: left(event.share) }}
          title={`${label}, R${event.round.number} ${event.round.theme}: ${formatPacificMoment(new Date(event.time))}`}
        />
      ))}
      {usual !== null && <i className="speed-median" style={{ left: left(usual) }} />}
    </div>
  )
}

function AxisBlock({ type }) {
  const { label, days } = WINDOWS[type]
  return (
    <div className="speed-axis-block">
      <span className="speed-axis-title">
        <i className={`speed-swatch is-${type}`} />
        {label} · {days[0]}–{days[days.length - 1]}
      </span>
      <div className="speed-axis-labels">
        {days.map(day => <span key={day}>{day}</span>)}
        <span className="speed-axis-late">Late</span>
      </div>
    </div>
  )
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
          The typical song was in by <strong>{clock(model.medianSubmit, 'submission')}</strong> and the typical ballot by{' '}
          <strong>{clock(model.medianBallot, 'ballot')}</strong>. {Math.round(model.lastDayShare * 100)}% of everything
          came in on the final day.
        </li>
        <li>
          Most on top of it: <strong>{earliest.player.name}</strong>. Most last-minute:{' '}
          <strong>{latest.player.name}</strong>.
        </li>
        {mostLate?.lateCount > 0 && (
          <li>
            {model.lateCount} {model.lateCount === 1 ? 'song or ballot' : 'songs and ballots'} came in after the
            deadline, {mostLate.lateCount} of them from <strong>{mostLate.player.name}</strong>.
          </li>
        )}
        {model.earliestSubmission && model.earliestBallot && (
          <li>
            Quickest song: {describe(model.earliestSubmission)}. Quickest ballot: {describe(model.earliestBallot)}.
          </li>
        )}
      </ul>

      <div className="speed-grid">
        <div className="speed-row speed-axis" aria-hidden="true">
          <span />
          <AxisBlock type="submission" />
          <AxisBlock type="ballot" />
        </div>
        {players.map(row => (
          <div key={row.player.id} className="speed-row">
            <span className="speed-who">
              <span className="speed-name">{row.player.name}</span>
              <span className="speed-usual muted">
                Usually {clock(row.submitMedian, 'submission')} / {clock(row.ballotMedian, 'ballot')}
              </span>
              {row.lateCount > 0 && <span className="speed-usual is-late">{row.lateCount} late</span>}
            </span>
            <Track row={row} type="submission" />
            <Track row={row} type="ballot" />
          </div>
        ))}
      </div>
    </div>
  )
}
