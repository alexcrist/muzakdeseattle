import { groupLabel, sidesForRound } from './groups.js'
import { buildFairScores, buildLeaderboard, buildSongEntries, groupMembership, rankEntries } from './scoring.js'
import { addDays, getRoundWeekStart, getScoredRoundIds, pacificDateTimeToUtc, sortedRounds } from './schedule.js'
import { AWARDS, buildPlayerAwards } from './playerAwards.js'
import { createZip } from './zip.js'

// Season rounds are the queued rounds that actually collected songs.
export function seasonRounds(data, settings) {
  const roundIdsWithSongs = new Set(data.songs.map(song => song.round_id))
  return sortedRounds(data.rounds)
    .map((round, index) => ({ ...round, week_start_date: getRoundWeekStart(settings, round, index) }))
    .filter(round => roundIdsWithSongs.has(round.id))
}

// Season totals for the "By the numbers" panel.
export function buildSeasonTotals(data, settings) {
  const rounds = seasonRounds(data, settings)
  const roundIds = new Set(rounds.map(round => round.id))
  const votes = data.votes.filter(vote => roundIds.has(vote.round_id) && Number(vote.points) > 0)
  return {
    rounds: rounds.length,
    songs: data.songs.filter(song => roundIds.has(song.round_id)).length,
    points: votes.reduce((sum, vote) => sum + Number(vote.points), 0),
    comments: data.comments.filter(comment => roundIds.has(comment.round_id)).length,
  }
}

// A vote only counts when the voter did not submit the song, or any song merged with it.
function countedVoteChecker(data) {
  const songById = new Map(data.songs.map(song => [song.id, song]))
  const { songToGroup, groupToSongs } = groupMembership(data.groupSongs)
  return vote => {
    const song = songById.get(vote.song_id)
    if (!song) return false
    const groupId = songToGroup[song.id]
    const submitterIds = groupId
      ? (groupToSongs[groupId] || []).map(id => songById.get(id)?.player_id)
      : [song.player_id]
    return !submitterIds.includes(vote.voter_player_id)
  }
}

export function buildVoteMatrix(data, settings) {
  const rounds = seasonRounds(data, settings)
  const roundIds = new Set(rounds.map(round => round.id))
  const songById = new Map(data.songs.map(song => [song.id, song]))
  const isCounted = countedVoteChecker(data)
  const votes = data.votes.filter(vote => roundIds.has(vote.round_id) && isCounted(vote))

  const participantIds = new Set()
  data.songs.forEach(song => roundIds.has(song.round_id) && participantIds.add(song.player_id))
  votes.forEach(vote => participantIds.add(vote.voter_player_id))
  const players = data.players
    .filter(player => participantIds.has(player.id))
    .sort((a, b) => a.name.localeCompare(b.name))

  const cells = new Map()
  const cellFor = (voterId, recipientId) => {
    const key = `${voterId}:${recipientId}`
    if (!cells.has(key)) cells.set(key, { points: 0, votes: 0, sharedRounds: 0 })
    return cells.get(key)
  }

  for (const vote of votes) {
    const recipientId = songById.get(vote.song_id)?.player_id
    const cell = cellFor(vote.voter_player_id, recipientId)
    cell.points += Number(vote.points) || 0
    cell.votes += 1
  }

  // A pair "shared" a round when the voter cast a ballot and the other player's
  // song was in the voter's pool, i.e. they were on the same side.
  for (const round of rounds) {
    const sides = sidesForRound(data.roundGroups, round.id)
    const voterIds = new Set(votes.filter(vote => vote.round_id === round.id).map(vote => vote.voter_player_id))
    const submitterIds = new Set(data.songs.filter(song => song.round_id === round.id).map(song => song.player_id))
    for (const voterId of voterIds) {
      for (const recipientId of submitterIds) {
        if (voterId === recipientId) continue
        const voterSide = sides.sideByPlayerId[voterId]
        const recipientSide = sides.sideByPlayerId[recipientId]
        if (sides.isSplit && voterSide != null && recipientSide != null && voterSide !== recipientSide) continue
        cellFor(voterId, recipientId).sharedRounds += 1
      }
    }
  }

  const given = new Map()
  const received = new Map()
  for (const [key, cell] of cells) {
    const [voterId, recipientId] = key.split(':')
    given.set(voterId, (given.get(voterId) || 0) + cell.points)
    received.set(recipientId, (received.get(recipientId) || 0) + cell.points)
  }

  return {
    players,
    roundCount: rounds.length,
    cell: (voterId, recipientId) => cells.get(`${voterId}:${recipientId}`) || { points: 0, votes: 0, sharedRounds: 0 },
    given: playerId => given.get(playerId) || 0,
    received: playerId => received.get(playerId) || 0,
  }
}

