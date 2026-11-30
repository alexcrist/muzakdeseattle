import { useId, useMemo } from 'react'
import { buildSongResults } from '../../lib/retro.js'

// Cut at a whole score so ties are never split: the highest threshold that includes
// at least as many songs as finished on zero, keeping this list the goose eggs' mirror.
function chooseCutoff(results) {
  const zeroCount = results.filter(result => result.totalPoints === 0).length
  const target = Math.max(10, zeroCount)
  const scores = [...new Set(results.map(result => result.totalPoints))].sort((a, b) => b - a)
  for (const score of scores) {
    if (results.filter(result => result.totalPoints >= score).length >= target) return score
  }
  return scores[scores.length - 1] ?? 0
}

const starFinishes = {
  9: { name: 'Diamond', base: '#8edbf5', highlight: '#f2ffff', shadow: '#368cb8' },
  8: { name: 'Gold', base: '#efb625', highlight: '#fff3ad', shadow: '#bd8311' },
  7: { name: 'Silver', base: '#c5cbd2', highlight: '#ffffff', shadow: '#89929d' },
  6: { name: 'Bronze', base: '#ce8954', highlight: '#ffe0bd', shadow: '#a06036' },
}

function Star({ points }) {
  const gradientId = useId()
  const finish = starFinishes[points]
  return (
    <svg className="top-songs-star" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <title>{finish?.name} {points} points</title>
      {finish && (
        <defs>
          <linearGradient id={gradientId} x2="70%" y2="100%">
            <stop offset="0%" stopColor={finish.base} />
            <stop offset="36%" stopColor={finish.highlight} />
            <stop offset="52%" stopColor={finish.base} />
            <stop offset="76%" stopColor={finish.shadow} />
            <stop offset="100%" stopColor={finish.base} />
          </linearGradient>
        </defs>
      )}
      <path fill={finish ? `url(#${gradientId})` : undefined} d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />
    </svg>
  )
}

export default function TopSongs({ data, settings }) {
  const results = useMemo(() => buildSongResults(data, settings), [data, settings])
  const cutoff = useMemo(() => chooseCutoff(results), [results])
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
    return [...byPlayer.values()].sort((a, b) => b.scores.length - a.scores.length || a.player.name.localeCompare(b.player.name))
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
              <span className="goose-eggs-count">{scores.length}</span>
            </li>
          ))}
        </ul>
      </div>

      <ol className="song-rows">
        {tiers.flatMap(([score, songs]) => songs.map((song, index) => (
          <li key={song.id} className={`song-row has-points ${index === 0 ? 'starts-tier' : ''}`}>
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
          </li>
        )))}
      </ol>
    </div>
  )
}
