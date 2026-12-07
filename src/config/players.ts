// Os dois donos das seleções. Usado no placar geral, nos filtros e na premiação.
export const PLAYERS = {
  p1: { id: 'p1', name: 'Amauro' },
  p2: { id: 'p2', name: 'Dodô' },
} as const

export type PlayerId = keyof typeof PLAYERS

export const VERSUS_LABEL = `${PLAYERS.p1.name} x ${PLAYERS.p2.name}`
