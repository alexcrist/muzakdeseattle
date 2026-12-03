import { useMemo, useState } from 'react'
import { buildCommentActivity } from '../../lib/retro.js'

// A likes-per-comment rate on a handful of comments is mostly luck, so players under this
// many comments show their likes received but sit out the rate ranking.
const MIN_COMMENTS_FOR_RATE = 5

const SORTS = [
  { key: 'rate', label: 'Likes per comment' },
  { key: 'likesReceived', label: 'Likes received' },
]

const rateText = value => value.toFixed(1)

export default function CommentReception({ data, settings }) {
  const [sort, setSort] = useState('rate')
  const all = useMemo(() => buildCommentActivity(data, settings)
    .filter(row => row.comments > 0)
    .map(row => ({
      ...row,
      // No likes is a rate of zero however few comments it covers, so it still gets a dot.
      rate: row.comments >= MIN_COMMENTS_FOR_RATE || row.likesReceived === 0 ? row.likesReceived / row.comments : null,
    })), [data, settings])

  const rows = useMemo(() => [...all].sort((a, b) => {
    if (sort === 'rate') {
      if ((a.rate == null) !== (b.rate == null)) return a.rate == null ? 1 : -1
      return (b.rate ?? 0) - (a.rate ?? 0) || b.likesReceived - a.likesReceived || a.player.name.localeCompare(b.player.name)
    }
    return b.likesReceived - a.likesReceived || (b.rate ?? 0) - (a.rate ?? 0) || a.player.name.localeCompare(b.player.name)
  }), [all, sort])

  if (rows.length === 0) return <p className="muted">No comments yet.</p>

  const maxLikes = Math.max(1, ...rows.map(row => row.likesReceived))
  const maxRate = Math.max(0.1, ...rows.map(row => row.rate ?? 0))
  const totalLikes = rows.reduce((sum, row) => sum + row.likesReceived, 0)
  const totalComments = rows.reduce((sum, row) => sum + row.comments, 0)

  return (
    <div className="activity reception">
      <div className="vote-matrix-toolbar">
        <div className="vote-matrix-toggle" role="group" aria-label="Sort by">
          {SORTS.map(option => (
            <button
              type="button"
              key={option.key}
              className={sort === option.key ? 'active' : ''}
              aria-pressed={sort === option.key}
              onClick={() => setSort(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className="muted activity-totals">
          League average: {rateText(totalComments ? totalLikes / totalComments : 0)} likes per comment
        </span>
      </div>

      <div className="activity-grid">
        <div className="reception-row activity-head" aria-hidden="true">
          <span />
          <span>Likes received</span>
          <span>Likes per comment</span>
        </div>
        {rows.map(row => (
          <div key={row.player.id} className="reception-row">
            <span className="reception-name">{row.player.name}</span>
            <span className="activity-side is-likes" title={`${row.player.name}: ${row.likesReceived} likes on ${row.comments} comments`}>
              <span className="activity-fill" style={{ width: `calc((100% - 2.6rem) * ${row.likesReceived / maxLikes})` }} />
              <span className="activity-value">{row.likesReceived}</span>
            </span>
            {row.rate == null ? (
              <span className="reception-rate is-unranked" title={`Only ${row.comments} comments, too few to rank`}>
                only {row.comments} {row.comments === 1 ? 'comment' : 'comments'}
              </span>
            ) : (
              <span className="reception-rate" title={`${row.player.name}: ${rateText(row.rate)} likes per comment over ${row.comments} comments`}>
                <span className="reception-stem" style={{ width: `calc((100% - 3.2rem) * ${row.rate / maxRate})` }} />
                <span className="reception-dot" />
                <span className="activity-value">{rateText(row.rate)}</span>
              </span>
            )}
          </div>
        ))}
      </div>

      <table className="sr-only">
        <caption>Likes received and likes per comment by each player</caption>
        <thead>
          <tr><th scope="col">Player</th><th scope="col">Comments</th><th scope="col">Likes received</th><th scope="col">Likes per comment</th></tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.player.id}>
              <th scope="row">{row.player.name}</th>
              <td>{row.comments}</td>
              <td>{row.likesReceived}</td>
              <td>{row.rate == null ? 'Too few comments' : rateText(row.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
