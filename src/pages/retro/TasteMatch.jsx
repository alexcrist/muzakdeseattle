import { useMemo } from 'react'
import { buildTasteMatch, TASTE_MIN_SHARED_ROUNDS } from '../../lib/retro.js'

const pct = value => `${Math.round(value * 100)}%`

// mode="closest" lists each player's most alike partner; mode="farthest" their least alike.
export default function TasteMatch({ data, settings, mode = 'closest' }) {
  const result = useMemo(() => buildTasteMatch(data, settings), [data, settings])
  const { pairs } = result
  const players = mode === 'farthest' ? result.farthest : result.players
  const isFarthest = mode === 'farthest'

  // Seat each mutual pair (both picked each other) side by side, so a bracket can join them.
  // They share a score, so they usually sit together already; this just guarantees it.
  const rows = useMemo(() => {
    const byId = new Map(players.map(row => [row.player.id, row]))
    const placed = new Set()
    const ordered = []
    for (const row of players) {
      if (placed.has(row.player.id)) continue
      const partner = byId.get(row.match.id)
      const isMutual = partner?.match.id === row.player.id && !placed.has(partner.player.id)
      ordered.push({ ...row, bracket: isMutual ? 'top' : null })
      placed.add(row.player.id)
      if (isMutual) {
        ordered.push({ ...partner, bracket: 'bottom' })
        placed.add(partner.player.id)
      }
    }
    return ordered
  }, [players])

  if (pairs.length === 0) {
    return <p className="muted">Not enough shared ballots yet. Pairs need {TASTE_MIN_SHARED_ROUNDS} rounds in the same pool.</p>
  }

  return (
    <div className={`ballot-styles taste-match ${isFarthest ? 'is-farthest' : ''}`}>
      <ol className="ballot-players">
        {rows.map(row => (
          <li key={row.player.id} className="ballot-player taste-player">
            <span
              className={`taste-bracket ${row.bracket ? `is-${row.bracket}` : ''}`}
              title={row.bracket ? `${row.player.name} and ${row.match.name} are each other’s ${mode} match` : undefined}
              aria-label={row.bracket === 'top' ? `Mutual ${mode} match: ${row.player.name} and ${row.match.name}` : undefined}
            />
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
    </div>
  )
}