function csvValue(value) {
  if (value === null || value === undefined) return ''
  const text = String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function toCsv(columns, rows) {
  const lines = [columns.join(',')]
  for (const row of rows) lines.push(columns.map(column => csvValue(row[column])).join(','))
  // The BOM lets Excel read emoji and accents as UTF-8.
  return `﻿${lines.join('\r\n')}\r\n`
}

export function buildRetroCsvFiles(data, settings) {
  const rounds = seasonRounds(data, settings)
  const roundIds = new Set(rounds.map(round => round.id))
  const roundById = new Map(rounds.map(round => [round.id, round]))
  const playerName = new Map(data.players.map(player => [player.id, player.name]))
  const nameOf = id => playerName.get(id) || ''
  const songs = data.songs.filter(song => roundIds.has(song.round_id))
  const songById = new Map(songs.map(song => [song.id, song]))
  const votes = data.votes.filter(vote => roundIds.has(vote.round_id))
  const comments = data.comments.filter(comment => roundIds.has(comment.round_id))
  const commentIds = new Set(comments.map(comment => comment.id))
  const commentLikes = data.commentLikes.filter(like => commentIds.has(like.comment_id))
  const duplicateGroups = data.duplicateGroups.filter(group => roundIds.has(group.round_id))
  const duplicateGroupIds = new Set(duplicateGroups.map(group => group.id))
  const groupSongs = data.groupSongs.filter(row => duplicateGroupIds.has(row.group_id))
  const roundGroups = data.roundGroups.filter(row => roundIds.has(row.round_id))
  const { songToGroup } = groupMembership(groupSongs)
  const isCounted = countedVoteChecker({ ...data, groupSongs })

  // Official per-song results, using the same duplicate-aware scoring as the rest of the app.
  const resultBySongId = new Map()
  for (const round of rounds) {
    const sides = sidesForRound(roundGroups, round.id)
    const roundDuplicateGroups = duplicateGroups.filter(group => group.round_id === round.id)
    const entries = rankEntries(buildSongEntries({
      songs: songs.filter(song => song.round_id === round.id),
      votes: votes.filter(vote => vote.round_id === round.id),
      duplicateGroups: roundDuplicateGroups,
      groupSongs: groupSongs.filter(row => roundDuplicateGroups.some(group => group.id === row.group_id)),
      sideByPlayerId: sides.isSplit ? sides.sideByPlayerId : null,
    }))
    for (const entry of entries) {
      for (const songId of entry.member_song_ids) resultBySongId.set(songId, entry)
    }
  }

  const sideFor = (roundId, playerId) => {
    const row = roundGroups.find(group => group.round_id === roundId && group.player_id === playerId)
    return row ? groupLabel(row.group_index) : ''
  }

  const likeCount = new Map()
  commentLikes.forEach(like => likeCount.set(like.comment_id, (likeCount.get(like.comment_id) || 0) + 1))

  const playerRows = data.players.map(player => {
    const playerSongs = songs.filter(song => song.player_id === player.id)
    const playerVotes = votes.filter(vote => vote.voter_player_id === player.id && isCounted(vote))
    const seenEntries = new Set()
    let pointsReceived = 0
    for (const song of playerSongs) {
      const entry = resultBySongId.get(song.id)
      if (entry && !seenEntries.has(entry.id)) {
        seenEntries.add(entry.id)
        pointsReceived += entry.totalPoints
      }
    }
    return {
      player_id: player.id,
      name: player.name,
      active: player.active,
      joined_at: player.created_at,
      songs_submitted: playerSongs.length,
      rounds_voted: new Set(playerVotes.map(vote => vote.round_id)).size,
      points_given: playerVotes.reduce((sum, vote) => sum + (Number(vote.points) || 0), 0),
      points_received: pointsReceived,
      comments_written: comments.filter(comment => comment.player_id === player.id).length,
    }
  })

  const roundRows = rounds.map((round, index) => ({
    round_id: round.id,
    round_number: index + 1,
    week_start_date: round.week_start_date,
    theme_name: round.theme_name,
    theme_description: round.theme_description,
    chosen_by: nameOf(round.submitted_by_player_id),
    song_count: songs.filter(song => song.round_id === round.id).length,
    voter_count: new Set(votes.filter(vote => vote.round_id === round.id).map(vote => vote.voter_player_id)).size,
    split_into_sides: roundGroups.some(row => row.round_id === round.id),
  }))
  const roundNumber = new Map(roundRows.map(row => [row.round_id, row.round_number]))

  const songRows = songs.map(song => {
    const round = roundById.get(song.round_id)
    const entry = resultBySongId.get(song.id)
    return {
      song_id: song.id,
      round_id: song.round_id,
      round_number: roundNumber.get(song.round_id),
      round_theme: round?.theme_name,
      submitter_id: song.player_id,
      submitter: nameOf(song.player_id),
      side: sideFor(song.round_id, song.player_id),
      artist: song.artist,
      title: song.title,
      album: song.album,
      link: song.link,
      submitter_note: song.submitter_note,
      total_points: entry?.totalPoints ?? 0,
      round_rank: entry?.rank ?? '',
      vote_count: entry?.voteCount ?? 0,
      courtesy_points: entry?.courtesyPoints ?? 0,
      duplicate_group_id: songToGroup[song.id] || '',
      submitted_at: song.created_at,
    }
  })

  const voteRows = votes.map(vote => {
    const song = songById.get(vote.song_id)
    return {
      vote_id: vote.id,
      round_id: vote.round_id,
      round_number: roundNumber.get(vote.round_id),
      round_theme: roundById.get(vote.round_id)?.theme_name,
      voter_id: vote.voter_player_id,
      voter: nameOf(vote.voter_player_id),
      song_id: vote.song_id,
      song_title: song?.title,
      song_artist: song?.artist,
      submitter_id: song?.player_id,
      submitter: nameOf(song?.player_id),
      points: vote.points,
      counted: isCounted(vote),
      created_at: vote.created_at,
      updated_at: vote.updated_at,
    }
  })

  const commentRows = comments.map(comment => {
    const song = songById.get(comment.song_id)
    return {
      comment_id: comment.id,
      round_id: comment.round_id,
      round_number: roundNumber.get(comment.round_id),
      round_theme: roundById.get(comment.round_id)?.theme_name,
      song_id: comment.song_id || '',
      song_title: song?.title || '',
      song_submitter: nameOf(song?.player_id),
      author_id: comment.player_id,
      author: nameOf(comment.player_id),
      body: comment.body,
      gif_url: comment.gif_url,
      like_count: likeCount.get(comment.id) || 0,
      created_at: comment.created_at,
    }
  })

  const likeRows = commentLikes.map(like => ({
    comment_id: like.comment_id,
    player_id: like.player_id,
    player: nameOf(like.player_id),
    created_at: like.created_at,
  }))

  const sideRows = roundGroups.map(row => ({
    round_id: row.round_id,
    round_number: roundNumber.get(row.round_id),
    round_theme: roundById.get(row.round_id)?.theme_name,
    player_id: row.player_id,
    player: nameOf(row.player_id),
    side: groupLabel(row.group_index),
  })).sort((a, b) => a.round_number - b.round_number || a.side.localeCompare(b.side) || a.player.localeCompare(b.player))

  const duplicateRows = groupSongs.map(row => {
    const group = duplicateGroups.find(candidate => candidate.id === row.group_id)
    const song = songById.get(row.song_id)
    return {
      duplicate_group_id: row.group_id,
      round_id: group?.round_id,
      round_number: roundNumber.get(group?.round_id),
      label: group?.label,
      song_id: row.song_id,
      is_canonical: group?.canonical_song_id === row.song_id,
      title: song?.title,
      artist: song?.artist,
      submitter: nameOf(song?.player_id),
    }
  })

  const matrix = buildVoteMatrix(data, settings)
  const matrixColumns = ['voter', ...matrix.players.map(player => player.name), 'total_given']
  const matrixRows = matrix.players.map(voter => ({
    voter: voter.name,
    ...Object.fromEntries(matrix.players.map(recipient => [
      recipient.name,
      voter.id === recipient.id ? '' : matrix.cell(voter.id, recipient.id).points,
    ])),
    total_given: matrix.given(voter.id),
  }))

  const files = [
    ['players.csv', playerRows],
    ['rounds.csv', roundRows],
    ['songs.csv', songRows],
    ['votes.csv', voteRows],
    ['comments.csv', commentRows],
    ['comment_likes.csv', likeRows],
    ['sides.csv', sideRows],
    ['duplicates.csv', duplicateRows],
  ].map(([name, rows]) => ({
    name,
    content: toCsv(rows.length ? Object.keys(rows[0]) : [], rows),
  }))
  files.push({ name: 'vote_matrix.csv', content: toCsv(matrixColumns, matrixRows) })
  return files
}

export function downloadRetroZip(data, settings) {
  const blob = createZip(buildRetroCsvFiles(data, settings).map(file => ({ ...file, name: `muzak-season-2/${file.name}` })))
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'muzak-season-2-data.zip'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Season 2 roster split, keyed by player id so renames don't break it.
export const BOY_PLAYER_IDS = new Set([
  '8a5affc6-8f38-4005-9e55-c01a80daf8c0', // Dan-side Out
  '606e77a3-cf2d-433d-b04a-f6f343984546', // David Michael Wicks I
  'dc89dada-b3bb-490a-9ccc-424216eccaf7', // DJ Sync Button
  '0afec89d-b91d-478a-8c97-691069db5fec', // KY
  'a6812045-9482-4e78-b2aa-74579558accf', // mal
  '78edaa63-9d58-4dab-af03-6f3740b7595a', // Zach Flink
  'ac91afc3-0172-4650-ac5d-7bc1f0d7c145', // Zach tWo
])

export const genderOf = playerId => (BOY_PLAYER_IDS.has(playerId) ? 'boys' : 'girls')

// Compares where each ballot's points went with where they would go if the voter
// ignored gender, i.e. spread in proportion to the boys' and girls' songs actually
// in that voter's pool that round (their side, minus their own song).
// Two-group voting lean. Each ballot is compared with its own pool: if the voter ignored
// which group a song came from, their points would land on group A in proportion to A's
// share of the songs they could vote for. classify(playerId) returns 'a' or 'b'.
function buildGroupVoting(data, settings, classify) {
  const rounds = seasonRounds(data, settings)
  const roundIds = new Set(rounds.map(round => round.id))
  const songById = new Map(data.songs.map(song => [song.id, song]))
  const { songToGroup, groupToSongs } = groupMembership(data.groupSongs)
  const submittersOf = song => {
    const groupId = songToGroup[song.id]
    return groupId ? (groupToSongs[groupId] || []).map(id => songById.get(id)?.player_id) : [song.player_id]
  }
  const isCounted = countedVoteChecker(data)

  const ballots = new Map()
  for (const vote of data.votes) {
    if (!roundIds.has(vote.round_id) || !isCounted(vote)) continue
    const key = `${vote.round_id}|${vote.voter_player_id}`
    if (!ballots.has(key)) ballots.set(key, [])
    ballots.get(key).push(vote)
  }

  const blank = () => ({ points: 0, toA: 0, toB: 0, expectedToA: 0 })
  const groups = { a: blank(), b: blank() }
  const byPlayer = new Map()

  for (const [key, ballot] of ballots) {
    const [roundId, voterId] = key.split('|')
    const sides = sidesForRound(data.roundGroups, roundId)
    const voterSide = sides.sideByPlayerId[voterId]
    const pool = data.songs.filter(song => {
      if (song.round_id !== roundId || submittersOf(song).includes(voterId)) return false
      const songSide = sides.sideByPlayerId[song.player_id]
      return voterSide == null || songSide == null || songSide === voterSide
    })
    if (pool.length === 0) continue
    const aShareOfPool = pool.filter(song => classify(song.player_id) === 'a').length / pool.length

    const group = classify(voterId)
    if (!byPlayer.has(voterId)) byPlayer.set(voterId, { group, ...blank() })
    for (const target of [groups[group], byPlayer.get(voterId)]) {
      for (const vote of ballot) {
        const points = Number(vote.points) || 0
        target.points += points
        if (classify(songById.get(vote.song_id).player_id) === 'a') target.toA += points
        else target.toB += points
        target.expectedToA += points * aShareOfPool
      }
    }
  }

  const summarize = row => {
    const aShare = row.points ? row.toA / row.points : 0
    const expectedAShare = row.points ? row.expectedToA / row.points : 0
    // Positive leans toward group B, negative toward group A, in percentage points of the ballot.
    return { ...row, aShare, expectedAShare, lean: expectedAShare - aShare }
  }

  const players = data.players
    .filter(player => byPlayer.has(player.id))
    .map(player => ({ player, ...summarize(byPlayer.get(player.id)) }))
    .sort((x, y) => y.lean - x.lean || x.player.name.localeCompare(y.player.name))

  const count = key => players.filter(row => row.group === key).length
  return { groups: { a: summarize(groups.a), b: summarize(groups.b) }, players, counts: { a: count('a'), b: count('b') } }
}

export function buildGenderVoting(data, settings) {
  const result = buildGroupVoting(data, settings, id => (genderOf(id) === 'boys' ? 'a' : 'b'))
  const rename = row => ({
    ...row,
    toBoys: row.toA,
    toGirls: row.toB,
    expectedToBoys: row.expectedToA,
    boysShare: row.aShare,
    expectedBoysShare: row.expectedAShare,
  })
  return {
    groups: { boys: rename(result.groups.a), girls: rename(result.groups.b) },
    players: result.players.map(row => ({ ...rename(row), gender: row.group === 'a' ? 'boys' : 'girls' })),
    counts: { boys: result.counts.a, girls: result.counts.b },
  }
}

// How often each pair shared a side. A round counts for a pair when both played it:
// both were assigned a side in a split round, or both submitted in an unsplit one.
export function buildSideTogetherness(data, settings) {
  const rounds = seasonRounds(data, settings)
  const together = new Map()
  const played = new Map()
  const participantIds = new Set()
  const pairKey = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`)
  const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1)

  for (const round of rounds) {
    const sides = sidesForRound(data.roundGroups, round.id)
    const ids = sides.isSplit
      ? Object.keys(sides.sideByPlayerId)
      : [...new Set(data.songs.filter(song => song.round_id === round.id).map(song => song.player_id))]
    ids.forEach(id => participantIds.add(id))
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        const key = pairKey(ids[i], ids[j])
        bump(played, key)
        if (!sides.isSplit || sides.sideByPlayerId[ids[i]] === sides.sideByPlayerId[ids[j]]) bump(together, key)
      }
    }
  }

  const byName = data.players
    .filter(player => participantIds.has(player.id))
    .sort((a, b) => a.name.localeCompare(b.name))
  // Order rows so players who spent the most rounds with each other sit together:
  // repeatedly take the remaining player closest to the one just placed.
  const players = []
  const remaining = [...byName]
  while (remaining.length) {
    const last = players[players.length - 1]
    let index = 0
    if (last) {
      let best = -1
      remaining.forEach((player, i) => {
        const count = together.get(pairKey(last.id, player.id)) || 0
        const groupTotal = players.reduce((sum, placed) => sum + (together.get(pairKey(placed.id, player.id)) || 0), 0)
        const score = groupTotal * 100 + count
        if (score > best) {
          best = score
          index = i
        }
      })
    }
    players.push(remaining.splice(index, 1)[0])
  }
  const pairs = []
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const key = pairKey(players[i].id, players[j].id)
      pairs.push({ a: players[i], b: players[j], together: together.get(key) || 0, played: played.get(key) || 0 })
    }
  }
  const mean = pairs.length ? pairs.reduce((sum, pair) => sum + pair.together, 0) / pairs.length : 0

  return {
    players,
    roundCount: rounds.length,
    mean,
    pairs,
    cell: (a, b) => {
      const key = pairKey(a, b)
      return { together: together.get(key) || 0, played: played.get(key) || 0 }
    },
  }
}

// Same order as the Players page: points, then fair score, then name. Every player
// gets their own place; fair score decides ties on points.
function standingsOrder(a, b) {
  return b.points - a.points || b.fairScore - a.fairScore || a.name.localeCompare(b.name)
}

function seasonScoring(data, settings) {
  const rounds = seasonRounds(data, settings)
  const scoredRoundIds = new Set(rounds.map(round => round.id))
  const leaderboard = buildLeaderboard({
    players: data.players,
    rounds: data.rounds,
    songs: data.songs,
    votes: data.votes,
    duplicateGroups: data.duplicateGroups,
    groupSongs: data.groupSongs,
    scoredRoundIds,
  })
  const fairScores = buildFairScores({
    songs: data.songs,
    votes: data.votes,
    duplicateGroups: data.duplicateGroups,
    groupSongs: data.groupSongs,
    roundGroups: data.roundGroups,
    scoredRoundIds,
    pointsPerPlayer: settings?.points_per_player || 10,
  })
  return { rounds, scoredRoundIds, leaderboard, fairScores }
}

// Cumulative standings round by round, ranked exactly like the final standings:
// running points, then running fair score as the tie-breaker.
// Rounds still voting are included but flagged, since their totals can still move.
export function buildScoreRace(data, settings) {
  const { rounds, leaderboard, fairScores } = seasonScoring(data, settings)
  const scoredIds = getScoredRoundIds(data.rounds, settings)
  const playerById = new Map(data.players.map(player => [player.id, player]))

  const series = leaderboard
    .filter(row => playerById.has(row.id))
    .map(row => {
      let running = 0
      let runningFair = 0
      const perRound = rounds.map(round => row.byRound[round.id] || 0)
      const cumulative = perRound.map(points => (running += points))
      const fairCumulative = rounds.map(round => (runningFair += fairScores[row.id]?.byRound[round.id] || 0))
      return { player: playerById.get(row.id), perRound, cumulative, fairCumulative, rank: [] }
    })

  rounds.forEach((_, index) => {
    const ordered = series
      .map(row => ({ row, name: row.player.name, points: row.cumulative[index], fairScore: row.fairCumulative[index] }))
      .sort(standingsOrder)
    ordered.forEach(({ row }, position) => { row.rank[index] = position + 1 })
  })

  // Final order follows the final ranking, so default colors go to the podium first.
  series.sort((a, b) => a.rank[rounds.length - 1] - b.rank[rounds.length - 1])

  return {
    rounds: rounds.map((round, index) => ({ ...round, number: index + 1, inProgress: !scoredIds.has(round.id) })),
    series,
  }
}

export const PARTNER_PAIRS = [
  ['dc89dada-b3bb-490a-9ccc-424216eccaf7', '12bbb58f-80bd-4bbb-b820-777904fccda1'], // DJ Sync Button & Luzak
  ['9e88c9e0-2edf-46de-865d-b8f939457d36', 'fac0cfce-60c0-4a96-9bca-6d5598baf335'], // al & hal
  ['8a5affc6-8f38-4005-9e55-c01a80daf8c0', '657b484f-552c-4903-94aa-07fe754f8a05'], // Dan-side Out & cohjoh
  ['a9a29aee-c099-464e-96eb-a4620a15bbc0', '87ab5ba2-f838-4ba8-98c3-e06b069057f6'], // Yasmama & YASMiNE H
]

export const HONORARY_PAIR = [
  '78edaa63-9d58-4dab-af03-6f3740b7595a', // Zach Flink
  '0afec89d-b91d-478a-8c97-691069db5fec', // KY
]

function competitionRanks(totals) {
  const ordered = [...totals.entries()].sort((a, b) => b[1] - a[1])
  const ranks = new Map()
  let rank = 0
  let previous = null
  ordered.forEach(([id, total], index) => {
    if (total !== previous) {
      rank = index + 1
      previous = total
    }
    ranks.set(id, rank)
  })
  return ranks
}

// "What if this voter had sat out": drop every vote they cast, rescore with the
// standings rules, and rank everyone else. Both rankings leave the removed voter
// out, so a rank change comes only from their votes, not from them leaving the table.
// Their songs stay in; nobody can know where those points would have gone instead.
export function buildVoterRemoval(data, settings) {
  const rounds = seasonRounds(data, settings)
  const scoredRoundIds = new Set(rounds.map(round => round.id))
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const totalsWithout = removedId => {
    const leaderboard = buildLeaderboard({
      players: data.players,
      rounds: data.rounds,
      songs: data.songs,
      votes: removedId ? data.votes.filter(vote => vote.voter_player_id !== removedId) : data.votes,
      duplicateGroups: data.duplicateGroups,
      groupSongs: data.groupSongs,
      scoredRoundIds,
    })
    return new Map(leaderboard.filter(row => playerById.has(row.id)).map(row => [row.id, row.total]))
  }

  const actualTotals = totalsWithout(null)
  const withoutCache = new Map()
  const compare = (playerId, removedId) => {
    if (!withoutCache.has(removedId)) withoutCache.set(removedId, totalsWithout(removedId))
    const others = new Map([...actualTotals].filter(([id]) => id !== removedId))
    const othersWithout = new Map([...withoutCache.get(removedId)].filter(([id]) => id !== removedId))
    const pointsFromRemoved = data.votes
      .filter(vote => vote.voter_player_id === removedId)
      .reduce((sum, vote) => {
        const song = data.songs.find(candidate => candidate.id === vote.song_id)
        return song?.player_id === playerId ? sum + (Number(vote.points) || 0) : sum
      }, 0)
    return {
      player: playerById.get(playerId),
      removed: playerById.get(removedId),
      rank: competitionRanks(others).get(playerId),
      rankWithout: competitionRanks(othersWithout).get(playerId),
      total: others.get(playerId) || 0,
      totalWithout: othersWithout.get(playerId) || 0,
      pointsFromRemoved,
      fieldSize: others.size,
    }
  }

  const couples = PARTNER_PAIRS
    .filter(([a, b]) => actualTotals.has(a) && actualTotals.has(b))
    .map(([a, b]) => [compare(a, b), compare(b, a)])

  // Honorary couple: two uncoupled players who each lean on the other's votes.
  const [honoraryA, honoraryB] = HONORARY_PAIR
  const honorary = actualTotals.has(honoraryA) && actualTotals.has(honoraryB)
    ? [compare(honoraryA, honoraryB), compare(honoraryB, honoraryA)]
    : null

  return { couples, honorary }
}

// Songs that finished their round on zero, using the standings scoring.
export function buildGooseEggs(data, settings) {
  const rounds = seasonRounds(data, settings)
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const eggs = []
  let songCount = 0

  rounds.forEach((round, index) => {
    const sides = sidesForRound(data.roundGroups, round.id)
    const roundDuplicateGroups = data.duplicateGroups.filter(group => group.round_id === round.id)
    const groupIds = new Set(roundDuplicateGroups.map(group => group.id))
    const entries = buildSongEntries({
      songs: data.songs.filter(song => song.round_id === round.id),
      votes: data.votes.filter(vote => vote.round_id === round.id),
      duplicateGroups: roundDuplicateGroups,
      groupSongs: data.groupSongs.filter(row => groupIds.has(row.group_id)),
      sideByPlayerId: sides.isSplit ? sides.sideByPlayerId : null,
    })
    songCount += entries.length
    for (const entry of entries) {
      if (entry.totalPoints !== 0) continue
      eggs.push({
        id: entry.id,
        round: { ...round, number: index + 1 },
        title: entry.title,
        artist: entry.artist,
        link: entry.link,
        side: entry.side,
        submitters: entry.submitterIds.map(id => playerById.get(id)).filter(Boolean),
        memberSongIds: entry.member_song_ids || [],
      })
    }
  })

  const byPlayer = new Map()
  for (const egg of eggs) {
    for (const player of egg.submitters) {
      byPlayer.set(player.id, { player, count: (byPlayer.get(player.id)?.count || 0) + 1 })
    }
  }
  const tally = [...byPlayer.values()].sort((a, b) => b.count - a.count || a.player.name.localeCompare(b.player.name))
  const shutoutIds = new Set(byPlayer.keys())
  const neverZero = data.players
    .filter(player => !shutoutIds.has(player.id) && data.songs.some(song => song.player_id === player.id))
    .sort((a, b) => a.name.localeCompare(b.name))

  return { eggs, songCount, tally, neverZero }
}

// Every song's final result, using the standings scoring, highest first.
export function buildSongResults(data, settings) {
  const rounds = seasonRounds(data, settings)
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const isCounted = countedVoteChecker(data)
  // Who voted for each song, summed across a merged duplicate's songs; self-votes never count.
  const votersFor = songIds => {
    const ids = new Set(songIds)
    const byVoter = new Map()
    for (const vote of data.votes) {
      const points = Number(vote.points) || 0
      if (!points || !ids.has(vote.song_id) || !isCounted(vote)) continue
      byVoter.set(vote.voter_player_id, (byVoter.get(vote.voter_player_id) || 0) + points)
    }
    return [...byVoter.entries()]
      .map(([id, points]) => ({ player: playerById.get(id), points }))
      .filter(row => row.player)
      .sort((a, b) => b.points - a.points || a.player.name.localeCompare(b.player.name))
  }
  const results = []
  rounds.forEach((round, index) => {
    const sides = sidesForRound(data.roundGroups, round.id)
    const roundDuplicateGroups = data.duplicateGroups.filter(group => group.round_id === round.id)
    const groupIds = new Set(roundDuplicateGroups.map(group => group.id))
    const entries = buildSongEntries({
      songs: data.songs.filter(song => song.round_id === round.id),
      votes: data.votes.filter(vote => vote.round_id === round.id),
      duplicateGroups: roundDuplicateGroups,
      groupSongs: data.groupSongs.filter(row => groupIds.has(row.group_id)),
      sideByPlayerId: sides.isSplit ? sides.sideByPlayerId : null,
    })
    for (const entry of entries) {
      results.push({
        id: entry.id,
        round: { ...round, number: index + 1 },
        title: entry.title,
        artist: entry.artist,
        side: entry.side,
        totalPoints: entry.totalPoints,
        voteCount: entry.voteCount,
        submitters: entry.submitterIds.map(id => playerById.get(id)).filter(Boolean),
        memberSongIds: entry.member_song_ids || [],
        voters: votersFor([entry.id, ...(entry.member_song_ids || [])]),
      })
    }
  })
  return results.sort((a, b) => b.totalPoints - a.totalPoints || a.round.number - b.round.number)
}

export const BALLOT_STYLES = [
  { key: 'spread', label: 'Spread it out', short: 'Even' },
  { key: 'split', label: 'Split it', short: 'Split' },
  { key: 'allIn', label: 'All in on one', short: 'All in' },
]

// Classify each complete ballot by how concentrated it was. Only ballots that spent
// exactly the round's full budget count; partial and missing ballots are skipped.
// With 3 points: 1/1/1 is spread, 2/1 is split, 3 is all in. Larger budgets read the
// same way: one song gets everything, every song gets one point, or anything between.
export function buildBallotStyles(data, settings) {
  const rounds = seasonRounds(data, settings)
  const roundIds = new Set(rounds.map(round => round.id))
  const budget = Number(settings?.points_per_player) || 3
  const isCounted = countedVoteChecker(data)
  const ballots = new Map()
  for (const vote of data.votes) {
    if (!roundIds.has(vote.round_id) || !isCounted(vote)) continue
    const key = `${vote.round_id}|${vote.voter_player_id}`
    if (!ballots.has(key)) ballots.set(key, [])
    ballots.get(key).push({ songId: vote.song_id, points: Number(vote.points) || 0 })
  }

  const playerById = new Map(data.players.map(player => [player.id, player]))
  const songById = new Map(data.songs.map(song => [song.id, song]))
  const roundById = new Map(rounds.map((round, index) => [round.id, { ...round, number: index + 1 }]))
  const { songToGroup, groupToSongs } = groupMembership(data.groupSongs)
  const submittersOf = song => {
    const groupId = songToGroup[song.id]
    return groupId ? (groupToSongs[groupId] || []).map(id => songById.get(id)?.player_id) : [song.player_id]
  }
  const allInBallots = []
  const blank = () => ({ spread: 0, split: 0, allIn: 0, total: 0, incomplete: 0 })
  const league = blank()
  const byPlayer = new Map()

  for (const [key, points] of ballots) {
    const voterId = key.split('|')[1]
    if (!byPlayer.has(voterId)) byPlayer.set(voterId, blank())
    const row = byPlayer.get(voterId)
    const spent = points.reduce((sum, entry) => sum + entry.points, 0)
    if (spent !== budget) {
      row.incomplete += 1
      league.incomplete += 1
      continue
    }
    const max = Math.max(...points.map(entry => entry.points))
    const style = max === budget ? 'allIn' : max === 1 ? 'spread' : 'split'
    if (style === 'allIn') {
      const song = songById.get(points[0].songId)
      allInBallots.push({
        voter: playerById.get(voterId),
        round: roundById.get(key.split('|')[0]),
        song,
        recipients: submittersOf(song).map(id => playerById.get(id)).filter(Boolean),
      })
    }
    for (const target of [row, league]) {
      target[style] += 1
      target.total += 1
    }
  }

  // Average share of the ballot on its top song: 1/3 for fully even, 1 for all in.
  const concentration = row => (row.total ? (row.spread * (1 / budget) + row.split * 0.5 + row.allIn) / row.total : 0)
  const players = [...byPlayer.entries()]
    .filter(([id, row]) => playerById.has(id) && row.total > 0)
    .map(([id, row]) => ({ player: playerById.get(id), ...row, concentration: concentration(row) }))
    .sort((a, b) => b.concentration - a.concentration || a.player.name.localeCompare(b.player.name))

  allInBallots.sort((a, b) => a.round.number - b.round.number)
  return { league, players, budget, allInBallots }
}

// Taste match: how alike two players' ballots were. For every round where both voted
// in the same pool, each player's ballot becomes a vector of points over the songs
// neither of them submitted (duplicates count as one song). The season score is the
// cosine similarity of those vectors joined end to end: 100% means they always put
// their points on the same songs in the same proportions, 0% means they never overlapped.
export const TASTE_MIN_SHARED_ROUNDS = 3

export function buildTasteMatch(data, settings) {
  const rounds = seasonRounds(data, settings)
  const roundIds = new Set(rounds.map(round => round.id))
  const songById = new Map(data.songs.map(song => [song.id, song]))
  const { songToGroup, groupToSongs } = groupMembership(data.groupSongs)
  const songKey = songId => songToGroup[songId] || songId
  const submittersOf = key => (groupToSongs[key] || [key]).map(id => songById.get(id)?.player_id)
  const isCounted = countedVoteChecker(data)

  // round -> voter -> songKey -> points
  const ballots = new Map()
  for (const vote of data.votes) {
    if (!roundIds.has(vote.round_id) || !isCounted(vote)) continue
    const points = Number(vote.points) || 0
    if (!points) continue
    if (!ballots.has(vote.round_id)) ballots.set(vote.round_id, new Map())
    const round = ballots.get(vote.round_id)
    if (!round.has(vote.voter_player_id)) round.set(vote.voter_player_id, new Map())
    const ballot = round.get(vote.voter_player_id)
    const key = songKey(vote.song_id)
    ballot.set(key, (ballot.get(key) || 0) + points)
  }

  const pairKey = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`)
  const stats = new Map()
  for (const round of rounds) {
    const roundBallots = ballots.get(round.id)
    if (!roundBallots) continue
    const sides = sidesForRound(data.roundGroups, round.id)
    const voterIds = [...roundBallots.keys()]
    for (let i = 0; i < voterIds.length; i += 1) {
      for (let j = i + 1; j < voterIds.length; j += 1) {
        const a = voterIds[i]
        const b = voterIds[j]
        if (sides.isSplit && sides.sideByPlayerId[a] !== sides.sideByPlayerId[b]) continue
        const ballotA = roundBallots.get(a)
        const ballotB = roundBallots.get(b)
        const key = pairKey(a, b)
        if (!stats.has(key)) stats.set(key, { dot: 0, normA: 0, normB: 0, rounds: 0, sharedPicks: 0 })
        const entry = stats.get(key)
        const songKeys = new Set([...ballotA.keys(), ...ballotB.keys()])
        let counted = false
        for (const song of songKeys) {
          const submitters = submittersOf(song)
          if (submitters.includes(a) || submitters.includes(b)) continue
          const x = ballotA.get(song) || 0
          const y = ballotB.get(song) || 0
          entry.dot += x * y
          entry.normA += x * x
          entry.normB += y * y
          if (x && y) entry.sharedPicks += 1
          counted = true
        }
        if (counted) entry.rounds += 1
      }
    }
  }

  const playerById = new Map(data.players.map(player => [player.id, player]))
  const pairs = []
  for (const [key, entry] of stats) {
    const [a, b] = key.split(':')
    if (!playerById.has(a) || !playerById.has(b) || entry.rounds < TASTE_MIN_SHARED_ROUNDS) continue
    const denominator = Math.sqrt(entry.normA * entry.normB)
    pairs.push({
      a: playerById.get(a),
      b: playerById.get(b),
      match: denominator ? entry.dot / denominator : 0,
      rounds: entry.rounds,
      sharedPicks: entry.sharedPicks,
    })
  }
  pairs.sort((x, y) => y.match - x.match || y.rounds - x.rounds)

  const best = new Map()
  for (const pair of pairs) {
    for (const [self, other] of [[pair.a, pair.b], [pair.b, pair.a]]) {
      if (!best.has(self.id)) best.set(self.id, { player: self, match: other, score: pair.match, rounds: pair.rounds, sharedPicks: pair.sharedPicks })
    }
  }
  const players = [...best.values()].sort((x, y) => y.score - x.score || x.player.name.localeCompare(y.player.name))

  // Each player's least alike partner: the same pairs, read from the bottom. On a tie,
  // the pair with more rounds together wins, since that low score rests on more ballots.
  const worst = new Map()
  const ascending = [...pairs].sort((x, y) => x.match - y.match || y.rounds - x.rounds)
  for (const pair of ascending) {
    for (const [self, other] of [[pair.a, pair.b], [pair.b, pair.a]]) {
      if (!worst.has(self.id)) worst.set(self.id, { player: self, match: other, score: pair.match, rounds: pair.rounds, sharedPicks: pair.sharedPicks })
    }
  }
  const farthest = [...worst.values()].sort((x, y) => x.score - y.score || x.player.name.localeCompare(y.player.name))
  const mean = pairs.length ? pairs.reduce((sum, pair) => sum + pair.match, 0) / pairs.length : 0

  return { pairs, players, farthest, mean, roundCount: rounds.length }
}

// Badges from the Players page, with whoever holds them and a sentence on why. Uses the
// same scored rounds, standings and inputs as the Players page so the two always agree.
// Standing-of-the-moment badges are left out; badges nobody holds are dropped.
const RETRO_HIDDEN_BADGES = new Set(['incognito', 'provocative', 'current-leader', 'latest-winner', 'season-one-winner', 'crowd-sourced'])

const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`
const percent = value => `${Math.round(value * 100)}%`

function badgeReason(key, stats, nameOf) {
  if (!stats && key !== 'incognito' && key !== 'deep-in-thought') return ''
  switch (key) {
    case 'incognito':
      return 'Never swapped out the default profile picture.'
    case 'deep-in-thought':
      return 'Never put forward a round theme.'
    case 'lurker':
      return `Submitted ${plural(stats.submissions, 'song')} without leaving a single comment.`
    case 'best-song': {
      const songs = stats.songs?.length ? stats.songs : [stats]
      const names = songs.map(song => `“${song.title}” by ${song.artist}`)
      if (names.length === 1) return `${names[0]} scored ${plural(stats.totalPoints, 'point')}, the most of any song.`
      const list = `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
      return `${list} ${names.length === 2 ? "both" : "all"} scored ${plural(stats.totalPoints, "point")}, tied for the most of any song.`
    }
    case 'highs-and-lows':
    case 'consistency-queen':
      return `Their ${plural(stats.submissions, 'song')} scored between ${stats.lowest} and ${stats.highest} points, a gap of ${stats.range}.`
    case 'underground':
      return `Stayed truest to their own taste all season, and won over ${plural(Number(stats.total) || 0, 'point')} from the listeners ready for it.`
    case 'novelist':
      return `Wrote ${stats.words.toLocaleString()} words of song descriptions across ${plural(stats.submissions, 'submission')}.`
    case 'minimalist':
      return `Submitted ${plural(stats.submissions, 'song')} without writing a single description.`
    case 'community-pillar':
      return `Left ${plural(stats.count, 'comment')}, more than anyone else.`
    case 'provocative':
      return `Got comments on their songs from ${plural(stats.commenterCount, 'different player')}.`
    case 'cult-following': {
      const core = [...stats.fans].sort((a, b) => b.points - a.points).slice(0, 2)
      const share = core.reduce((sum, fan) => sum + fan.points, 0) / stats.totalPoints
      return `${core.map(fan => nameOf(fan.voterId)).join(' and ')} supplied ${percent(share)} of their points.`
    }
    case 'golden-ear':
      return `Across ${plural(stats.ballots, 'ballot')}, their points landed on their pool’s favourites with a ${percent(stats.rawScore)} hit rate.`
    case 'deep-cut':
      return `Across ${plural(stats.ballots, 'ballot')}, ${percent(stats.uniquenessRawScore)} of their support went to songs the rest of the pool passed over.`
    case 'fastest':
      return `On average got their song and ballot in ahead of ${percent(1 - stats.pace)} of the league.`
    case 'slowest':
      return `On average got their song and ballot in later than ${percent(stats.pace)} of the league.`
    default:
      return ''
  }
}

