export type DraftPair = [string, string]

export function validatePairs(pairs: DraftPair[]): string | null {
  const ids = pairs.flat()
  if (ids.some((x) => !x)) return 'Preencha todos os confrontos.'
  if (new Set(ids).size !== ids.length) return 'Há time repetido nos confrontos.'
  return null
}
