import { useId, useMemo } from 'react'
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

// Players this often past a deadline get a red callout instead of the plain late count.
const SUPER_LATE = 5

function LateClock() {
  return (
    <svg className="speed-late-clock" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8.6" r="6" fill="none" strokeWidth="1.8" />
      <path d="M8 5.6v3.2l2.1 1.3" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.6 3.2l2-1.6M13.4 3.2l-2-1.6" fill="none" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

// A polished gold star, matching the Top songs gold, for a perfect on-time season.
function GoldStar({ label }) {
  const id = useId()
  return (
    <svg className="speed-star" viewBox="0 0 20 20" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {label && <title>{label}</title>}
      <defs>
        <linearGradient id={id} x2="70%" y2="100%">
          <stop offset="0%" stopColor="#c98f12" />
          <stop offset="20%" stopColor="#fff6c2" />
          <stop offset="33%" stopColor="#e0a91c" />
          <stop offset="50%" stopColor="#f7cf4a" />
          <stop offset="60%" stopColor="#fffbe0" />
          <stop offset="76%" stopColor="#a8730c" />
          <stop offset="100%" stopColor="#e8b52a" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} stroke="#7a5208" strokeWidth="1" strokeLinejoin="round" d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />
    </svg>
  )
}

function describe(event) {
  return `${event.player.name} (R${event.round.number} ${event.round.theme}, ${formatPacificMoment(new Date(event.time))})`
}

// A share-of-window percentile (capped like the medians), for the band of usual times.
function quantile(values, q) {
  if (values.length === 0) return null
  const sorted = values.map(value => Math.min(TRACK_END, Math.max(0, value))).sort((x, y) => x - y)
  const position = (sorted.length - 1) * q
  const low = Math.floor(position)
  const high = Math.ceil(position)
  return sorted[low] + (sorted[high] - sorted[low]) * (position - low)
}

// Each player's spread on one window: the band covers the middle half of their rounds
// (25th to 75th percentile) and the dot marks their usual time (the median).
function Track({ row, type }) {
  const { list, median, label } = WINDOWS[type]
  const shares = row[list].map(event => event.share)
  const usual = row[median]
  if (usual === null) return <div className={`speed-track is-${type}`} aria-label={`${label}: none`} />
  const from = quantile(shares, 0.25)
  const to = quantile(shares, 0.75)
  const summary = `${label}: usually ${clock(usual, type)}, most rounds between ${clock(from, type)} and ${clock(to, type)}`
  return (
    <div className={`speed-track is-${type}`} title={summary} aria-label={summary}>
      <i className="speed-band" style={{ left: left(from), width: `calc(${left(to)} - ${left(from)})` }} />
      <i className="speed-median" style={{ left: left(usual) }} />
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

  const notablyLate = players.filter(row => row.lateCount >= SUPER_LATE).sort((a, b) => b.lateCount - a.lateCount)
  const neverLate = players.filter(row => row.neverLate)

  return (
    <div className="speed">
      <ul className="gender-takeaways">
        {neverLate.length > 0 && (
          <li>
            <GoldStar /> Never late, never missed a song or a ballot:{' '}
            {neverLate.map((row, index) => (
              <span key={row.player.id}>
                {index > 0 && (index === neverLate.length - 1 ? ' and ' : ', ')}
                <strong className="speed-gold-name">{row.player.name}</strong>
              </span>
            ))}
            .
          </li>
        )}
        {notablyLate.length > 0 && (
          <li>
            <LateClock /> Notably late, {SUPER_LATE} or more times:{' '}
            {notablyLate.map((row, index) => (
              <span key={row.player.id}>
                {index > 0 && (index === notablyLate.length - 1 ? ' and ' : ', ')}
                <strong className="speed-late-name">{row.player.name}</strong> ({row.lateCount})
              </span>
            ))}
            .
          </li>
        )}
        {model.earliestSubmission && <li>Earliest song in: {describe(model.earliestSubmission)}.</li>}
        {model.earliestBallot && <li>Earliest ballot in: {describe(model.earliestBallot)}.</li>}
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
              <span className={`speed-name${row.neverLate ? ' is-gold' : ''}`}>{row.player.name}</span>
              {row.neverLate && <GoldStar label="Never late, never missed a song or a ballot" />}
              {row.lateCount >= SUPER_LATE ? (
                <span className="speed-late-badge" title={`${row.pastDeadline} past the deadline, ${row.missed} missed`}>
                  <LateClock />
                  {row.lateCount} late
                </span>
              ) : row.lateCount > 0 && (
                <span className="speed-usual is-late" title={`${row.pastDeadline} past the deadline, ${row.missed} missed`}>{row.lateCount} late</span>
              )}
            </span>
            <Track row={row} type="submission" />
            <Track row={row} type="ballot" />
          </div>
        ))}
      </div>
    </div>
  )
}