export function buildSeasonBadges(data, settings) {
  const scoredRoundIds = getScoredRoundIds(data.rounds, settings)
  const scoredRounds = sortedRounds(data.rounds).filter(round => scoredRoundIds.has(round.id))
  const pointsPerPlayer = settings?.points_per_player || 10
  const leaderboard = buildLeaderboard({
    players: data.players,
    rounds: data.rounds,
    songs: data.songs,
    votes: data.votes,
    duplicateGroups: data.duplicateGroups,
    groupSongs: data.groupSongs,
    scoredRoundIds,
  })
  const fairScores = buildFairScores({
    songs: data.songs,
    votes: data.votes,
    duplicateGroups: data.duplicateGroups,
    groupSongs: data.groupSongs,
    roundGroups: data.roundGroups,
    scoredRoundIds,
    pointsPerPlayer,
  })
  const details = {}
  const awardsByPlayerId = buildPlayerAwards({
    players: data.players,
    rounds: data.rounds,
    songs: data.songs,
    votes: data.votes,
    comments: data.comments,
    duplicateGroups: data.duplicateGroups,
    groupSongs: data.groupSongs,
    roundGroups: data.roundGroups,
    scoredRoundIds,
    pointsPerPlayer,
    leaderboard,
    fairScores,
    latestScoredRoundId: scoredRounds[scoredRounds.length - 1]?.id || null,
    details,
  })

  const playerById = new Map(data.players.map(player => [player.id, player]))
  const nameOf = id => playerById.get(id)?.name || 'Someone'

  // The award keeps one song per player; list every song that tied for the top score.
  const songResults = buildSongResults(data, settings)
  for (const [playerId, stats] of Object.entries(details['best-song'] || {})) {
    if (!stats) continue
    stats.songs = songResults.filter(result =>
      result.totalPoints === stats.totalPoints && scoredRoundIds.has(result.round.id) && result.submitters.some(player => player.id === playerId))
  }

  return Object.values(AWARDS)
    .filter(award => !RETRO_HIDDEN_BADGES.has(award.key))
    .map(award => ({
      ...award,
      holders: Object.entries(awardsByPlayerId)
        .filter(([, awards]) => awards.some(entry => entry.key === award.key))
        .map(([id]) => playerById.get(id))
        .filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(player => ({ player, reason: badgeReason(award.key, details[award.key]?.[player.id], nameOf) })),
    }))
    .filter(award => award.holders.length > 0)
}

