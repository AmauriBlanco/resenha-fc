import type { Match } from './types'

export interface StandingRow {
  teamId: string
  played: number
  wins: number
  draws: number
  losses: number
  gf: number
  ga: number
  gd: number
  points: number
}

export const isPlayed = (m: Match) => m.homeScore !== null && m.awayScore !== null

function blank(teamId: string): StandingRow {
  return { teamId, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, gd: 0, points: 0 }
}

function tally(teamIds: readonly string[], matches: readonly Match[]): Map<string, StandingRow> {
  const rows = new Map(teamIds.map((id) => [id, blank(id)]))
  for (const m of matches) {
    if (!isPlayed(m)) continue
    // Conta para cada lado que estiver na tabela (nos grupos cruzados o adversário é de outro grupo).
    const sides: [StandingRow | undefined, number, number][] = [
      [rows.get(m.homeId), m.homeScore!, m.awayScore!],
      [rows.get(m.awayId), m.awayScore!, m.homeScore!],
    ]
    for (const [r, gf, ga] of sides) {
      if (!r) continue
      r.played++
      r.gf += gf
      r.ga += ga
      if (gf > ga) {
        r.wins++
        r.points += 3
      } else if (gf < ga) r.losses++
      else {
        r.draws++
        r.points++
      }
    }
  }
  for (const r of rows.values()) r.gd = r.gf - r.ga
  return rows
}

/**
 * Classificação de um grupo.
 * Desempate: pontos > vitórias > saldo > gols pró > confronto direto.
 * O confronto direto é uma "mini-tabela" só com os jogos entre os times empatados
 * (pontos, saldo e gols pró entre eles). Se ainda empatar, ordem alfabética do nome.
 */
export function computeStandings(
  teamIds: readonly string[],
  matches: readonly Match[],
  nameOf: (id: string) => string = (id) => id,
): StandingRow[] {
  const rows = [...tally(teamIds, matches).values()]
  const primary = (a: StandingRow, b: StandingRow) =>
    b.points - a.points || b.wins - a.wins || b.gd - a.gd || b.gf - a.gf
  rows.sort(primary)

  const result: StandingRow[] = []
  let i = 0
  while (i < rows.length) {
    let j = i + 1
    while (j < rows.length && primary(rows[i], rows[j]) === 0) j++
    const tied = rows.slice(i, j)
    if (tied.length > 1) {
      const ids = new Set(tied.map((r) => r.teamId))
      const h2hMatches = matches.filter((m) => ids.has(m.homeId) && ids.has(m.awayId))
      const h2h = tally([...ids], h2hMatches)
      tied.sort((a, b) => {
        const x = h2h.get(a.teamId)!
        const y = h2h.get(b.teamId)!
        return (
          y.points - x.points ||
          y.gd - x.gd ||
          y.gf - x.gf ||
          nameOf(a.teamId).localeCompare(nameOf(b.teamId), 'pt-BR')
        )
      })
    }
    result.push(...tied)
    i = j
  }
  return result
}
