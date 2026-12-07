import { describe, expect, it } from 'vitest'
import { defaultQualifiers, qualifierOptions } from './championship'
import { settings } from './testUtils'

describe('classificados por grupo', () => {
  it('só oferece quantidades que fecham a chave', () => {
    expect(qualifierOptions(2, 4)).toEqual([1, 2, 4]) // 2, 4 ou 8 no mata-mata
    expect(qualifierOptions(4, 4)).toEqual([1, 2, 4]) // 4, 8 ou 16
    expect(qualifierOptions(8, 4)).toEqual([1, 2, 4]) // 8, 16 ou 32
    expect(qualifierOptions(2, 3)).toEqual([1, 2])
    expect(qualifierOptions(3, 4)).toEqual([]) // 3, 6, 9, 12: nunca fecha
    expect(qualifierOptions(6, 8)).toEqual([])
  })

  it('usa o valor escolhido; senão 2; senão o que der', () => {
    expect(defaultQualifiers(settings({ groupCount: 2, teamsPerGroup: 4, qualifiersPerGroup: 4 }))).toBe(4)
    expect(defaultQualifiers(settings({ groupCount: 2, teamsPerGroup: 4 }))).toBe(2)
    // valor que deixou de valer (ex.: mudou o nº de times) volta para o padrão
    expect(defaultQualifiers(settings({ groupCount: 2, teamsPerGroup: 2, qualifiersPerGroup: 4 }))).toBe(2)
    expect(defaultQualifiers(settings({ groupCount: 1, teamsPerGroup: 8 }))).toBe(2)
  })
})
