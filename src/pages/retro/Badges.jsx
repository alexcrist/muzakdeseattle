import { useMemo } from 'react'
import Avatar from '../../components/Avatar.jsx'
import MedalIcon from '../../components/MedalIcon.jsx'
import { buildSeasonBadges } from '../../lib/retro.js'

export default function Badges({ data, settings }) {
  const awards = useMemo(
    () => buildSeasonBadges(data, settings).flatMap(badge => badge.holders.map(holder => ({ badge, ...holder }))),
    [data, settings],
  )

  if (awards.length === 0) return <p className="muted">No badges handed out yet.</p>

  return (
    <ul className="retro-badges">
      {awards.map(({ badge, player, reason }) => (
        <li key={`${badge.key}:${player.id}`} className="retro-badge">
          <span className="player-badges retro-badge-pill">
            <em className={badge.className}>
              <MedalIcon name={badge.icon} />
              {badge.label}
            </em>
          </span>
          <span className="retro-badge-holder">
            <Avatar player={player} size="sm" />
            <strong>{player.name}</strong>
          </span>
          {reason && <span className="retro-badge-reason muted">{reason}</span>}
        </li>
      ))}
    </ul>
  )
}
