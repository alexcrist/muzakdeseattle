import Avatar from '../../components/Avatar.jsx'

// One award per player, written once the season was over. The numbers come from the other
// cards on this page (standings, taste match, speed, comments, badges), checked by hand.
// Keyed by player id so renames don't break them.
const SUPERLATIVES = [
  {
    id: 'dc89dada-b3bb-490a-9ccc-424216eccaf7', // DJ Sync Button
    title: 'Season 2 champion',
    reason: 'Finished first with 60 points, and put 8 songs on the top songs list, more than anyone.',
    isWinner: true,
  },
  {
    id: '0afec89d-b91d-478a-8c97-691069db5fec', // KY
    title: 'i bared my soul and it made clare’s ears bleed',
    reason: 'Got the fewest points from clare of anyone, per round on her ballot.',
  },
  {
    id: '8a5affc6-8f38-4005-9e55-c01a80daf8c0', // Dan-side Out
    title: 'The one perfect song',
    reason: 'Crumbling Castle scored 9, the only diamond of the season. Also wrote the most words in song notes.',
  },
  {
    id: 'f890dbf8-e839-4631-ab5f-d75b3c8ba6b4', // cfare
    title: 'Early bird, last word',
    reason: 'In earlier than anyone, never once late, and left the most comments of the season (79).',
  },
  {
    id: '12bbb58f-80bd-4bbb-b820-777904fccda1', // Luzak
    title: 'Crowd pleaser',
    reason: 'Collected the most comment likes of the season (49).',
  },
  {
    id: '87ab5ba2-f838-4ba8-98c3-e06b069057f6', // YASMiNE H
    title: 'Head cheerleader',
    reason: 'Handed out the most comment likes of the season (57).',
  },
  {
    id: 'a6812045-9482-4e78-b2aa-74579558accf', // mal
    title: 'Quote of the season',
    reason: 'Wrote 2 of the season’s best comments, more than anyone.',
  },
  {
    id: '78edaa63-9d58-4dab-af03-6f3740b7595a', // Zach Flink
    title: 'The diplomat',
    reason: 'Spread the points evenly on 15 of 16 ballots, and never missed a deadline.',
  },
  {
    id: 'fac0cfce-60c0-4a96-9bca-6d5598baf335', // hal
    title: 'Old reliable',
    reason: 'Never late, and the smallest gap between best and worst song of anyone. Every song landed.',
  },
  {
    id: 'dc711fa6-8c25-44fe-9c64-ca814796cc29', // Jules
    title: 'Golden ear',
    reason: 'Most consistently backed the songs everyone else ended up loving.',
  },
  {
    id: '9e88c9e0-2edf-46de-865d-b8f939457d36', // al
    title: 'Voice of the people',
    reason: 'The most mainstream ballots in the league: al’s points landed where everyone else’s did.',
  },
  {
    id: 'ac91afc3-0172-4650-ac5d-7bc1f0d7c145', // Zach tWo
    title: 'Crate digger',
    reason: 'Gave the most support to the songs the rest of their pool overlooked.',
  },
  {
    id: '606e77a3-cf2d-433d-b04a-f6f343984546', // David Michael Wicks I
    title: 'Ahead of the curve',
    reason: 'Taste that runs far beneath the mainstream. Someday the rest of us will catch up.',
  },
  {
    id: 'a9a29aee-c099-464e-96eb-a4620a15bbc0', // Yasmama
    title: 'Cult classic',
    reason: 'Won the most devoted repeat support from a small circle of fans.',
  },
  {
    id: '5fd8dc75-c873-446e-b57d-af455630b9fb', // han
    title: 'Hopeless romantic',
    reason: 'Gave al a point a round on average and got almost nothing back: the league’s biggest unrequited love.',
  },
  {
    id: '657b484f-552c-4903-94aa-07fe754f8a05', // cohjoh
    title: 'Opposites attract',
    reason: 'The least alike taste in the league was with DJ Sync Button (5%), and cohjoh kept voting for DJ anyway.',
  },
]

export default function Superlatives({ data }) {
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const awards = SUPERLATIVES.filter(award => playerById.has(award.id))

  if (awards.length === 0) return <p className="muted">No superlatives yet.</p>

  return (
    <ul className="retro-badges superlatives">
      {awards.map(award => {
        const player = playerById.get(award.id)
        return (
          <li key={award.id} className={`retro-badge superlative ${award.isWinner ? 'is-winner' : ''}`}>
            <span className="superlative-title">{award.title}</span>
            <span className="retro-badge-holder">
              <Avatar player={player} size="sm" />
              <strong>{player.name}</strong>
            </span>
            <span className="retro-badge-reason muted">{award.reason}</span>
          </li>
        )
      })}
    </ul>
  )
}
