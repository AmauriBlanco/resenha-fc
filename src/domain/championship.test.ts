import { describe, expect, it } from 'vitest'
import {
  addKnockoutStage,
  advanceState,
  canRemoveLastStage,
  createChampionship,
  podium,
  removeLastStage,
} from './championship'
import { suggestedWinner } from './knockout'
import { computeAwards, duelStats, goalRecords, scorersRanking, assistsRanking, titles } from './stats'
import { settings, team } from './testUtils'
import type { Championship, Goal, Player } from './types'

function setScore(c: Championship, matchId: string, h: number, a: number, goals: Goal[] = [], pen?: [number, number]): Championship {
  return {
    ...c,
    matches: c.matches.map((m) =>
      m.id === matchId ? { ...m, homeScore: h, awayScore: a, goals, penalties: pen ? { home: pen[0], away: pen[1] } : null } : m,
    ),
  }
}

/** Confirma, em todos os confrontos da última fase, o vencedor sugerido. */
function confirmAll(c: Championship): Championship {
  return {
    ...c,
    stages: c.stages.map((s) => ({ ...s, ties: s.ties.map((t) => ({ ...t, winnerId: t.winnerId ?? suggestedWinner(t, c.matches) })) })),
  }
}

/** Joga todos os jogos ainda sem placar: o mandante vence por 1 a 0. */
function playAllHomeWins(c: Championship): Championship {
  return { ...c, matches: c.matches.map((m) => (m.homeScore === null ? { ...m, homeScore: 1, awayScore: 0 } : m)) }
}

describe('campeonato com grupos', () => {
  const teams = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id, i) => team(id, i % 2 ? 'p2' : 'p1'))
  const make = () =>
    createChampionship({
      name: ' Copa Teste ',
      format: 'groups',
      settings: settings({ groupCount: 2, teamsPerGroup: 4, thirdPlace: true }),
      teams,
      groups: [
        ['a', 'b', 'c', 'd'],
        ['e', 'f', 'g', 'h'],
      ],
    })

  it('gera grupos e jogos', () => {
    const c = make()
    expect(c.name).toBe('Copa Teste')
    expect(c.groups.map((g) => g.name)).toEqual(['Grupo A', 'Grupo B'])
    expect(c.matches).toHaveLength(12)
    expect(advanceState(c).kind).toBe('groups-to-knockout')
  })

  it('fluxo completo: semi, final, 3º lugar e pódio', () => {
    let c = make()
    c = playAllHomeWins(c)
    c = addKnockoutStage(c, [
      ['a', 'f'],
      ['e', 'b'],
    ])
    expect(c.stages[0]).toMatchObject({ kind: 'sf', name: 'Semifinal' })
    expect(advanceState(c).kind).toBe('waiting')
    expect(canRemoveLastStage(c)).toBe(true)

    c = playAllHomeWins(c) // a e e vencem
    expect(canRemoveLastStage(c)).toBe(false)
    c = confirmAll(c)
    const st = advanceState(c)
    expect(st.kind).toBe('next-stage')

    c = addKnockoutStage(c, [['a', 'e']])
    expect(c.stages.map((s) => s.kind)).toEqual(['sf', 'final', 'third'])
    const third = c.stages[2]
    expect([third.ties[0].aId, third.ties[0].bId]).toEqual(['f', 'b'])

    // Remover a final remove junto o 3º lugar
    expect(canRemoveLastStage(c)).toBe(true)
    expect(removeLastStage(c).stages.map((s) => s.kind)).toEqual(['sf'])

    const finalMatch = c.stages[1].ties[0].matchIds[0]
    c = setScore(c, finalMatch, 2, 2, [], [3, 5]) // e vence nos pênaltis
    c = playAllHomeWins(c) // 3º: f vence
    expect(advanceState(c).kind).toBe('waiting')
    c = confirmAll(c)
    expect(advanceState(c).kind).toBe('finish')
    expect(podium(c)).toEqual({ champion: 'e', vice: 'a', third: 'f' })
  })
})

