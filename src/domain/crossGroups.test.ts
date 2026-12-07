import { describe, expect, it } from 'vitest'
import { createChampionship, drawGroups, groupMatches, groupStageMatchCount, phaseLabel } from './championship'
import { crossFixtures } from './roundRobin'
import { computeStandings } from './standings'
import { settings, team } from './testUtils'

const A = ['a1', 'a2', 'a3', 'a4']
const B = ['b1', 'b2', 'b3', 'b4']

describe('grupos cruzados', () => {
  it('cada time de A enfrenta cada time de B uma vez, e ninguém do próprio grupo', () => {
    const f = crossFixtures(A, B)
    expect(f).toHaveLength(16)
    const pairs = new Set(f.map((x) => [x.homeId, x.awayId].sort().join('-')))
    expect(pairs.size).toBe(16)
    for (const x of f) {
      const sides = [x.homeId[0], x.awayId[0]].sort().join('')
      expect(sides).toBe('ab')
    }
    // 4 rodadas, cada time joga uma vez por rodada
    for (let r = 1; r <= 4; r++) {
      const ts = f.filter((x) => x.round === r).flatMap((x) => [x.homeId, x.awayId])
      expect(new Set(ts).size).toBe(8)
    }
    // mando equilibrado: 2 em casa e 2 fora para cada um
    for (const t of [...A, ...B]) expect(f.filter((x) => x.homeId === t)).toHaveLength(2)
  })

  it('ida e volta dobra os jogos com mando invertido', () => {
    const f = crossFixtures(A, B, 2)
    expect(f).toHaveLength(32)
    expect(Math.max(...f.map((x) => x.round))).toBe(8)
  })

  it('cria o campeonato só com jogos A x B e C x D; tabela de cada grupo conta os jogos cruzados', () => {
    const teams = [...A, ...B, 'c1', 'c2', 'd1', 'd2'].map((id) => team(id, id[0] === 'a' || id[0] === 'c' ? 'p1' : 'p2'))
    let c = createChampionship({
      name: 'Cruzado',
      format: 'groups',
      settings: settings({ groupMode: 'cross', groupCount: 2, teamsPerGroup: 4 }),
      teams: teams.slice(0, 8),
      groups: [A, B],
    })
    expect(c.matches).toHaveLength(16)
    expect(phaseLabel(c, c.matches[0])).toBe('Grupo A x B · Rodada 1')
    // Todo jogo é Amauro x Dodô
    for (const m of c.matches) {
      const owners = [c.teams.find((t) => t.id === m.homeId)!.owner, c.teams.find((t) => t.id === m.awayId)!.owner].sort()
      expect(owners).toEqual(['p1', 'p2'])
    }
    // a1 vence todos os seus jogos
    c = { ...c, matches: c.matches.map((m) => (m.homeId === 'a1' ? { ...m, homeScore: 2, awayScore: 0 } : m.awayId === 'a1' ? { ...m, homeScore: 0, awayScore: 1 } : m)) }
    const gA = c.groups[0]
    const rows = computeStandings(gA.teamIds, groupMatches(c, gA.id))
    expect(rows[0]).toMatchObject({ teamId: 'a1', played: 4, wins: 4, points: 12 })
    const rowsB = computeStandings(c.groups[1].teamIds, groupMatches(c, c.groups[1].id))
    expect(rowsB.every((r) => r.played === 1 && r.losses === 1)).toBe(true)
  })

  it('conta os jogos da fase de grupos', () => {
    expect(groupStageMatchCount(settings({ groupMode: 'cross', groupCount: 2, teamsPerGroup: 4 }))).toBe(16)
    expect(groupStageMatchCount(settings({ groupMode: 'cross', groupCount: 4, teamsPerGroup: 3, groupLegs: 2 }))).toBe(36)
    expect(groupStageMatchCount(settings({ groupMode: 'internal', groupCount: 2, teamsPerGroup: 4 }))).toBe(12)
  })
})

describe('sorteio automático por dono', () => {
  const teams = [
    ...['a', 'b', 'c', 'd'].map((id) => team(id, 'p1')),
    ...['w', 'x', 'y', 'z'].map((id) => team(id, 'p2')),
  ]

  it('2 grupos: Amauro no A, Dodô no B', () => {
    const d = drawGroups(teams, 2, 4)
    expect(d.byOwner).toBe(true)
    expect([...d.groups[0]].sort()).toEqual(['a', 'b', 'c', 'd'])
    expect([...d.groups[1]].sort()).toEqual(['w', 'x', 'y', 'z'])
  })

  it('4 grupos: Amauro em A e C, Dodô em B e D', () => {
    const d = drawGroups(teams, 4, 2)
    expect(d.byOwner).toBe(true)
    expect([...d.groups[0], ...d.groups[2]].sort()).toEqual(['a', 'b', 'c', 'd'])
    expect([...d.groups[1], ...d.groups[3]].sort()).toEqual(['w', 'x', 'y', 'z'])
  })

  it('desequilibrado: sorteio livre', () => {
    const uneven = teams.map((t, i) => (i === 4 ? { ...t, owner: 'p1' as const } : t))
    const d = drawGroups(uneven, 2, 4)
    expect(d.byOwner).toBe(false)
    expect(d.groups.flat().sort()).toEqual(['a', 'b', 'c', 'd', 'w', 'x', 'y', 'z'])
  })
})