// Speed: how far into its own window each duty was done. Every round ran the same week:
// submissions Monday-Wednesday, voting Thursday-Saturday (Pacific), so both windows are
// three days. 0 is the window opening, 1 the deadline; anything past 1 was late (rounds
// were sometimes held open to let a vote in). A ballot counts once it spends the full
// budget; its time is the last vote write.
const pacificMoment = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

export const formatPacificMoment = date => pacificMoment.format(date).replace(' AM', 'am').replace(' PM', 'pm')

export const SPEED_WINDOW_DAYS = 3

function median(values) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function buildSpeed(data, settings) {
  const rounds = seasonRounds(data, settings)
  const budget = Number(settings?.points_per_player) || 10
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const rows = new Map()
  const rowFor = id => {
    if (!rows.has(id)) rows.set(id, { player: playerById.get(id), submissions: [], ballots: [], firstRound: Infinity })
    return rows.get(id)
  }
  const events = []
  // The first scheduled round each player showed up in (a song, a vote or a side), so
  // someone who joined mid-season isn't charged with missing rounds before they arrived.
  const scheduled = rounds.filter(round => round.week_start_date)
  scheduled.forEach((round, index) => {
    const seen = id => {
      if (playerById.has(id)) rowFor(id).firstRound = Math.min(rowFor(id).firstRound, index)
    }
    data.songs.forEach(song => song.round_id === round.id && seen(song.player_id))
    data.votes.forEach(vote => vote.round_id === round.id && seen(vote.voter_player_id))
    Object.keys(sidesForRound(data.roundGroups, round.id).sideByPlayerId).forEach(seen)
  })

  rounds.forEach((round, index) => {
    if (!round.week_start_date) return
    const submitOpens = pacificDateTimeToUtc(round.week_start_date).getTime()
    const voteOpens = pacificDateTimeToUtc(addDays(round.week_start_date, SPEED_WINDOW_DAYS)).getTime()
    const voteCloses = pacificDateTimeToUtc(addDays(round.week_start_date, SPEED_WINDOW_DAYS * 2)).getTime()
    const meta = { id: round.id, number: index + 1, theme: round.theme_name }
    const record = (event, row, list) => {
      rowFor(row)[list].push(event)
      events.push(event)
    }

    for (const song of data.songs) {
      if (song.round_id !== round.id || !song.created_at || !playerById.has(song.player_id)) continue
      const time = new Date(song.created_at).getTime()
      const share = (time - submitOpens) / (voteOpens - submitOpens)
      record({ type: 'submission', id: song.id, round: meta, player: playerById.get(song.player_id), time, share }, song.player_id, 'submissions')
    }

    const ballots = new Map()
    for (const vote of data.votes) {
      if (vote.round_id !== round.id || !playerById.has(vote.voter_player_id)) continue
      if (!ballots.has(vote.voter_player_id)) ballots.set(vote.voter_player_id, { points: 0, time: 0 })
      const ballot = ballots.get(vote.voter_player_id)
      ballot.points += Math.max(0, Number(vote.points) || 0)
      const written = new Date(vote.updated_at || vote.created_at).getTime()
      if (Number.isFinite(written)) ballot.time = Math.max(ballot.time, written)
    }
    for (const [voterId, ballot] of ballots) {
      if (ballot.points !== budget || !ballot.time) continue
      const share = (ballot.time - voteOpens) / (voteCloses - voteOpens)
      record({ type: 'ballot', id: `${round.id}:${voterId}`, round: meta, player: playerById.get(voterId), time: ballot.time, share }, voterId, 'ballots')
    }
  })

  const scheduledRounds = scheduled.length
  // Lateness is capped so one ballot held open for days can't swamp a whole season.
  const capped = share => Math.min(1.25, Math.max(0, share))
  const players = [...rows.values()]
    .filter(row => row.player && (row.submissions.length || row.ballots.length))
    .map(row => {
      const submitMedian = median(row.submissions.map(event => capped(event.share)))
      const ballotMedian = median(row.ballots.map(event => capped(event.share)))
      const all = [...row.submissions, ...row.ballots]
      // A missing song or a missing (or partial) ballot counts as late too.
      const expected = Math.max(0, scheduledRounds - row.firstRound)
      const songRounds = new Set(row.submissions.map(event => event.round.id)).size
      const ballotRounds = new Set(row.ballots.map(event => event.round.id)).size
      const pastDeadline = all.filter(event => event.share > 1).length
      const missed = Math.max(0, expected - songRounds) + Math.max(0, expected - ballotRounds)
      return {
        ...row,
        submitMedian,
        ballotMedian,
        pace: median(all.map(event => capped(event.share))),
        pastDeadline,
        missed,
        lateCount: pastDeadline + missed,
        // Never late counts only for a perfect season: a song and a full ballot in every
        // round (partial ballots are never recorded above), and none of it past a deadline.
        neverLate: pastDeadline === 0 && songRounds === scheduledRounds && ballotRounds === scheduledRounds,
        lastDayCount: all.filter(event => event.share > 2 / 3 && event.share <= 1).length,
        firstDayCount: all.filter(event => event.share <= 1 / 3).length,
        total: all.length,
      }
    })
    .sort((a, b) => a.pace - b.pace || a.player.name.localeCompare(b.player.name))

  const sorted = type => events.filter(event => event.type === type).sort((a, b) => a.share - b.share)
  const submissions = sorted('submission')
  const ballots = sorted('ballot')
  return {
    players,
    earliestSubmission: submissions[0] || null,
    latestSubmission: submissions[submissions.length - 1] || null,
    earliestBallot: ballots[0] || null,
    latestBallot: ballots[ballots.length - 1] || null,
    medianSubmit: median(submissions.map(event => capped(event.share))),
    medianBallot: median(ballots.map(event => capped(event.share))),
    lateCount: events.filter(event => event.share > 1).length,
    lastDayShare: events.length ? events.filter(event => event.share > 2 / 3 && event.share <= 1).length / events.length : 0,
  }
}