describe('mata-mata direto', () => {
  it('cria a chave e não deixa remover a primeira fase', () => {
    const c = createChampionship({
      name: 'Mata',
      format: 'knockout',
      settings: settings({ knockoutLegs: 2, finalLegs: 1 }),
      teams: ['a', 'b', 'c', 'd'].map((id) => team(id)),
      bracket: [
        ['a', 'b'],
        ['c', 'd'],
      ],
    })
    expect(c.stages).toHaveLength(1)
    expect(c.stages[0].legs).toBe(2)
    expect(c.matches).toHaveLength(4)
    expect(canRemoveLastStage(c)).toBe(false)
  })
})

describe('estatísticas', () => {
  const players: Player[] = [
    { id: 'p_neymar', name: 'Neymar', teamId: 'a' },
    { id: 'p_vini', name: 'Vini', teamId: 'a' },
    { id: 'p_messi', name: 'Messi', teamId: 'b' },
    { id: 'p_zagueiro', name: 'Zagueiro', teamId: 'b' },
  ]

  function scenario() {
    let c = createChampionship({
      name: 'X',
      format: 'knockout',
      settings: settings(),
      teams: [team('a', 'p1'), team('b', 'p2')],
      bracket: [['a', 'b']],
    })
    const mid = c.matches[0].id
    // a 3 x 1 b: Neymar (pênalti), Neymar (assist. Vini), gol contra do Zagueiro; Messi para b.
    c = setScore(c, mid, 3, 1, [
      { id: 'g1', side: 'home', playerId: 'p_neymar', type: 'penalty' },
      { id: 'g2', side: 'home', playerId: 'p_neymar', type: 'normal', assistId: 'p_vini' },
      { id: 'g3', side: 'home', playerId: 'p_zagueiro', type: 'own' },
      { id: 'g4', side: 'away', playerId: 'p_messi', type: 'normal' },
    ])
    return confirmAll({ ...c, status: 'finished' as const })
  }

  it('artilharia ignora gol contra; gol contra é creditado ao time do jogador', () => {
    const c = scenario()
    const recs = goalRecords([c])
    expect(recs.find((r) => r.goal.id === 'g3')!.scorerTeamId).toBe('b')
    const ranking = scorersRanking(recs, players)
    expect(ranking.map((r) => [r.name, r.value, r.penalties])).toEqual([
      ['Neymar', 2, 1],
      ['Messi', 1, 0],
    ])
    expect(assistsRanking(recs, players).map((r) => [r.name, r.value])).toEqual([['Vini', 1]])
  })

  it('filtros por dono, seleção e fase', () => {
    const c = scenario()
    expect(goalRecords([c], { owner: 'p2' }).map((r) => r.goal.id)).toEqual(['g3', 'g4'])
    expect(goalRecords([c], { teamId: 'a' })).toHaveLength(2)
    expect(goalRecords([c], { phase: 'final' })).toHaveLength(4)
    expect(goalRecords([c], { phase: 'group' })).toHaveLength(0)
  })

  it('premiação, confronto Amauro x Dodô e títulos', () => {
    const c = scenario()
    const aw = computeAwards(c, players)
    expect(aw.champion).toBe('a')
    expect(aw.vice).toBe('b')
    expect(aw.topScorers.map((r) => r.name)).toEqual(['Neymar'])
    expect(aw.bestAttack.map((t) => t.teamId)).toEqual(['a'])
    expect(aw.bestDefense.map((t) => t.teamId)).toEqual(['a'])
    expect(duelStats([c])).toEqual({ matches: 1, p1Wins: 1, p2Wins: 0, draws: 0, p1Goals: 3, p2Goals: 1 })
    expect(titles([c])).toEqual({ p1: 1, p2: 0 })
  })
})
