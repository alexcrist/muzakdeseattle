import { useMemo } from 'react'
import Avatar from '../../components/Avatar.jsx'
import { BEST_COMMENT_MIN_LIKES, buildBestComments } from '../../lib/retro.js'

export default function BestComments({ data, settings }) {
  const model = useMemo(() => buildBestComments(data, settings), [data, settings])
  const { comments } = model

  if (comments.length === 0) return <p className="muted">No comment has {BEST_COMMENT_MIN_LIKES} likes yet.</p>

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
        {comments.map((comment, index) => {
          const note = comment.song?.submitter_note?.trim()
          return (
            <li key={comment.id} className="best-comment">
              <div className="best-comment-context">
                <span className="best-comment-rank">#{index + 1}</span>
                <span>R{comment.round.number} · {comment.round.theme_name}</span>
              </div>

              {comment.song ? (
                <header className="best-comment-song">
                  <div className="best-comment-song-copy">
                    <h4>{comment.song.title}</h4>
                    <p className="appreciation-byline">
                      <strong>{comment.song.artist}</strong>
                      {comment.song.album && <span>from {comment.song.album}</span>}
                    </p>
                  </div>
                  {comment.songSubmitter && (
                    <span className="appreciation-submitter best-comment-submitter">
                      <Avatar player={comment.songSubmitter} size="xs" />
                      {comment.songSubmitter.name}
                    </span>
                  )}
                </header>
              ) : (
                <header className="best-comment-song">
                  <h4>Round thread</h4>
                </header>
              )}

              {note && <p className="note appreciation-note best-comment-note">“{note}”</p>}

              <div className="comments-list best-comment-thread">
                {comment.thread.map(item => (
                  <div key={item.id} className={`comment${item.isFeatured ? ' is-linked' : ''}`}>
                    {item.author && <Avatar player={item.author} size="xs" />}
                    <div>
                      <strong>{item.author?.name || 'Someone'}</strong>
                      {item.isOp && <span className="comment-op" title="Song submitter">OP</span>}
                      {item.likers.length > 0 && (
                        <span
                          className="comment-like is-liked best-comment-like"
                          aria-label={`${item.likers.length} like${item.likers.length === 1 ? '' : 's'}`}
                          title={`Liked by ${item.likers.map(player => player.name).join(', ')}`}
                        >
                          <span aria-hidden="true">♥</span>
                          <span>{item.likers.length}</span>
                        </span>
                      )}
                      {item.body && <p>{item.body}</p>}
                      {item.gif_url && (
                        <img
                          className="comment-gif"
                          src={item.gif_preview_url || item.gif_url}
                          alt={item.body ? `GIF attached to comment: ${item.body}` : 'GIF comment'}
                          decoding="async"
                          loading="lazy"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