// Best comments: ranked by likes, not counting anyone liking their own comment.
// Comments with at least BEST_COMMENT_MIN_LIKES likes, each shown inside its whole thread:
// every comment on the same song, or on the author's side of the round thread.
export const BEST_COMMENT_MIN_LIKES = 4

export function buildBestComments(data, settings) {
  const rounds = seasonRounds(data, settings)
  const roundById = new Map(rounds.map((round, index) => [round.id, { ...round, number: index + 1 }]))
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const songById = new Map(data.songs.map(song => [song.id, song]))
  const commentById = new Map(data.comments.filter(comment => roundById.has(comment.round_id)).map(comment => [comment.id, comment]))
  const likersByComment = new Map()
  const likesReceived = new Map()
  const likesGiven = new Map()
  for (const like of data.commentLikes || []) {
    const comment = commentById.get(like.comment_id)
    if (!comment || like.player_id === comment.player_id) continue
    if (!likersByComment.has(comment.id)) likersByComment.set(comment.id, [])
    likersByComment.get(comment.id).push(like.player_id)
    likesReceived.set(comment.player_id, (likesReceived.get(comment.player_id) || 0) + 1)
    likesGiven.set(like.player_id, (likesGiven.get(like.player_id) || 0) + 1)
  }

  const comments = [...likersByComment.entries()]
    .map(([id, likerIds]) => {
      const comment = commentById.get(id)
      const song = comment.song_id ? songById.get(comment.song_id) : null
      return {
        ...comment,
        author: playerById.get(comment.player_id),
        round: roundById.get(comment.round_id),
        song,
        songSubmitter: song ? playerById.get(song.player_id) : null,
        likers: likerIds.map(likerId => playerById.get(likerId)).filter(Boolean),
      }
    })
    .filter(comment => comment.author && comment.likers.length >= BEST_COMMENT_MIN_LIKES)
    .sort((a, b) => b.likers.length - a.likers.length || String(a.created_at).localeCompare(String(b.created_at)))

  const byTime = (a, b) => String(a.created_at).localeCompare(String(b.created_at))
  for (const comment of comments) {
    const sides = sidesForRound(data.roundGroups, comment.round_id)
    const sameSide = other => !sides.isSplit || sides.sideByPlayerId[other.player_id] === sides.sideByPlayerId[comment.player_id]
    const thread = [...commentById.values()]
      .filter(other => other.round_id === comment.round_id && (other.song_id || null) === (comment.song_id || null))
      .filter(other => comment.song_id || sameSide(other))
      .sort(byTime)
    comment.thread = thread.map(other => ({
      ...other,
      author: playerById.get(other.player_id) || null,
      likers: (likersByComment.get(other.id) || []).map(likerId => playerById.get(likerId)).filter(Boolean),
      isFeatured: other.id === comment.id,
      isOp: Boolean(comment.song && other.player_id === comment.song.player_id),
    }))
  }

  const commentCounts = new Map()
  for (const comment of commentById.values()) commentCounts.set(comment.player_id, (commentCounts.get(comment.player_id) || 0) + 1)
  const top = map => {
    const [id, count] = [...map.entries()].sort((a, b) => b[1] - a[1])[0] || []
    return id && playerById.has(id) ? { player: playerById.get(id), count } : null
  }
  const mostLikedPerComment = [...likesReceived.entries()]
    .filter(([id]) => (commentCounts.get(id) || 0) >= 10 && playerById.has(id))
    .map(([id, count]) => ({ player: playerById.get(id), count, comments: commentCounts.get(id), rate: count / commentCounts.get(id) }))
    .sort((a, b) => b.rate - a.rate)[0] || null

  return {
    comments,
    totalComments: commentById.size,
    totalLikes: [...likesReceived.values()].reduce((sum, count) => sum + count, 0),
    mostLiked: top(likesReceived),
    mostGenerous: top(likesGiven),
    mostLikedPerComment,
  }
}

