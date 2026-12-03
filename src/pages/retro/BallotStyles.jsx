import { useMemo } from 'react'
import { BALLOT_STYLES, buildBallotStyles } from '../../lib/retro.js'

function StyleBar({ row, label }) {
  return (
    <div
      className="ballot-bar"
      role="img"
      aria-label={`${label}: ${BALLOT_STYLES.map(style => `${row[style.key]} ${style.short.toLowerCase()}`).join(', ')}`}
    >
      {BALLOT_STYLES.map(style => row[style.key] > 0 && (
        <span
          key={style.key}
          className={`ballot-seg is-${style.key}`}
          style={{ flexGrow: row[style.key] }}
          title={`${style.label}: ${row[style.key]} of ${row.total} ballots`}
        >
          {row[style.key] / row.total >= 0.09 ? row[style.key] : ''}
        </span>
      ))}
    </div>
  )
}

export default function BallotStyles({ data, settings }) {
  const result = useMemo(() => buildBallotStyles(data, settings), [data, settings])
  const { league, players, budget, allInBallots } = result

  if (league.total === 0) return <p className="muted">No complete ballots yet.</p>

  const evenExample = Array.from({ length: budget }, () => 1).join('/')

  return (
    <div className="ballot-styles">
      <div className="gender-legend" aria-hidden="true">
        {BALLOT_STYLES.map(style => (
          <span key={style.key}>
            <i className={`ballot-swatch is-${style.key}`} />
            {style.label}
            <span className="muted">
              {style.key === 'spread' ? ` (${evenExample})` : style.key === 'allIn' ? ` (${budget})` : budget === 3 ? ' (2/1)' : ''}
            </span>
          </span>
        ))}
      </div>

      <div className="ballot-league">
        <div className="ballot-league-label">
          <strong>Whole league</strong>
          <span className="muted">{league.total} ballots</span>
        </div>
        <StyleBar row={league} label="Whole league" />
      </div>

      <ol className="ballot-players">
        {players.map(row => (
          <li key={row.player.id} className="ballot-player">
            <span className="ballot-player-name">{row.player.name}</span>
            <StyleBar row={row} label={row.player.name} />
            <span className="ballot-player-count muted">{row.total}</span>
          </li>
        ))}
      </ol>

      {allInBallots.length > 0 && (
        <div className="ballot-all-in">
          <h3>Every all-in ballot</h3>
          <ol className="song-rows">
            {allInBallots.map(ballot => (
              <li key={`${ballot.round.id}:${ballot.voter.id}`} className="song-row all-in-row">
                <span className="all-in-voter">
                  <span className="ballot-voter" title="Voter">{ballot.voter.name}</span>
                  <span className="muted">put all {budget} on</span>
                </span>
                <span className="song-row-main">
                  <strong>“{ballot.song.title}”</strong>
                  <span className="all-in-submitter"> by {ballot.recipients.map(player => player.name).join(' & ')}</span>
                </span>
                <span className="song-row-round muted">R{ballot.round.number} · {ballot.round.theme_name}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
