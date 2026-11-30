import { useMemo } from 'react'
import { buildTasteMatch, TASTE_MIN_SHARED_ROUNDS } from '../../lib/retro.js'

const pct = value => `${Math.round(value * 100)}%`

export default function TasteMatch({ data, settings }) {
  const { pairs, players, mean } = useMemo(() => buildTasteMatch(data, settings), [data, settings])

  if (pairs.length === 0) {
    return <p className="muted">Not enough shared ballots yet. Pairs need {TASTE_MIN_SHARED_ROUNDS} rounds in the same pool.</p>
  }

  const twins = pairs[0]
  const opposites = pairs[pairs.length - 1]
  const mutual = players.filter(row => {
    const theirs = players.find(other => other.player.id === row.match.id)
    return theirs?.match.id === row.player.id && row.player.name.localeCompare(row.match.name) < 0
  })

  return (
    <div className="ballot-styles taste-match">
      <ul className="gender-takeaways">
        <li>
          Taste twins: <strong>{twins.a.name} & {twins.b.name}</strong> at {pct(twins.match)}, backing the same song{' '}
          {twins.sharedPicks} {twins.sharedPicks === 1 ? 'time' : 'times'} across {twins.rounds} rounds in the same pool.
        </li>
        <li>
          Least alike: <strong>{opposites.a.name} & {opposites.b.name}</strong> at {pct(opposites.match)} over{' '}
          {opposites.rounds} rounds. The average pair matched {pct(mean)}.
        </li>
        {mutual.length > 0 && (
          <li>
            Mutual best matches: {mutual.map(row => `${row.player.name} & ${row.match.name}`).join(', ')}.
          </li>
        )}
      </ul>

      <ol className="ballot-players">
        {players.map(row => (
          <li key={row.player.id} className="ballot-player taste-player">
            <span className="ballot-player-name">{row.player.name}</span>
            <span className="taste-match-who">
              <span className="taste-match-bar" style={{ '--match': pct(row.score) }} aria-hidden="true" />
              <span className="taste-match-name">{row.match.name}</span>
            </span>
            <span
              className="ballot-player-count"
              title={`${row.sharedPicks} shared picks over ${row.rounds} rounds in the same pool`}
            >
              {pct(row.score)}
            </span>
          </li>
        ))}
      </ol>

      <p className="muted taste-match-note">
        Match is how closely two players spread their points over the same songs in rounds they voted in the same pool
        (at least {TASTE_MIN_SHARED_ROUNDS}), ignoring both players’ own songs.
      </p>
    </div>
  )
}
