import { useMemo, useState } from 'react'
import { buildCommentActivity } from '../../lib/retro.js'

const SORTS = [
  { key: 'comments', label: 'Comments left' },
  { key: 'likesGiven', label: 'Likes given' },
]

// One half of a back-to-back bar: the bar grows away from the names in the middle, and its
// number sits at the bar's outer tip, so every value clearly belongs to its own bar.
function Side({ value, max, tone, label, name }) {
  const ratio = max ? value / max : 0
  return (
    <span className={`activity-side is-${tone}`} title={`${name}: ${value} ${label}`}>
      <span className="activity-fill" style={{ width: `calc((100% - 2.6rem) * ${ratio})` }} />
      <span className="activity-value">{value}</span>
    </span>
  )
}

export default function CommentActivity({ data, settings }) {
  const [sort, setSort] = useState('comments')
  const rows = useMemo(() => {
    const list = buildCommentActivity(data, settings)
    return [...list].sort((a, b) => b[sort] - a[sort] || a.player.name.localeCompare(b.player.name))
  }, [data, settings, sort])

  if (rows.length === 0) return <p className="muted">No comments yet.</p>

  const maxComments = Math.max(...rows.map(row => row.comments))
  const maxLikes = Math.max(...rows.map(row => row.likesGiven))
  const totalComments = rows.reduce((sum, row) => sum + row.comments, 0)
  const totalLikes = rows.reduce((sum, row) => sum + row.likesGiven, 0)

  return (
    <div className="activity">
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
          {totalComments.toLocaleString()} comments · {totalLikes.toLocaleString()} likes
        </span>
      </div>

      <div className="activity-grid">
        <div className="activity-row activity-head" aria-hidden="true">
          <span className="activity-head-left">
            <i className="activity-swatch is-comments" /> Comments left
          </span>
          <span />
          <span className="activity-head-right">
            Likes given <i className="activity-swatch is-likes" />
          </span>
        </div>
        {rows.map(row => (
          <div key={row.player.id} className="activity-row">
            <Side value={row.comments} max={maxComments} tone="comments" label="comments left" name={row.player.name} />
            <span className="activity-name">{row.player.name}</span>
            <Side value={row.likesGiven} max={maxLikes} tone="likes" label="likes given" name={row.player.name} />
          </div>
        ))}
      </div>

      <table className="sr-only">
        <caption>Comments left and likes given by each player</caption>
        <thead>
          <tr><th scope="col">Player</th><th scope="col">Comments left</th><th scope="col">Likes given</th></tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.player.id}><th scope="row">{row.player.name}</th><td>{row.comments}</td><td>{row.likesGiven}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
