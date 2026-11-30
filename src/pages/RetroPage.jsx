import { useMemo } from 'react'
import { useSettings } from '../App.jsx'
import useRealtimeData from '../hooks/useRealtimeData.js'
import { EMPTY_RETRO_DATA, fetchRetroData, RETRO_REALTIME_TABLES } from '../lib/data.js'
import { downloadRetroZip, seasonRounds } from '../lib/retro.js'
import Badges from './retro/Badges.jsx'
import BallotStyles from './retro/BallotStyles.jsx'
import Bandwagon from './retro/Bandwagon.jsx'
import BestComments from './retro/BestComments.jsx'
import CommentActivity from './retro/CommentActivity.jsx'
import GenderVoting from './retro/GenderVoting.jsx'
import GooseEggs from './retro/GooseEggs.jsx'
import NoteImpact from './retro/NoteImpact.jsx'
import PartnerRemoval from './retro/PartnerRemoval.jsx'
import TopSongs from './retro/TopSongs.jsx'
import ScoreRace from './retro/ScoreRace.jsx'
import SeasonPlaylists from './retro/SeasonPlaylists.jsx'
import SideTogetherness from './retro/SideTogetherness.jsx'
import Speed from './retro/Speed.jsx'
import TasteMatch from './retro/TasteMatch.jsx'
import VoteMatrix from './retro/VoteMatrix.jsx'
import { UnrequitedLove, WinTrading } from './retro/VoteRelationships.jsx'

export default function RetroPage() {
  const { settings } = useSettings()
  const { data, loading } = useRealtimeData({
    cacheKey: 'retro-season-2',
    channelName: 'retro-season-2',
    fetcher: fetchRetroData,
    initialData: EMPTY_RETRO_DATA,
    tables: RETRO_REALTIME_TABLES,
  })
  const roundCount = useMemo(() => seasonRounds(data, settings).length, [data, settings])

  if (loading) {
    return (
      <main className="page">
        <p className="muted">Loading the season...</p>
      </main>
    )
  }

  return (
    <main className="page retro-page">
      <section className="page-header">
        <div>
          <h1>Season 2 retrospective</h1>
          <p>
            {roundCount} rounds, {data.songs.length} songs, {data.votes.length} votes, {data.comments.length} comments.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => downloadRetroZip(data, settings)}>
          Download all data (CSV)
        </button>
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Listen back</h2>
          <p className="muted">The whole season in one playlist.</p>
        </div>
        <SeasonPlaylists />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>The season race</h2>
          <p className="muted">Everyone’s running total, round by round.</p>
        </div>
        <ScoreRace data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Who shared a side</h2>
          <p className="muted">How many rounds each pair spent on the same side of the split.</p>
        </div>
        <SideTogetherness data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Who voted for who</h2>
          <p className="muted">Every point every player handed out, across the whole season.</p>
        </div>
        <VoteMatrix data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Closest taste match</h2>
          <p className="muted">Whose ballots looked most like yours?</p>
        </div>
        <TasteMatch data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Unrequited love</h2>
          <p className="muted">Who kept giving points to someone who didn’t give them back.</p>
        </div>
        <UnrequitedLove data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Win trading</h2>
          <p className="muted">Who kept voting for each other.</p>
        </div>
        <WinTrading data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Mainstream or maverick?</h2>
          <p className="muted">Ballots were blind, so who still ended up picking what everyone else liked, and who went their own way?</p>
        </div>
        <Bandwagon data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>How people vote</h2>
          <p className="muted">Spread the points evenly, split them, or go all in on one song?</p>
        </div>
        <BallotStyles data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Boys vs. girls</h2>
          <p className="muted">Did boys vote for boys and girls for girls?</p>
        </div>
        <GenderVoting data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>What if your partner sat out?</h2>
          <p className="muted">Where each half of a couple would have finished without their partner’s votes.</p>
        </div>
        <PartnerRemoval data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Does writing a note help?</h2>
          <p className="muted">Who writes song descriptions, how long they run, and how songs with and without one scored.</p>
        </div>
        <NoteImpact data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>On time or last minute?</h2>
          <p className="muted">How far into each window everyone handed in their song and their ballot. Each dot is a round; the outlined bar is their usual.</p>
        </div>
        <Speed data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Best comments</h2>
          <p className="muted">The most-liked comments of the season.</p>
        </div>
        <BestComments data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Chatterboxes and cheerleaders</h2>
          <p className="muted">How many comments everyone left, and how many likes they handed out.</p>
        </div>
        <CommentActivity data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Badges</h2>
          <p className="muted">Every badge in the game, and who ended the season holding it.</p>
        </div>
        <Badges data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Goose eggs</h2>
          <p className="muted">Every song that finished its round on zero points.</p>
        </div>
        <GooseEggs data={data} settings={settings} />
      </section>

      <section className="card retro-section">
        <div className="retro-section-heading">
          <h2>Top songs</h2>
          <p className="muted">The season’s biggest scorers.</p>
        </div>
        <TopSongs data={data} settings={settings} />
      </section>
    </main>
  )
}
