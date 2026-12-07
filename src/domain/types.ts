// Modelo de dados do Resenha FC.
// Tudo é serializável em JSON (vai para o localStorage, para o backup e, depois, para o Firestore).

export type Owner = 'p1' | 'p2'
export type Legs = 1 | 2
export type Format = 'groups' | 'knockout'
export type GoalType = 'normal' | 'penalty' | 'own'
export type Side = 'home' | 'away'

/** Uma seleção (da lista pronta) ou um time personalizado. */
export interface Team {
  id: string
  name: string
  /** Sigla de 3 letras, usada em espaços pequenos. */
  code: string
  /** Código da bandeira (arquivo em public/flags). Times personalizados não têm. */
  flag?: string
  /** Cor do escudo de times personalizados. */
  color?: string
  custom?: boolean
}

/** Seleção dentro de um campeonato, com o dono (Amauro ou Dodô). */
export interface ChampTeam extends Team {
  owner: Owner
}

export interface Goal {
  id: string
  /** Lado que recebe o gol no placar. Num gol contra, o jogador é do outro lado. */
  side: Side
  playerId: string
  type: GoalType
  assistId?: string | null
}

export interface Penalties {
  home: number
  away: number
}

export interface Match {
  id: string
  phase: 'group' | 'knockout'
  groupId?: string
  /** Grupos cruzados: o grupo adversário (o time da casa é do `groupId` ou deste). */
  crossGroupId?: string
  stageId?: string
  tieId?: string
  leg?: 1 | 2
  /** Rodada (fase de grupos). */
  round: number
  homeId: string
  awayId: string
  homeScore: number | null
  awayScore: number | null
  /** Disputa de pênaltis, só no jogo que decide o confronto. */
  penalties?: Penalties | null
  goals: Goal[]
  playedAt?: string | null
}

export interface Group {
  id: string
  name: string
  teamIds: string[]
}

/** Confronto de mata-mata (1 ou 2 jogos). O time A tem o mando no jogo de ida. */
export interface Tie {
  id: string
  aId: string
  bId: string
  matchIds: string[]
  /** Quem avança, confirmado por nós. */
  winnerId?: string | null
}

export type StageKind = 'r64' | 'r32' | 'r16' | 'qf' | 'sf' | 'final' | 'third'

export interface Stage {
  id: string
  kind: StageKind
  name: string
  legs: Legs
  ties: Tie[]
}

/**
 * cross: cada grupo enfrenta só o grupo par dele (A x B, C x D...). Padrão: o Amauro fica
 *        nos grupos A, C... e o Dodô nos grupos B, D..., então todo jogo é Amauro x Dodô.
 * internal: todos contra todos dentro do próprio grupo.
 */
export type GroupMode = 'cross' | 'internal'

export interface Settings {
  groupMode?: GroupMode
  groupCount: number
  teamsPerGroup: number
  groupLegs: Legs
  knockoutLegs: Legs
  finalLegs: Legs
  thirdPlace: boolean
  /** Quantas seleções de cada grupo passam para o mata-mata (sugestão; dá para mudar na hora). */
  qualifiersPerGroup?: number
}

export interface Championship {
  id: string
  name: string
  format: Format
  status: 'active' | 'finished'
  createdAt: string
  finishedAt?: string | null
  settings: Settings
  teams: ChampTeam[]
  groups: Group[]
  stages: Stage[]
  matches: Match[]
}

/** Jogador cadastrado na hora do gol. Fica ligado à seleção (para o autocomplete). */
export interface Player {
  id: string
  name: string
  teamId: string
}

export interface DB {
  version: 1
  championships: Championship[]
  players: Player[]
  customTeams: Team[]
}

export const emptyDB = (): DB => ({ version: 1, championships: [], players: [], customTeams: [] })
