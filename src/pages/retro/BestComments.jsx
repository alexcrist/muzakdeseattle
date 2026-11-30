import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import { buildBestComments } from '../../lib/retro.js'

export default function BestComments({ data, settings }) {
  const model = useMemo(() => buildBestComments(data, settings), [data, settings])
  const { comments } = model

  if (comments.length === 0) return <p className="muted">No liked comments yet.</p>

  return (
    <div className="best-comments">
      <p className="best-comments-summary muted">
        {model.totalComments.toLocaleString()} comments, {model.totalLikes.toLocaleString()} likes.
        {model.mostLiked && <> Most liked: <strong>{model.mostLiked.player.name}</strong> ({model.mostLiked.count}).</>}
        {model.mostLikedPerComment && model.mostLikedPerComment.player.id !== model.mostLiked?.player.id && (
          <> Best hit rate: <strong>{model.mostLikedPerComment.player.name}</strong> ({model.mostLikedPerComment.rate.toFixed(1)} per comment).</>
        )}
        {model.mostGenerous && <> Most generous: <strong>{model.mostGenerous.player.name}</strong> ({model.mostGenerous.count} likes given).</>}
      </p>

      <ol className="best-comments-list">
        {comments.map((comment, index) => (
          <li key={comment.id}>
            <Link
              className="best-comment"
              to={comment.song ? `/rounds/${comment.round.id}#comment-${comment.id}` : `/rounds/${comment.round.id}`}
            >
            <span className="best-comment-rank">{index + 1}</span>
            <div className="best-comment-body">
              <div className="best-comment-head">
                <Avatar player={comment.author} size="xs" />
                <strong>{comment.author.name}</strong>
                <span className="muted best-comment-where">
                  {comment.song
                    ? <>on “{comment.song.title}”{comment.songSubmitter ? ` (${comment.songSubmitter.name})` : ''}</>
                    : 'in the round thread'}
                  {' · '}R{comment.round.number} {comment.round.theme_name}
                </span>
              </div>
              {comment.body && <p>{comment.body}</p>}
              {comment.gif_url && (
                <img
                  className="comment-gif best-comment-gif"
                  src={comment.gif_preview_url || comment.gif_url}
                  alt={comment.body ? `GIF attached to comment: ${comment.body}` : 'GIF comment'}
                  decoding="async"
                  loading="lazy"
                />
              )}
            </div>
            <span
              className="best-comment-likes"
              aria-label={`${comment.likers.length} likes`}
              title={`Liked by ${comment.likers.map(player => player.name).join(', ')}`}
            >
              <span aria-hidden="true">♥</span> {comment.likers.length}
            </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
