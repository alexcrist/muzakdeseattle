import { useId, useMemo, useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import { buildSongResults } from '../../lib/retro.js'
import SeasonPlaylists, { TOP_SONG_PLAYLISTS } from './SeasonPlaylists.jsx'

// Every song that scored at least this many points makes the list. A whole score, so
// ties are never split.
const TOP_SONGS_MIN_POINTS = 5

// Metal finishes use polished banding: a base with two sharp bright streaks, a darker
// edge in the same metal and a fixed glint, so each reads as metal rather than flat colour.
const starFinishes = {
  9: { name: 'Diamond', base: '#8edbf5', highlight: '#f2ffff', shadow: '#368cb8' },
  8: {
    name: 'Gold',
    stops: [
      ['0%', '#c98f12'],
      ['20%', '#fff6c2'],
      ['33%', '#e0a91c'],
      ['50%', '#f7cf4a'],
      ['60%', '#fffbe0'],
      ['76%', '#a8730c'],
      ['100%', '#e8b52a'],
    ],
    stroke: '#7a5208',
    glint: true,
  },
  7: {
    name: 'Silver',
    stops: [
      ['0%', '#8c97a5'],
      ['20%', '#f5f9fd'],
      ['33%', '#9ba7b5'],
      ['50%', '#d6dde6'],
      ['60%', '#ffffff'],
      ['76%', '#7c8794'],
      ['100%', '#c3ccd6'],
    ],
    stroke: '#55606d',
    glint: true,
  },
  6: {
    name: 'Bronze',
    // Bronze is a duller metal: softer streaks and no glint.
    stops: [
      ['0%', '#a5643a'],
      ['22%', '#e3ad80'],
      ['36%', '#b8743f'],
      ['55%', '#cf8d5a'],
      ['64%', '#e6b48a'],
      ['80%', '#8f5128'],
      ['100%', '#c07e4d'],
    ],
    stroke: '#5e3215',
  },
}

// Diamond (9 points) is drawn as a faceted gem rather than a star, so the top tier
// reads at a glance; the other finishes stay stars.
function DiamondGem() {
  return (
    <svg className="top-songs-star top-songs-gem" viewBox="0 0 24 22" aria-hidden="true" focusable="false">
      <title>Diamond 9 points</title>
      <path className="gem-outline" d="M6 1h12l5.5 6.5L12 21 0.5 7.5z" />
      <path className="gem-crown-left" d="M6 1l2.6 6.5H0.5z" />
      <path className="gem-crown-mid" d="M6 1h12l-2.6 6.5H8.6z" />
      <path className="gem-crown-right" d="M18 1l5.5 6.5h-8.1z" />
      <path className="gem-pavilion-left" d="M0.5 7.5h8.1L12 21z" />
      <path className="gem-pavilion-mid" d="M8.6 7.5h6.8L12 21z" />
      <path className="gem-pavilion-right" d="M15.4 7.5h8.1L12 21z" />
    </svg>
  )
}

function Star({ points }) {
  const gradientId = useId()
  const finish = starFinishes[points]
  if (points === 9) return <DiamondGem />
  return (
    <svg className="top-songs-star" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <title>{finish?.name} {points} points</title>
      {finish && (
        <defs>
          <linearGradient id={gradientId} x2="70%" y2="100%">
            {(finish.stops || [
              ['0%', finish.base],
              ['36%', finish.highlight],
              ['52%', finish.base],
              ['76%', finish.shadow],
              ['100%', finish.base],
            ]).map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        </defs>
      )}
      <path
        fill={finish ? `url(#${gradientId})` : undefined}
        stroke={finish?.stroke}
        d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"
      />
      {finish?.glint && <path className="top-songs-glint" d="M10 3.1l.45 1.15 1.15.45-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45z" />}
    </svg>
  )
}

export default function TopSongs({ data, settings }) {
  const results = useMemo(() => buildSongResults(data, settings), [data, settings])
  const [openId, setOpenId] = useState(null)
  const toggle = id => setOpenId(current => (current === id ? null : id))
  const cutoff = TOP_SONGS_MIN_POINTS
  const top = results.filter(result => result.totalPoints >= cutoff && result.totalPoints > 0)

  const tiers = useMemo(() => {
    const byScore = new Map()
    top.forEach(song => byScore.set(song.totalPoints, [...(byScore.get(song.totalPoints) || []), song]))
    return [...byScore.entries()].sort((a, b) => b[0] - a[0])
  }, [top])

  const tally = useMemo(() => {
    const byPlayer = new Map()
    tiers.forEach(([score, songs]) => songs.forEach(song => song.submitters.forEach(player => {
      if (!byPlayer.has(player.id)) byPlayer.set(player.id, { player, scores: [] })
      byPlayer.get(player.id).scores.push(score)
    })))
    // More hits first; on a tie, whoever has the higher-tier stars (compared best to worst).
    const byTier = (a, b) => {
      const left = [...a.scores].sort((x, y) => y - x)
      const right = [...b.scores].sort((x, y) => y - x)
      for (let i = 0; i < left.length; i += 1) if (left[i] !== right[i]) return right[i] - left[i]
      return 0
    }
    return [...byPlayer.values()].sort((a, b) =>
      b.scores.length - a.scores.length || byTier(a, b) || a.player.name.localeCompare(b.player.name))
  }, [tiers])

  if (top.length === 0) return <p className="muted">No scored songs yet.</p>

  return (
    <div className="goose-eggs top-songs">
      <div className="goose-eggs-hero">
        <span className="goose-eggs-number">{top.length}</span>
        <span>
          songs scored {cutoff}+ points, the top {Math.round((top.length / results.length) * 100)}% of {results.length}.
        </span>
      </div>

      <div className="goose-eggs-tally">
        <h3>Hits landed</h3>
        <ul>
          {tally.map(({ player, scores }) => (
            <li key={player.id}>
              <span className="goose-eggs-name">{player.name}</span>
              <span className="goose-eggs-row top-songs-stars" role="img" aria-label={`Song scores in points: ${scores.join(', ')}`}>
                {scores.map((score, index) => <Star key={index} points={score} />)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="muted top-songs-hint">Tap a song to see who voted for it.</p>
      <ol className="song-rows">
        {tiers.flatMap(([score, songs]) => songs.map((song, index) => (
          <li
            key={song.id}
            className={`song-row has-points is-expandable ${index === 0 ? 'starts-tier' : ''} ${openId === song.id ? 'is-open' : ''}`}
            role="button"
            tabIndex={0}
            aria-expanded={openId === song.id}
            onClick={() => toggle(song.id)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                toggle(song.id)
              }
            }}
          >
            <span className="song-row-points">
              {index === 0 && <>{score}<Star points={score} /></>}
            </span>
            <span className="song-row-main">
              <strong>{song.title}</strong>
              <span className="muted"> · {song.artist}</span>
            </span>
            <span className="song-row-who">{song.submitters.map(player => player.name).join(' & ')}</span>
            <span className="song-row-round muted">
              R{song.round.number} · {song.round.theme_name}
            </span>
            {openId === song.id && (
              <div className="song-row-voters" onClick={event => event.stopPropagation()}>
                <span className="song-row-voters-label">Voters</span>
                <ul aria-label={`Voters for ${song.title}`}>
                  {song.voters.map(({ player, points }) => (
                    <li key={player.id}>
                      <Avatar player={player} size="xs" linkToProfile={false} />
                      <span className="song-row-voter-name">{player.name}</span>
                      <span className="song-row-voter-points">
                        {points} {points === 1 ? 'pt' : 'pts'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        )))}
      </ol>

      <SeasonPlaylists playlists={TOP_SONG_PLAYLISTS} />
    </div>
  )
}
