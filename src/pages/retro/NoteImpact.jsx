import { useMemo } from 'react'
import { buildNoteHabits, buildNoteImpact } from '../../lib/retro.js'

const versus = relative => {
  if (relative === null) return '—'
  const diff = Math.round((relative - 1) * 100)
  return diff === 0 ? 'average' : `${diff > 0 ? '+' : '−'}${Math.abs(diff)}%`
}

export default function NoteImpact({ data, settings }) {
  const model = useMemo(() => buildNoteImpact(data, settings), [data, settings])
  const habits = useMemo(() => buildNoteHabits(data, settings), [data, settings])
  const maxWords = Math.max(0, ...habits.map(row => row.wordsPerSong))
  const { buckets, withNote, withoutNote, correlation } = model

  if (model.totalSongs === 0) return <p className="muted">No scored songs yet.</p>

  const shown = buckets.filter(bucket => bucket.count > 0)
  const max = Math.max(1.2, ...shown.map(bucket => bucket.relative))
  const strength = correlation === null ? null
    : Math.abs(correlation) < 0.1 ? 'basically no' : Math.abs(correlation) < 0.3 ? 'a weak' : 'a real'

  return (
    <div className="note-impact">
      <ul className="gender-takeaways">
        <li>
          Songs with a note scored <strong>{versus(withNote.relative)}</strong> against their round’s average
          ({withNote.count} songs); songs without scored <strong>{versus(withoutNote.relative)}</strong> ({withoutNote.count}).
        </li>
        {strength && (
          <li>
            Among songs with a note, length had {strength} link to score
            {Math.abs(correlation) >= 0.1 ? (correlation > 0 ? ' (longer did better)' : ' (shorter did better)') : ''}.
          </li>
        )}
      </ul>

      <div className="note-buckets">
        {shown.map(bucket => (
          <div key={bucket.key} className="note-bucket">
            <span className="note-bucket-label">
              <strong>{bucket.label}</strong>
              <span className="muted">{bucket.count} songs</span>
            </span>
            <span className="note-bucket-track">
              <span className="note-bucket-average" style={{ left: `${(1 / max) * 100}%` }} />
              <span
                className={`note-bucket-fill ${bucket.relative >= 1 ? 'is-up' : 'is-down'}`}
                style={{ width: `${(bucket.relative / max) * 100}%` }}
              />
            </span>
            <span className="note-bucket-value">{versus(bucket.relative)}</span>
          </div>
        ))}
      </div>

      {habits.length > 0 && (
        <div className="note-habits">
          <h3>Average words per song</h3>
          <ol className="note-habit-list">
            {habits.map(row => (
              <li key={row.player.id} className="note-habit">
                <span className="note-habit-name">{row.player.name}</span>
                <span className="note-habit-track">
                  <span className="note-habit-fill" style={{ width: `${maxWords ? (row.wordsPerSong / maxWords) * 100 : 0}%` }} />
                </span>
                <span className="note-habit-value">{Math.round(row.wordsPerSong)}</span>
                <span className="note-habit-summary muted">
                  {row.withNote === 0 ? 'never wrote one' : `notes on ${row.withNote} of ${row.songs.length}`}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

    </div>
  )
}
