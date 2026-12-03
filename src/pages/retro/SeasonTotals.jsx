import { useMemo } from 'react'
import { buildSeasonTotals } from '../../lib/retro.js'

// The running time of every song submitted this season, added up once the season ended.
// Lengths come from the season's Spotify and Tidal playlists, and from the submitted
// YouTube links for the six songs neither service carries.
const SEASON_SONG_MINUTES = 1142

const number = value => Math.round(value).toLocaleString('en-US')

const ICONS = {
  rounds: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" fill="none" strokeWidth="2" />
      <path d="M3.5 9.5h17" fill="none" strokeWidth="2" />
      <path d="M8 3v4M16 3v4" fill="none" strokeWidth="2" strokeLinecap="round" />
      <path d="M7 12.5h3v2.6H7zM10.5 12.5h3v2.6h-3zM14 12.5h3v2.6h-3zM7 16h3v2.6H7zM10.5 16h3v2.6h-3z" />
    </>
  ),
  songs: (
    <path d="M9 18.5a3 3 0 1 1-2-2.83V5.5l12-2.5v12.5a3 3 0 1 1-2-2.83V7.1L9 8.8z" />
  ),
  hours: (
    <>
      <circle cx="12" cy="12" r="9" fill="none" strokeWidth="2.2" />
      <path d="M12 7v5.2l3.4 2.1" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  points: (
    <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" />
  ),
  comments: (
    <path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-9l-4.5 3.8V17H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5z" />
  ),
}

export default function SeasonTotals({ data, settings }) {
  const totals = useMemo(() => buildSeasonTotals(data, settings), [data, settings])

  if (totals.rounds === 0) return <p className="muted">The season hasn’t started yet.</p>

  const tiles = [
    { key: 'rounds', value: number(totals.rounds), label: totals.rounds === 1 ? 'round' : 'rounds' },
    { key: 'songs', value: number(totals.songs), label: 'songs submitted' },
    { key: 'hours', value: number(SEASON_SONG_MINUTES / 60), label: 'hours of songs' },
    { key: 'points', value: number(totals.points), label: 'points handed out' },
    { key: 'comments', value: number(totals.comments), label: 'comments' },
  ]

  return (
    <ul className="season-totals">
      {tiles.map(tile => (
        <li key={tile.key} className={`season-total is-${tile.key}`}>
          <svg className="season-total-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {ICONS[tile.key]}
          </svg>
          <strong className="season-total-value">{tile.value}</strong>
          <span className="season-total-label">{tile.label}</span>
        </li>
      ))}
    </ul>
  )
}
