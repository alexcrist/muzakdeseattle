import { useSettings } from '../App.jsx'
import useRealtimeData from '../hooks/useRealtimeData.js'
import { EMPTY_RETRO_DATA, fetchRetroData, RETRO_REALTIME_TABLES } from '../lib/data.js'
import { downloadRetroZip } from '../lib/retro.js'
import Badges from './retro/Badges.jsx'
import BallotStyles from './retro/BallotStyles.jsx'
import Bandwagon from './retro/Bandwagon.jsx'
import BestComments from './retro/BestComments.jsx'
import ClaresEars from './retro/ClaresEars.jsx'
import CommentActivity from './retro/CommentActivity.jsx'
import CommentReception from './retro/CommentReception.jsx'
import GenderVoting from './retro/GenderVoting.jsx'
import GooseEggs from './retro/GooseEggs.jsx'
import NoteImpact from './retro/NoteImpact.jsx'
import PartnerRemoval from './retro/PartnerRemoval.jsx'
import TopSongs from './retro/TopSongs.jsx'
import ScoreRace from './retro/ScoreRace.jsx'
import SeasonPlaylists from './retro/SeasonPlaylists.jsx'
import SideTogetherness from './retro/SideTogetherness.jsx'
import SeasonTotals from './retro/SeasonTotals.jsx'
import Speed from './retro/Speed.jsx'
import Superlatives from './retro/Superlatives.jsx'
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
        </div>
        <button type="button" className="btn btn-primary" onClick={() => downloadRetroZip(data, settings)}>
          Download all data (CSV)
        </button>
      </section>

      <RetroGroup eyebrow="Part 1" title="The season">
        <RetroCard title="By the numbers" blurb="All the time and care everyone put into this season.">
          <SeasonTotals data={data} settings={settings} />
        </RetroCard>
        <RetroCard title="Listen back" blurb="The whole season in one playlist.">
          <SeasonPlaylists />
        </RetroCard>
        <RetroCard title="The season race" blurb="Everyone’s running total, round by round.">
          <ScoreRace data={data} settings={settings} />
        </RetroCard>
        <RetroCard title="Badges" blurb="Who ended the season holding the best badges.">
          <Badges data={data} settings={settings} />
        </RetroCard>
      </RetroGroup>

      <RetroGroup eyebrow="Part 2" title="Like minds">
        <RetroCard title="Who shared a side" blurb="How many rounds each pair spent on the same side of the split.">
          <SideTogetherness data={data} settings={settings} />
        </RetroCard>
        <RetroCard title="Closest taste match" blurb="Whose ballots looked most like yours?">
          <TasteMatch data={data} settings={settings} />
        </RetroCard>
        <RetroCard title="Farthest taste match" blurb="Whose ballots looked least like yours?">
          <TasteMatch data={data} settings={settings} mode="farthest" />
        </RetroCard>
      </RetroGroup>

      <RetroGroup eyebrow="Part 3" title="Alliances">
        <RetroCard title="Win trading" blurb="Who kept voting for each other.">
          <WinTrading data={data} settings={settings} />
        </RetroCard>
        <RetroCard title="Unrequited love" blurb="Who kept giving points to someone who didn’t give them back.">
          <UnrequitedLove data={data} settings={settings} />
        </RetroCard>
        <RetroCard
          title="i bared my soul and it made clare’s ears bleed"
          blurb="The fewest points from clare, per round your song was on her ballot."
        >
          <ClaresEars data={data} settings={settings} />
        </RetroCard>
        <RetroCard
          title="What if your partner sat out?"
          blurb="Where each half of a couple would have finished without their partner’s votes."
        >
          <PartnerRemoval data={data} settings={settings} />
        </RetroCard>
      </RetroGroup>

      <RetroGroup eyebrow="Part 4" title="How people voted">
        <RetroCard title="How people vote" blurb="Spread the points evenly, split them, or go all in on one song?">
          <BallotStyles data={data} settings={settings} />
        </RetroCard>
        <RetroCard
          title="Mainstream or maverick?"
          blurb="Ballots were blind, so who still ended up picking what everyone else liked, and who went their own way?"
        >
          <Bandwagon data={data} settings={settings} />
        </RetroCard>
        <RetroCard
          title="On time or last minute?"
          blurb="When everyone usually handed in their song and their ballot. The dot is their usual time; the bar covers most of their rounds."
        >
          <Speed data={data} settings={settings} />
        </RetroCard>
        <RetroCard title="Boys vs. girls" blurb="Did boys vote for boys and girls for girls?">
          <GenderVoting data={data} settings={settings} />
        </RetroCard>
      </RetroGroup>

      <RetroGroup eyebrow="Part 5" title="Notes and comments">
        <RetroCard
          title="Does writing a note help?"
          blurb="Who writes song descriptions, how long they run, and how songs with and without one scored."
        >
          <NoteImpact data={data} settings={settings} />
        </RetroCard>
        <RetroCard
          title="Chatterboxes and cheerleaders"
          blurb="How many comments everyone left, and how many likes they handed out."
        >
          <CommentActivity data={data} settings={settings} />
        </RetroCard>
        <RetroCard
          title="Crowd pleasers"
          blurb="Whose comments got the most love: total likes, and likes per comment."
        >
          <CommentReception data={data} settings={settings} />
        </RetroCard>
        <RetroCard title="Best comments" blurb="The most-liked comments of the season.">
          <BestComments data={data} settings={settings} />
        </RetroCard>
      </RetroGroup>

      <RetroGroup eyebrow="Part 6" title="Highs and lows">
        <RetroCard title="Top songs" blurb="The season’s biggest scorers.">
          <TopSongs data={data} settings={settings} />
        </RetroCard>
        <RetroCard title="Goose eggs" blurb="Every song that finished its round on zero points.">
          <GooseEggs data={data} settings={settings} />
        </RetroCard>
      </RetroGroup>

      <RetroGroup eyebrow="Part 7" title="Superlatives">
        <RetroCard title="Superlatives" blurb="One award for everyone.">
          <Superlatives data={data} />
        </RetroCard>
      </RetroGroup>

      <RetroGroup eyebrow="Part 8" title="The raw data">
        <RetroCard title="Every point, player to player" blurb="Every point every player handed out, across the whole season.">
          <VoteMatrix data={data} settings={settings} />
        </RetroCard>
      </RetroGroup>
    </main>
  )
}

function RetroGroup({ eyebrow, title, children }) {
  return (
    <section className="retro-group">
      <header className="retro-group-header">
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </header>
      {children}
    </section>
  )
}

function RetroCard({ title, blurb, children }) {
  return (
    <section className="card retro-section">
      <div className="retro-section-heading">
        <h3>{title}</h3>
        <p className="muted">{blurb}</p>
      </div>
      {children}
    </section>
  )
}
