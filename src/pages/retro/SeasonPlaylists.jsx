// Season-long playlists, built once from every Season 2 song after the season ended.
// Songs a service doesn't carry are listed so nobody wonders where they went.
const SEASON_PLAYLISTS = {
  icon: 'record',
  label: 'Whole season',
  songCount: 251,
  services: [
    {
      key: 'spotify',
      name: 'Spotify',
      url: 'https://open.spotify.com/playlist/0O8E6l6QGxkuLY5MWyHHwZ',
      trackCount: 243,
      missing: [
        'Meditation — Idiot Flesh',
        'Man Kunto Maula — Saami brothers',
        'Crumbling Castle — King Gizzard and the Lizard Wizard',
        'Sha Ko Ko Jan — Nawab Najmi',
        "Comin' Round the Mountain — Funkadelic",
        'If You Hear Me Crying — Cindy Lee',
        'Afro-Cuban and Latin Grooves — Zag + Coco Maria',
        'Have one on me — Joanna Newsom',
      ],
    },
    {
      key: 'tidal',
      name: 'Tidal',
      url: 'https://tidal.com/playlist/c99847ed-c68f-4938-afed-65cdb00844f8',
      trackCount: 244,
      missing: [
        'Meditation — Idiot Flesh',
        'Honolulu Nights — Little Roy Wiggins',
        'Man Kunto Maula — Saami brothers',
        'Sha Ko Ko Jan — Nawab Najmi',
        "Comin' Round the Mountain — Funkadelic",
        'If You Hear Me Crying — Cindy Lee',
        'Afro-Cuban and Latin Grooves — Zag + Coco Maria',
      ],
    },
  ],
}

// Built the same way from the Goose eggs and Top songs lists, using the tracks the
// season playlists above had already matched.
export const GOOSE_EGG_PLAYLISTS = {
  icon: 'egg',
  label: 'Goose eggs',
  songCount: 19,
  services: [
    {
      key: 'spotify',
      name: 'Spotify',
      url: 'https://open.spotify.com/playlist/6dTm94wsXh3mDLDdhWPBEN',
      trackCount: 18,
      missing: ['Have one on me — Joanna Newsom'],
    },
    {
      key: 'tidal',
      name: 'Tidal',
      url: 'https://tidal.com/playlist/393acd89-1577-4f0c-ae50-68a044654b86',
      trackCount: 18,
      missing: ['Honolulu Nights — Little Roy Wiggins'],
    },
  ],
}

export const TOP_SONG_PLAYLISTS = {
  icon: 'star',
  label: 'Top songs',
  songCount: 50,
  services: [
    {
      key: 'spotify',
      name: 'Spotify',
      url: 'https://open.spotify.com/playlist/28QpjDFQhvRVgdDTkfgSp3',
      trackCount: 45,
      missing: [
        'Crumbling Castle — King Gizzard and the Lizard Wizard',
        'Meditation — Idiot Flesh',
        'Afro-Cuban and Latin Grooves — Zag + Coco Maria',
        'Man Kunto Maula — Saami brothers',
        'Sha Ko Ko Jan — Nawab Najmi',
      ],
    },
    {
      key: 'tidal',
      name: 'Tidal',
      url: 'https://tidal.com/playlist/6050818d-a4ef-4422-b0ee-0c8980e17f4a',
      trackCount: 46,
      missing: [
        'Meditation — Idiot Flesh',
        'Afro-Cuban and Latin Grooves — Zag + Coco Maria',
        'Man Kunto Maula — Saami brothers',
        'Sha Ko Ko Jan — Nawab Najmi',
      ],
    },
  ],
}

// One icon per playlist, so the season, goose egg and top song buttons are easy to tell apart.
function PlaylistIcon({ kind }) {
  if (kind === 'egg') {
    return (
      <svg className="season-playlist-icon is-egg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 2.5c-4 0-7.5 6.4-7.5 11.3 0 4.4 3.3 7.7 7.5 7.7s7.5-3.3 7.5-7.7C19.5 8.9 16 2.5 12 2.5z" />
        <ellipse className="season-playlist-icon-shine" cx="9.4" cy="9.6" rx="1.6" ry="2.6" transform="rotate(-20 9.4 9.6)" />
      </svg>
    )
  }
  if (kind === 'star') {
    return (
      <svg className="season-playlist-icon is-star" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />
      </svg>
    )
  }
  return (
    <svg className="season-playlist-icon is-record" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="10" />
      <circle className="season-playlist-icon-groove" cx="12" cy="12" r="7" />
      <circle className="season-playlist-icon-label" cx="12" cy="12" r="3.4" />
      <circle className="season-playlist-icon-hole" cx="12" cy="12" r="1" />
    </svg>
  )
}

export default function SeasonPlaylists({ playlists = SEASON_PLAYLISTS }) {
  const { songCount, services, icon, label } = playlists
  if (services.length === 0) return <p className="muted">Playlists coming soon.</p>

  return (
    <div className="season-playlists">
      <div className="season-playlists-buttons">
        {services.map(service => (
          <a
            key={service.key}
            className={`season-playlist-link is-${service.key}`}
            href={service.url}
            target="_blank"
            rel="noreferrer"
          >
            <PlaylistIcon kind={icon} />
            <span className="season-playlist-text">
              <strong>Listen on {service.name}</strong>
              <span>{label} · {service.trackCount} of {songCount} songs</span>
            </span>
          </a>
        ))}
      </div>

      {services.some(service => service.missing.length > 0) && (
        <details className="season-playlists-missing">
          <summary>Songs that couldn’t be found</summary>
          {services.filter(service => service.missing.length > 0).map(service => (
            <div key={service.key}>
              <h3>Not on {service.name} ({service.missing.length})</h3>
              <ul>
                {service.missing.map(song => <li key={song}>{song}</li>)}
              </ul>
            </div>
          ))}
        </details>
      )}
    </div>
  )
}