// Unrequited love and win trading, from the vote matrix. Points are compared per round
// the pair spent in the same pool, so players who rarely shared a side aren't penalised.
export const LOVE_MIN_SHARED_ROUNDS = 3

export function buildVoteRelationships(data, settings, limit = 8) {
  const matrix = buildVoteMatrix(data, settings)
  const { players } = matrix
  const pairs = []
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i]
      const b = players[j]
      const ab = matrix.cell(a.id, b.id)
      const ba = matrix.cell(b.id, a.id)
      if (ab.sharedRounds < LOVE_MIN_SHARED_ROUNDS || ba.sharedRounds < LOVE_MIN_SHARED_ROUNDS) continue
      pairs.push({
        a,
        b,
        ab: { ...ab, rate: ab.points / ab.sharedRounds },
        ba: { ...ba, rate: ba.points / ba.sharedRounds },
      })
    }
  }

  const unrequited = pairs
    .map(pair => (pair.ab.rate >= pair.ba.rate
      ? { from: pair.a, to: pair.b, given: pair.ab, returned: pair.ba }
      : { from: pair.b, to: pair.a, given: pair.ba, returned: pair.ab }))
    .map(row => ({ ...row, gap: row.given.rate - row.returned.rate }))
    .filter(row => row.given.points > 0)
    .sort((x, y) => y.gap - x.gap || y.given.points - x.given.points)
    .slice(0, limit)

  // Win trading rewards the weaker direction, so both players have to be pulling their weight.
  const trading = pairs
    .map(pair => ({ ...pair, mutual: Math.min(pair.ab.rate, pair.ba.rate) }))
    .filter(pair => pair.mutual > 0)
    .sort((x, y) => y.mutual - x.mutual || (y.ab.points + y.ba.points) - (x.ab.points + x.ba.points))
    .slice(0, limit)

  const leagueRate = (() => {
    let points = 0
    let rounds = 0
    for (const pair of pairs) {
      points += pair.ab.points + pair.ba.points
      rounds += pair.ab.sharedRounds + pair.ba.sharedRounds
    }
    return rounds ? points / rounds : 0
  })()

  // One scale for both cards, in raw points, so their bars can be compared directly.
  const maxPoints = Math.max(1, ...unrequited.map(row => row.given.points), ...trading.flatMap(pair => [pair.ab.points, pair.ba.points]))

  return { unrequited, trading, leagueRate, maxPoints }
}

