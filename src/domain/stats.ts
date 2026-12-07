import { phaseKey, podium, teamOf } from './championship'
import { isPlayed } from './standings'
import type { Championship, Goal, Match, Owner, Player } from './types'

export interface GoalFilters {
  championshipId?: string | 'all'
  /** id da seleção (vale entre campeonatos: 'br' é o Brasil em todos). */
  teamId?: string | 'all'
  phase?: string | 'all'
  owner?: Owner | 'all'
}

export interface GoalRecord {
  champ: Championship
  match: Match
  goal: Goal
  /** Time do jogador que marcou (num gol contra, o adversário de quem recebeu o gol). */
  scorerTeamId: string
  owner: Owner | undefined
  phase: string
}

export function scorerTeamId(m: Match, g: Goal): string {
  const credited = g.side === 'home' ? m.homeId : m.awayId
  const other = g.side === 'home' ? m.awayId : m.homeId
  return g.type === 'own' ? other : credited
}

export function goalRecords(champs: readonly Championship[], f: GoalFilters = {}): GoalRecord[] {
  const out: GoalRecord[] = []
  for (const c of champs) {
    if (f.championshipId && f.championshipId !== 'all' && c.id !== f.championshipId) continue
    for (const m of c.matches) {
      if (!isPlayed(m)) continue
      const phase = phaseKey(c, m)
      if (f.phase && f.phase !== 'all' && phase !== f.phase) continue
      for (const g of m.goals) {
        const tId = scorerTeamId(m, g)
        const owner = teamOf(c, tId)?.owner
        if (f.teamId && f.teamId !== 'all' && tId !== f.teamId) continue
        if (f.owner && f.owner !== 'all' && owner !== f.owner) continue
        out.push({ champ: c, match: m, goal: g, scorerTeamId: tId, owner, phase })
      }
    }
  }
  return out
}

export interface RankingRow {
  playerId: string
  name: string
  teamId: string
  value: number
  penalties: number
  /** Em quantos campeonatos o jogador aparece neste ranking. */
  champs: number
}

function rank(entries: { playerId: string; teamId: string; champId: string; penalty: boolean }[], players: readonly Player[]): RankingRow[] {
  const byPlayer = new Map<string, RankingRow & { champSet: Set<string> }>()
  for (const e of entries) {
    let row = byPlayer.get(e.playerId)
    if (!row) {
      const p = players.find((x) => x.id === e.playerId)
      row = { playerId: e.playerId, name: p?.name ?? '?', teamId: p?.teamId ?? e.teamId, value: 0, penalties: 0, champs: 0, champSet: new Set() }
      byPlayer.set(e.playerId, row)
    }
    row.value++
    if (e.penalty) row.penalties++
    row.champSet.add(e.champId)
  }
  return [...byPlayer.values()]
    .map(({ champSet, ...r }) => ({ ...r, champs: champSet.size }))
    .sort((a, b) => b.value - a.value || a.penalties - b.penalties || a.name.localeCompare(b.name, 'pt-BR'))
}

/** Artilharia: gol contra não conta. (Pênaltis da disputa nunca viram "gol" no sistema.) */
export function scorersRanking(records: readonly GoalRecord[], players: readonly Player[]): RankingRow[] {
  return rank(
    records
      .filter((r) => r.goal.type !== 'own')
      .map((r) => ({ playerId: r.goal.playerId, teamId: r.scorerTeamId, champId: r.champ.id, penalty: r.goal.type === 'penalty' })),
    players,
  )
}

export function assistsRanking(records: readonly GoalRecord[], players: readonly Player[]): RankingRow[] {
  return rank(
    records
      .filter((r) => r.goal.type !== 'own' && r.goal.assistId)
      .map((r) => ({ playerId: r.goal.assistId!, teamId: r.scorerTeamId, champId: r.champ.id, penalty: false })),
    players,
  )
}

/** Primeiros colocados (pode haver empate). */
export function leaders(rows: readonly RankingRow[]): RankingRow[] {
  if (!rows.length) return []
  return rows.filter((r) => r.value === rows[0].value)
}

export interface TeamTotals {
  teamId: string
  played: number
  gf: number
  ga: number
}

export function teamTotals(c: Championship): TeamTotals[] {
  const map = new Map(c.teams.map((t) => [t.id, { teamId: t.id, played: 0, gf: 0, ga: 0 }]))
  for (const m of c.matches) {
    if (!isPlayed(m)) continue
    const h = map.get(m.homeId)
    const a = map.get(m.awayId)
    if (h) {
      h.played++
      h.gf += m.homeScore!
      h.ga += m.awayScore!
    }
    if (a) {
      a.played++
      a.gf += m.awayScore!
      a.ga += m.homeScore!
    }
  }
  return [...map.values()]
}

export interface DuelStats {
  matches: number
  p1Wins: number
  p2Wins: number
  draws: number
  p1Goals: number
  p2Goals: number
}

/**
 * Confronto Amauro x Dodô: jogos entre seleções de donos diferentes.
 * Decisão por pênaltis conta como empate no jogo.
 */
export function duelStats(champs: readonly Championship[]): DuelStats {
  const s: DuelStats = { matches: 0, p1Wins: 0, p2Wins: 0, draws: 0, p1Goals: 0, p2Goals: 0 }
  for (const c of champs) {
    for (const m of c.matches) {
      if (!isPlayed(m)) continue
      const ho = teamOf(c, m.homeId)?.owner
      const ao = teamOf(c, m.awayId)?.owner
      if (!ho || !ao || ho === ao) continue
      const p1 = ho === 'p1' ? m.homeScore! : m.awayScore!
      const p2 = ho === 'p1' ? m.awayScore! : m.homeScore!
      s.matches++
      s.p1Goals += p1
      s.p2Goals += p2
      if (p1 > p2) s.p1Wins++
      else if (p2 > p1) s.p2Wins++
      else s.draws++
    }
  }
  return s
}

export function titles(champs: readonly Championship[]): Record<Owner, number> {
  const t: Record<Owner, number> = { p1: 0, p2: 0 }
  for (const c of champs) {
    if (c.status !== 'finished') continue
    const owner = teamOf(c, podium(c).champion)?.owner
    if (owner) t[owner]++
  }
  return t
}

export interface Awards {
  champion: string | null
  vice: string | null
  third: string | null
  topScorers: RankingRow[]
  topAssists: RankingRow[]
  bestAttack: { teamId: string; gf: number; played: number }[]
  /** Melhor defesa: menor média de gols sofridos por jogo (quem joga menos não leva vantagem). */
  bestDefense: { teamId: string; ga: number; played: number; avg: number }[]
  duel: DuelStats
}

export function computeAwards(c: Championship, players: readonly Player[]): Awards {
  const recs = goalRecords([c])
  const totals = teamTotals(c).filter((t) => t.played > 0)
  const maxGf = Math.max(0, ...totals.map((t) => t.gf))
  const withAvg = totals.map((t) => ({ ...t, avg: t.ga / t.played }))
  const minAvg = Math.min(Infinity, ...withAvg.map((t) => t.avg))
  return {
    ...podium(c),
    topScorers: leaders(scorersRanking(recs, players)),
    topAssists: leaders(assistsRanking(recs, players)),
    bestAttack: totals.filter((t) => t.gf === maxGf && maxGf > 0),
    bestDefense: withAvg.filter((t) => t.avg === minAvg),
    duel: duelStats([c]),
  }
}
