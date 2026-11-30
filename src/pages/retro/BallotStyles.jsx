import { useMemo } from 'react'
import { BALLOT_STYLES, buildBallotStyles } from '../../lib/retro.js'

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0)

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

  const mostAllIn = [...players].sort((a, b) => b.allIn - a.allIn)[0]
  const mostEven = [...players].sort((a, b) => b.spread / b.total - a.spread / a.total)[0]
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

      <ul className="gender-takeaways">
        <li>
          {pct(league.spread, league.total)}% of complete ballots spread the points evenly,{' '}
          {pct(league.split, league.total)}% split them, and only {league.allIn} ({pct(league.allIn, league.total)}%)
          went all in on one song.
        </li>
        {mostEven && (
          <li>
            Most even-handed: <strong>{mostEven.player.name}</strong>, who spread {mostEven.spread} of{' '}
            {mostEven.total} ballots.
          </li>
        )}
        {mostAllIn?.allIn > 0 && (
          <li>
            Boldest: {players.filter(row => row.allIn === mostAllIn.allIn).map(row => row.player.name).join(', ')} went
            all in {mostAllIn.allIn} {mostAllIn.allIn === 1 ? 'time' : 'times'}
            {players.filter(row => row.allIn === mostAllIn.allIn).length > 1 ? ' each' : ''}.
          </li>
        )}
      </ul>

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
              <li key={`${ballot.round.id}:${ballot.voter.id}`} className="song-row">
                <span className="song-row-main">
                  <strong>{ballot.voter.name}</strong>
                  <span className="muted"> → </span>
                  {ballot.song.title}
                </span>
                <span className="song-row-who">{ballot.recipients.map(player => player.name).join(' & ')}</span>
                <span className="song-row-round muted">R{ballot.round.number} · {ballot.round.theme_name}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <p className="vote-matrix-note muted">
        Only complete ballots count: ones that spent all {budget} points, not counting votes on your own song.
        {league.incomplete > 0 && ` ${league.incomplete} partial ${league.incomplete === 1 ? 'ballot was' : 'ballots were'} left out, as were rounds people skipped.`}
        {' '}Players are sorted from most concentrated to most spread out. Numbers in the bars are ballot counts.
      </p>
    </div>
  )
}