// Does writing a note help? Each song is scored against its own pool: 1.0 is the pool's
// average song, so split and unsplit rounds compare fairly. Merged duplicates are skipped,
// since one score would cover several notes.
export const NOTE_LENGTH_BUCKETS = [
  { key: 'none', label: 'No note', min: 0, max: 0 },
  { key: 'short', label: '1–15 words', min: 1, max: 15 },
  { key: 'medium', label: '16–40 words', min: 16, max: 40 },
  { key: 'long', label: '41–80 words', min: 41, max: 80 },
  { key: 'essay', label: '81+ words', min: 81, max: Infinity },
]

const wordCount = text => {
  const trimmed = String(text || '').trim()
  return trimmed ? trimmed.split(/\s+/u).length : 0
}

export function buildNoteImpact(data, settings) {
  const results = buildSongResults(data, settings)
  const songById = new Map(data.songs.map(song => [song.id, song]))
  const poolTotals = new Map()
  const poolKey = result => `${result.round.id}|${result.side ?? 'all'}`
  for (const result of results) {
    const entry = poolTotals.get(poolKey(result)) || { points: 0, songs: 0 }
    entry.points += result.totalPoints
    entry.songs += 1
    poolTotals.set(poolKey(result), entry)
  }

  const songs = results
    .filter(result => result.memberSongIds.length === 1 && result.submitters.length === 1)
    .map(result => {
      const pool = poolTotals.get(poolKey(result))
      const average = pool.points / pool.songs
      return {
        ...result,
        player: result.submitters[0],
        words: wordCount(songById.get(result.memberSongIds[0])?.submitter_note),
        relative: average > 0 ? result.totalPoints / average : 1,
      }
    })

  const mean = list => (list.length ? list.reduce((sum, song) => sum + song.relative, 0) / list.length : null)
  const buckets = NOTE_LENGTH_BUCKETS.map(bucket => {
    const list = songs.filter(song => song.words >= bucket.min && song.words <= bucket.max)
    return { ...bucket, count: list.length, relative: mean(list) }
  })
  const withNote = songs.filter(song => song.words > 0)
  const withoutNote = songs.filter(song => song.words === 0)

  // Pearson correlation between note length and relative score, among songs with a note.
  const correlation = (() => {
    if (withNote.length < 3) return null
    const xs = withNote.map(song => Math.log(song.words))
    const ys = withNote.map(song => song.relative)
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length
    const my = ys.reduce((a, b) => a + b, 0) / ys.length
    let sxy = 0
    let sxx = 0
    let syy = 0
    xs.forEach((x, i) => {
      sxy += (x - mx) * (ys[i] - my)
      sxx += (x - mx) ** 2
      syy += (ys[i] - my) ** 2
    })
    return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null
  })()

  return {
    buckets,
    withNote: { count: withNote.length, relative: mean(withNote) },
    withoutNote: { count: withoutNote.length, relative: mean(withoutNote) },
    correlation,
    totalSongs: songs.length,
  }
}

