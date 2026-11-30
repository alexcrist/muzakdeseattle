// Season-long playlists, built once from every Season 2 song after the season ended.
// Songs a service doesn't carry are listed so nobody wonders where they went.
const SEASON_PLAYLISTS = {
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

export default function SeasonPlaylists() {
  const { songCount, services } = SEASON_PLAYLISTS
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
            <strong>Listen on {service.name}</strong>
            <span>{service.trackCount} of {songCount} songs</span>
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

      <p className="vote-matrix-note muted">
        Every song from the season, round by round in the order they were submitted. Each one was matched by title and
        artist, the same way the weekly playlists are built. Songs submitted twice appear once.
      </p>
    </div>
  )
}
