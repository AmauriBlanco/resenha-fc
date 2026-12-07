import type { ChampTeam, Match, Settings } from './types'

export const settings = (s: Partial<Settings> = {}): Settings => ({
  groupCount: 1,
  teamsPerGroup: 4,
  groupLegs: 1,
  knockoutLegs: 1,
  finalLegs: 1,
  thirdPlace: false,
  ...s,
})

export const team = (id: string, owner: 'p1' | 'p2' = 'p1'): ChampTeam => ({ id, name: id.toUpperCase(), code: id.toUpperCase(), owner })

let n = 0
export function match(homeId: string, awayId: string, homeScore: number | null, awayScore: number | null, extra: Partial<Match> = {}): Match {
  return { id: `m${++n}`, phase: 'group', round: 1, homeId, awayId, homeScore, awayScore, goals: [], ...extra }
}