// Note-writing habits: every song each player submitted, in round order, with its note length.
export function buildNoteHabits(data, settings) {
  const rounds = seasonRounds(data, settings)
  const roundById = new Map(rounds.map((round, index) => [round.id, { ...round, number: index + 1 }]))
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const byPlayer = new Map()
  for (const song of data.songs) {
    const round = roundById.get(song.round_id)
    if (!round || !playerById.has(song.player_id)) continue
    if (!byPlayer.has(song.player_id)) byPlayer.set(song.player_id, [])
    byPlayer.get(song.player_id).push({ id: song.id, round, title: song.title, words: wordCount(song.submitter_note) })
  }
  return [...byPlayer.entries()]
    .map(([id, songs]) => {
      songs.sort((a, b) => a.round.number - b.round.number)
      const written = songs.filter(song => song.words > 0)
      const total = written.reduce((sum, song) => sum + song.words, 0)
      return {
        player: playerById.get(id),
        songs,
        withNote: written.length,
        totalWords: total,
        averageWords: written.length ? total / written.length : 0,
        wordsPerSong: songs.length ? total / songs.length : 0,
        longest: written.reduce((best, song) => (!best || song.words > best.words ? song : best), null),
      }
    })
    .sort((a, b) => b.wordsPerSong - a.wordsPerSong || b.withNote - a.withNote || a.player.name.localeCompare(b.player.name))
}

// Comments left and comment likes handed out, per player. Liking your own comment doesn't count.
export function buildCommentActivity(data, settings) {
  const roundIds = new Set(seasonRounds(data, settings).map(round => round.id))
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const comments = data.comments.filter(comment => roundIds.has(comment.round_id))
  const authorByComment = new Map(comments.map(comment => [comment.id, comment.player_id]))
  const rows = new Map()
  const rowFor = id => {
    if (!rows.has(id)) rows.set(id, { player: playerById.get(id), comments: 0, likesGiven: 0, likesReceived: 0 })
    return rows.get(id)
  }
  for (const comment of comments) rowFor(comment.player_id).comments += 1
  for (const like of data.commentLikes || []) {
    const authorId = authorByComment.get(like.comment_id)
    if (!authorId || authorId === like.player_id) continue
    rowFor(like.player_id).likesGiven += 1
    rowFor(authorId).likesReceived += 1
  }
  return [...rows.values()]
    .filter(row => row.player)
    .sort((a, b) => b.comments - a.comments || b.likesGiven - a.likesGiven || a.player.name.localeCompare(b.player.name))
}

// Bandwagon vs. contrarian. For each ballot, the voter's pool is ranked by everyone else's
// points (the voter's own votes are left out, so nobody drags the ranking towards themselves).
// Each point scores the song's place in that ranking: 1 for the rest of the pool's favourite,
// 0 for its least favourite, ties averaged. A player's score is the point-weighted average
// across the season; 0.5 is what spreading points at random would get on average.
export function buildBandwagon(data, settings) {
  const rounds = seasonRounds(data, settings)
  const playerById = new Map(data.players.map(player => [player.id, player]))
  const isCounted = countedVoteChecker(data)
  const tallies = new Map()
  const tally = id => {
    if (!tallies.has(id)) tallies.set(id, { weighted: 0, points: 0, ballots: 0, favouritePicks: 0, ballotScores: [] })
    return tallies.get(id)
  }

  rounds.forEach((round, index) => {
    const sides = sidesForRound(data.roundGroups, round.id)
    const groups = data.duplicateGroups.filter(group => group.round_id === round.id)
    const groupIds = new Set(groups.map(group => group.id))
    const entries = buildSongEntries({
      songs: data.songs.filter(song => song.round_id === round.id),
      votes: [],
      duplicateGroups: groups,
      groupSongs: data.groupSongs.filter(row => groupIds.has(row.group_id)),
      sideByPlayerId: sides.isSplit ? sides.sideByPlayerId : null,
    })
    const entryBySongId = new Map()
    entries.forEach(entry => (entry.member_song_ids || []).forEach(songId => entryBySongId.set(songId, entry)))
    const poolOf = entry => (entry.side === 0 || entry.side === 1 ? entry.side : 'all')

    // points[entryId][voterId]
    const points = new Map()
    for (const vote of data.votes) {
      if (vote.round_id !== round.id || !isCounted(vote)) continue
      const entry = entryBySongId.get(vote.song_id)
      const value = Number(vote.points) || 0
      if (!entry || value <= 0) continue
      if (!points.has(entry.id)) points.set(entry.id, new Map())
      const byVoter = points.get(entry.id)
      byVoter.set(vote.voter_player_id, (byVoter.get(vote.voter_player_id) || 0) + value)
    }

    const voterIds = new Set([...points.values()].flatMap(byVoter => [...byVoter.keys()]))
    for (const voterId of voterIds) {
      if (!playerById.has(voterId)) continue
      const ballot = entries
        .filter(entry => points.get(entry.id)?.get(voterId))
        .map(entry => ({ entry, points: points.get(entry.id).get(voterId) }))
      if (ballot.length === 0) continue
      const pool = poolOf(ballot[0].entry)
      const eligible = entries.filter(entry => poolOf(entry) === pool && !(entry.submitterIds || []).includes(voterId))
      if (eligible.length < 2) continue
      const others = new Map(eligible.map(entry => {
        let total = 0
        for (const [id, value] of points.get(entry.id) || []) if (id !== voterId) total += value
        return [entry.id, total]
      }))
      const placeOf = entry => {
        const score = others.get(entry.id)
        let below = 0
        let tied = 0
        for (const value of others.values()) {
          if (value < score) below += 1
          else if (value === score) tied += 1
        }
        return (below + (tied - 1) / 2) / (eligible.length - 1)
      }

      const row = tally(voterId)
      const spent = ballot.reduce((sum, pick) => sum + pick.points, 0)
      const ballotScore = ballot.reduce((sum, pick) => sum + pick.points * placeOf(pick.entry), 0) / spent
      row.weighted += ballotScore * spent
      row.points += spent
      row.ballots += 1
      row.ballotScores.push({ round: { ...round, number: index + 1 }, score: ballotScore })

      // Every song on the ballot that the rest of the pool liked most (ties included) counts
      // once, so backing two co-favourites in one round counts twice.
      const best = Math.max(...others.values())
      if (best > 0) row.favouritePicks += ballot.filter(pick => others.get(pick.entry.id) === best).length
    }
  })

  const players = [...tallies.entries()]
    .filter(([, row]) => row.ballots >= 3)
    .map(([id, row]) => ({ player: playerById.get(id), ...row, score: row.weighted / row.points }))
    .sort((a, b) => b.score - a.score || a.player.name.localeCompare(b.player.name))
  const league = players.length ? players.reduce((sum, row) => sum + row.weighted, 0) / players.reduce((sum, row) => sum + row.points, 0) : 0.5
  return { players, league }
}
