import { describe, expect, it } from 'vitest'
import { roundRobin } from './roundRobin'

const key = (a: string, b: string) => [a, b].sort().join('-')

describe('roundRobin', () => {
  it('4 times, turno único: 6 jogos em 3 rodadas, todos se enfrentam uma vez', () => {
    const f = roundRobin(['a', 'b', 'c', 'd'])
    expect(f).toHaveLength(6)
    expect(new Set(f.map((x) => key(x.homeId, x.awayId))).size).toBe(6)
    expect(Math.max(...f.map((x) => x.round))).toBe(3)
    // Ninguém joga duas vezes na mesma rodada
    for (let r = 1; r <= 3; r++) {
      const teams = f.filter((x) => x.round === r).flatMap((x) => [x.homeId, x.awayId])
      expect(new Set(teams).size).toBe(teams.length)
    }
  })

  it('número ímpar: cada time folga uma rodada', () => {
    const f = roundRobin(['a', 'b', 'c', 'd', 'e'])
    expect(f).toHaveLength(10)
    expect(Math.max(...f.map((x) => x.round))).toBe(5)
    expect(f.every((x) => x.homeId !== '__bye__' && x.awayId !== '__bye__')).toBe(true)
  })

  it('ida e volta: dobra os jogos com mando invertido', () => {
    const f = roundRobin(['a', 'b', 'c', 'd'], 2)
    expect(f).toHaveLength(12)
    for (const x of f.slice(0, 6)) {
      expect(f.some((y) => y.homeId === x.awayId && y.awayId === x.homeId && y.round === x.round + 3)).toBe(true)
    }
  })

  it('distribui o mando de campo', () => {
    const f = roundRobin(['a', 'b', 'c', 'd', 'e', 'f'])
    for (const t of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const home = f.filter((x) => x.homeId === t).length
      expect(home).toBeGreaterThanOrEqual(2)
      expect(home).toBeLessThanOrEqual(3)
    }
  })
})
