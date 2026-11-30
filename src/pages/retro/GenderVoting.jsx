import { useMemo, useState } from 'react'
import { buildGenderVoting } from '../../lib/retro.js'

const LABELS = { boys: 'Boys', girls: 'Girls' }
const pct = value => `${Math.round(value * 100)}%`
const pts = value => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${Math.abs(Math.round(value * 100))} pts`

// Below this the gap is a rounding error over a season of ballots.
const NEUTRAL_BAND = 0.02

function leanLabel(lean) {
  const size = Math.abs(Math.round(lean * 100))
  if (size === 0) return 'even'
  return `${size} pts ${lean > 0 ? 'girls' : 'boys'}`
}

function leanSentence(gender, group) {
  const diff = group.boysShare - group.expectedBoysShare
  if (Math.abs(diff) < NEUTRAL_BAND) return `${LABELS[gender]} voted almost exactly as if gender didn’t matter.`
  const toward = diff > 0 ? 'boys' : 'girls'
  const extra = Math.abs(group.toBoys - group.expectedToBoys)
  return `${LABELS[gender]} leaned toward ${toward}: ${pct(diff > 0 ? group.boysShare : 1 - group.boysShare)} of their points vs ${pct(diff > 0 ? group.expectedBoysShare : 1 - group.expectedBoysShare)} expected, about ${Math.round(extra)} extra points over the season.`
}

function SplitBar({ gender, group, voterCount }) {
  const diff = group.boysShare - group.expectedBoysShare
  return (
    <div className="gender-split-row">
      <div className="gender-split-label">
        <strong>{LABELS[gender]}’ ballots</strong>
        <span className="muted">{voterCount} voters · {group.points} pts</span>
      </div>
      <div className="gender-split-track">
        <div className="gender-expected-row" aria-hidden="true">
          <span className="gender-expected-label" style={{ left: `${group.expectedBoysShare * 100}%` }}>
            gender-blind {pct(group.expectedBoysShare)}
          </span>
        </div>
        <div
          className="gender-split-bar"
          role="img"
          aria-label={`${LABELS[gender]} gave ${pct(group.boysShare)} of points to boys and ${pct(1 - group.boysShare)} to girls. Gender-blind expectation: ${pct(group.expectedBoysShare)} to boys.`}
        >
          <span className="gender-seg is-boys" style={{ flexBasis: `${group.boysShare * 100}%` }} />
          <span className="gender-seg is-girls" style={{ flexBasis: `${(1 - group.boysShare) * 100}%` }} />
          <span className="gender-expected-mark" style={{ left: `${group.expectedBoysShare * 100}%` }} />
        </div>
        <div className="gender-split-values">
          <span>{pct(group.boysShare)} to boys</span>
          <span>{pct(1 - group.boysShare)} to girls</span>
        </div>
      </div>
      <div className={`gender-split-verdict ${Math.abs(diff) < NEUTRAL_BAND ? 'is-neutral' : ''}`}>
        {Math.abs(diff) < NEUTRAL_BAND ? 'On expectation' : `${pts(Math.abs(diff))} to ${diff > 0 ? 'boys' : 'girls'}`}
      </div>
    </div>
  )
}

export default function GenderVoting({ data, settings }) {
  const result = useMemo(() => buildGenderVoting(data, settings), [data, settings])
  const [hoverId, setHoverId] = useState(null)
  const { groups, players, counts } = result

  if (players.length === 0) return <p className="muted">No votes yet.</p>

  const extent = Math.max(0.1, Math.ceil(Math.max(...players.map(row => Math.abs(row.lean))) * 20) / 20)
  const position = value => 50 + (value / extent) * 50

  return (
    <div className="gender-voting">
      <div className="gender-legend" aria-hidden="true">
        <span><i className="gender-swatch is-boys" />Boys’ songs</span>
        <span><i className="gender-swatch is-girls" />Girls’ songs</span>
        <span><i className="gender-swatch is-expected" />If nobody cared about gender</span>
      </div>

      <div className="gender-split">
        <SplitBar gender="boys" group={groups.boys} voterCount={counts.boys} />
        <SplitBar gender="girls" group={groups.girls} voterCount={counts.girls} />
      </div>

      <ul className="gender-takeaways">
        <li>{leanSentence('boys', groups.boys)}</li>
        <li>{leanSentence('girls', groups.girls)}</li>
      </ul>

      <div className="gender-lean">
        <div className="gender-lean-heading">
          <h3>Who leans toward boys, and who toward girls?</h3>
          <p className="muted">
            How far each player’s points tilted toward boys’ or girls’ songs, compared with what their pools would predict.
          </p>
        </div>
        <div className="gender-lean-axis" aria-hidden="true">
          <span />
          <div className="gender-lean-axis-labels">
            <span>← toward boys</span>
            <span>toward girls →</span>
          </div>
          <span />
        </div>
        <ol className="gender-lean-list">
          {players.map(row => {
            const left = Math.min(position(0), position(row.lean))
            const width = Math.abs(position(row.lean) - position(0))
            return (
              <li
                key={row.player.id}
                className={`gender-lean-row ${hoverId === row.player.id ? 'is-hover' : ''}`}
                onMouseEnter={() => setHoverId(row.player.id)}
                onMouseLeave={() => setHoverId(null)}
              >
                <span className="gender-lean-name">
                  <i className={`gender-swatch is-${row.gender}`} aria-hidden="true" />
                  {row.player.name}
                </span>
                <span className="gender-lean-plot" aria-hidden="true">
                  <span className="gender-lean-zero" />
                  <span className={`gender-lean-stem is-${row.gender}`} style={{ left: `${left}%`, width: `${width}%` }} />
                  <span className={`gender-lean-dot is-${row.gender}`} style={{ left: `${position(row.lean)}%` }} />
                </span>
                <span className="gender-lean-value">
                  <strong>{leanLabel(row.lean)}</strong>
                  <span className="muted">
                    {pct(1 - row.boysShare)} to girls vs {pct(1 - row.expectedBoysShare)} · {row.points} pts
                  </span>
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      <p className="vote-matrix-note muted">
        “Gender-blind” spreads each ballot in proportion to the boys’ and girls’ songs in that voter’s pool that round
        (their side, minus their own song), so it accounts for there being more girls and for the side splits.
        With about {Math.round((groups.boys.points + groups.girls.points) / 10) * 10} points in all, a few points either way is noise.
      </p>
    </div>
  )
}
