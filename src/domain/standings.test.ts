import { describe, expect, it } from 'vitest'
import { computeStandings } from './standings'
import { match } from './testUtils'

const order = (rows: { teamId: string }[]) => rows.map((r) => r.teamId)

describe('computeStandings', () => {
  it('soma pontos: vitória 3, empate 1, derrota 0; ignora jogos sem placar', () => {
    const rows = computeStandings(['a', 'b', 'c'], [match('a', 'b', 2, 0), match('b', 'c', 1, 1), match('a', 'c', null, null)])
    expect(rows.find((r) => r.teamId === 'a')).toMatchObject({ played: 1, wins: 1, points: 3, gf: 2, ga: 0, gd: 2 })
    expect(rows.find((r) => r.teamId === 'b')).toMatchObject({ played: 2, draws: 1, losses: 1, points: 1, gd: -2 })
    // c (1 pt, saldo 0) fica à frente de b (1 pt, saldo -2)
    expect(order(rows)).toEqual(['a', 'c', 'b'])
  })

  it('desempata por vitórias antes do saldo', () => {
    // a: V 1-0, D 0-5 -> 3 pts, 1 vitória, saldo -4
    // b: três empates 0-0 -> 3 pts, 0 vitórias, saldo 0
    const ms = [match('a', 'x', 1, 0), match('a', 'y', 0, 5), match('b', 'x', 0, 0), match('b', 'y', 0, 0), match('b', 'z', 0, 0)]
    const o = order(computeStandings(['a', 'b', 'x', 'y', 'z'], ms))
    expect(o.indexOf('a')).toBeLessThan(o.indexOf('b'))
  })

  it('desempata por saldo e depois por gols pró', () => {
    // a 3-1 (saldo +2, 3 gols), b 2-0 (saldo +2, 2 gols), c 1-0 (saldo +1)
    const ms = [match('a', 'z', 3, 1), match('b', 'z', 2, 0), match('c', 'z', 1, 0)]
    expect(order(computeStandings(['a', 'b', 'c', 'z'], ms)).slice(0, 3)).toEqual(['a', 'b', 'c'])
  })

  it('confronto direto decide entre dois times empatados em tudo', () => {
    // b: D 1-2 (c), V 2-1 (x), E 1-1 (y) -> 4 pts, 1V, 4 gols pró, 4 contra
    // c: V 2-1 (b), D 1-2 (x), E 1-1 (y) -> idem
    // x: V 2-1 (c), D 1-2 (b), E 0-0 (y) -> 4 pts, 1V, saldo 0, mas só 3 gols pró
    // c venceu b no confronto direto.
    const ms = [
      match('b', 'c', 1, 2),
      match('b', 'x', 2, 1),
      match('c', 'x', 1, 2),
      match('b', 'y', 1, 1),
      match('c', 'y', 1, 1),
      match('x', 'y', 0, 0),
    ]
    expect(order(computeStandings(['b', 'c', 'x', 'y'], ms))).toEqual(['c', 'b', 'x', 'y'])
  })

  it('empate circular (mini-tabela também empata): ordem alfabética', () => {
    const ms = [match('b', 'a', 1, 0), match('a', 'c', 1, 0), match('c', 'b', 1, 0)]
    expect(order(computeStandings(['c', 'b', 'a'], ms, (id) => id.toUpperCase()))).toEqual(['a', 'b', 'c'])
  })
})
