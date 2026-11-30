import { useMemo } from 'react'
import { buildGooseEggs } from '../../lib/retro.js'

export default function GooseEggs({ data, settings }) {
  const result = useMemo(() => buildGooseEggs(data, settings), [data, settings])
  const { eggs, songCount, tally, neverZero } = result

  if (songCount === 0) return <p className="muted">No scored songs yet.</p>
  if (eggs.length === 0) return <p className="muted">Every song scored at least a point. Wholesome.</p>

  return (
    <div className="goose-eggs">
      <div className="goose-eggs-hero">
        <span className="goose-eggs-number">{eggs.length}</span>
        <span>
          of {songCount} songs ({Math.round((eggs.length / songCount) * 100)}%) went home with nothing.
        </span>
      </div>

      <div className="goose-eggs-tally">
        <h3>Eggs collected</h3>
        <ul>
          {tally.map(({ player, count }) => (
            <li key={player.id}>
              <span className="goose-eggs-name">{player.name}</span>
              <span className="goose-eggs-row" aria-label={`${count} ${count === 1 ? 'song' : 'songs'} on zero`}>
                {Array.from({ length: count }, (_, index) => <i key={index} className="goose-egg" aria-hidden="true" />)}
              </span>
              <span className="goose-eggs-count">{count}</span>
            </li>
          ))}
        </ul>
        {neverZero.length > 0 && (
          <p className="muted goose-eggs-clean">
            Never shut out: {neverZero.map(player => player.name).join(', ')}.
          </p>
        )}
      </div>

      <ol className="song-rows">
        {eggs.map(egg => (
          <li key={egg.id} className="song-row">
            <span className="song-row-main">
              <strong>{egg.title}</strong>
              <span className="muted"> · {egg.artist}</span>
            </span>
            <span className="song-row-who">{egg.submitters.map(player => player.name).join(' & ')}</span>
            <span className="song-row-round muted">
              R{egg.round.number} · {egg.round.theme_name}
            </span>
          </li>
        ))}
      </ol>

      <p className="vote-matrix-note muted">
        Zero after the standings rules: self-votes don’t count, and merged duplicates get courtesy points, so they
        can never land here.
      </p>
    </div>
  )
}
