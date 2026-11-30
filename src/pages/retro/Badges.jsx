import { useMemo } from 'react'
import Avatar from '../../components/Avatar.jsx'
import MedalIcon from '../../components/MedalIcon.jsx'
import { buildSeasonBadges } from '../../lib/retro.js'

export default function Badges({ data, settings }) {
  const badges = useMemo(() => buildSeasonBadges(data, settings), [data, settings])

  if (badges.length === 0) return <p className="muted">No badges handed out yet.</p>

  return (
    <ul className="retro-badges">
      {badges.map(badge => (
        <li key={badge.key} className="retro-badge">
          <span className="player-badges retro-badge-pill">
            <em className={badge.className}>
              <MedalIcon name={badge.icon} />
              {badge.label}
            </em>
          </span>
          <ul className="retro-badge-holders">
            {badge.holders.map(({ player, reason }) => (
              <li key={player.id}>
                <span className="retro-badge-holder">
                  <Avatar player={player} size="sm" />
                  <strong>{player.name}</strong>
                </span>
                {reason && <span className="retro-badge-reason muted">{reason}</span>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
