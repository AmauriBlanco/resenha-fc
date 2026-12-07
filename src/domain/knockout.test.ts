import { describe, expect, it } from 'vitest'
import {
  buildStage,
  needsPenalties,
  nextPairsFromStage,
  stageKindForTies,
  suggestGroupCross,
  suggestedWinner,
  tieScore,
} from './knockout'
import type { Match } from './types'

function play(matches: Match[], id: string, h: number, a: number, pen?: [number, number]): Match[] {
  return matches.map((m) => (m.id === id ? { ...m, homeScore: h, awayScore: a, penalties: pen ? { home: pen[0], away: pen[1] } : null } : m))
}

describe('mata-mata', () => {
  it('nomeia as fases pelo número de confrontos', () => {
    expect(stageKindForTies(1)).toBe('final')
    expect(stageKindForTies(2)).toBe('sf')
    expect(stageKindForTies(4)).toBe('qf')
    expect(stageKindForTies(8)).toBe('r16')
    expect(stageKindForTies(16)).toBe('r32')
  })

  it('jogo único: vence quem fez mais gols', () => {
    const { stage, matches } = buildStage('sf', [['a', 'b']], 1)
    const tie = stage.ties[0]
    expect(matches).toHaveLength(1)
    expect(suggestedWinner(tie, matches)).toBeNull()
    expect(suggestedWinner(tie, play(matches, tie.matchIds[0], 2, 1))).toBe('a')
  })

  it('jogo único empatado: pede pênaltis e decide por eles', () => {
    const { stage, matches } = buildStage('final', [['a', 'b']], 1)
    const tie = stage.ties[0]
    const id = tie.matchIds[0]
    expect(needsPenalties(tie, matches, id, 1, 1)).toBe(true)
    expect(needsPenalties(tie, matches, id, 2, 1)).toBe(false)
    expect(suggestedWinner(tie, play(matches, id, 1, 1))).toBeNull()
    expect(suggestedWinner(tie, play(matches, id, 1, 1, [3, 4]))).toBe('b')
  })

  it('ida e volta: agregado, mando invertido na volta e sem gol fora', () => {
    const { stage, matches } = buildStage('qf', [['a', 'b']], 2)
    const tie = stage.ties[0]
    const [ida, volta] = tie.matchIds
    expect(matches.find((m) => m.id === volta)).toMatchObject({ homeId: 'b', awayId: 'a', leg: 2 })

    let ms = play(matches, ida, 2, 0) // a 2x0 b
    expect(needsPenalties(tie, ms, ida, 2, 0)).toBe(false) // a ida nunca tem pênaltis
    ms = play(ms, volta, 3, 1) // b 3x1 a -> agregado 3x3 (a fez 1 gol fora, mas não vale)
    expect(tieScore(tie, ms)).toMatchObject({ a: 3, b: 3, complete: true })
    expect(needsPenalties(tie, ms, volta, 3, 1)).toBe(true)
    expect(suggestedWinner(tie, ms)).toBeNull()

    // Pênaltis na volta: mandante (b) 5 x 4 a
    ms = play(ms, volta, 3, 1, [5, 4])
    expect(tieScore(tie, ms)).toMatchObject({ penA: 4, penB: 5 })
    expect(suggestedWinner(tie, ms)).toBe('b')
  })

  it('próxima fase: vencedor do 1º confronto x vencedor do 2º', () => {
    const { stage } = buildStage('qf', [['a', 'b'], ['c', 'd'], ['e', 'f'], ['g', 'h']], 1)
    const done = { ...stage, ties: stage.ties.map((t, i) => ({ ...t, winnerId: i % 2 ? t.bId : t.aId })) }
    expect(nextPairsFromStage(done)).toEqual([
      ['a', 'd'],
      ['e', 'h'],
    ])
  })

  it('cruzamento padrão dos grupos: 1ºA x 2ºB e 1ºB x 2ºA', () => {
    const pairs = suggestGroupCross([
      ['A1', 'A2'],
      ['B1', 'B2'],
      ['C1', 'C2'],
      ['D1', 'D2'],
    ])
    expect(pairs).toEqual([
      ['A1', 'B2'],
      ['C1', 'D2'],
      ['B1', 'A2'],
      ['D1', 'C2'],
    ])
  })

  it('cruzamento: 1 por grupo e casos irregulares', () => {
    expect(suggestGroupCross([['A1'], ['B1']])).toEqual([['A1', 'B1']])
    // 3 grupos com 2 classificados (6 times): melhores x piores
    expect(suggestGroupCross([['A1', 'A2'], ['B1', 'B2'], ['C1', 'C2']])).toEqual([
      ['A1', 'C2'],
      ['B1', 'B2'],
      ['C1', 'A2'],
    ])
  })
})
