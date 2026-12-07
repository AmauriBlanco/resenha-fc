import type { Legs } from './types'

export interface Fixture {
  homeId: string
  awayId: string
  round: number
}

/**
 * Grupos cruzados: cada time de A enfrenta cada time de B uma vez (ou duas, na ida e volta).
 * Com grupos do mesmo tamanho, cada time joga uma vez por rodada.
 */
export function crossFixtures(groupA: readonly string[], groupB: readonly string[], legs: Legs = 1): Fixture[] {
  const n = Math.max(groupA.length, groupB.length)
  const fixtures: Fixture[] = []
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < groupA.length; i++) {
      const j = (i + r) % n
      if (j >= groupB.length) continue
      // Metade das rodadas com os times pares de A em casa, a outra metade com os ímpares:
      // assim o mando fica dividido para os dois grupos.
      const aHome = r < n / 2 ? i % 2 === 0 : i % 2 === 1
      fixtures.push({ homeId: aHome ? groupA[i] : groupB[j], awayId: aHome ? groupB[j] : groupA[i], round: r + 1 })
    }
  }
  if (legs === 2) {
    const first = [...fixtures]
    for (const f of first) fixtures.push({ homeId: f.awayId, awayId: f.homeId, round: f.round + n })
  }
  return fixtures
}

/**
 * Todos contra todos (método do círculo). Com número ímpar, um time folga por rodada.
 * Ida e volta: o returno repete as rodadas com o mando invertido.
 */
export function roundRobin(teamIds: readonly string[], legs: Legs = 1): Fixture[] {
  const BYE = '__bye__'
  const ids = teamIds.length % 2 === 0 ? [...teamIds] : [...teamIds, BYE]
  const n = ids.length
  if (n < 2) return []
  const rounds = n - 1
  const fixtures: Fixture[] = []
  let rotating = ids.slice(1)

  for (let r = 0; r < rounds; r++) {
    const current = [ids[0], ...rotating]
    for (let i = 0; i < n / 2; i++) {
      const a = current[i]
      const b = current[n - 1 - i]
      if (a === BYE || b === BYE) continue
      // Cada time passa uma vez por cada posição do círculo: metade em casa, metade fora.
      // O time fixo (posição 0) alterna o mando a cada rodada.
      const swap = i === 0 && r % 2 === 1
      fixtures.push({ homeId: swap ? b : a, awayId: swap ? a : b, round: r + 1 })
    }
    rotating = [rotating[rotating.length - 1], ...rotating.slice(0, -1)]
  }

  if (legs === 2) {
    const firstLeg = [...fixtures]
    for (const f of firstLeg) {
      fixtures.push({ homeId: f.awayId, awayId: f.homeId, round: f.round + rounds })
    }
  }
  return fixtures
}
