import { uid } from './ids'
import { buildStage, stageDone, stageKindForTies, tieLoser, type Pair } from './knockout'
import { crossFixtures, roundRobin, type Fixture } from './roundRobin'
import { isPlayed } from './standings'
import type { ChampTeam, Championship, Format, Group, Match, Owner, Settings, Stage } from './types'
import { isPowerOfTwo, shuffle } from './ids'

export const GROUP_LETTERS = 'ABCDEFGHIJKLMNOP'

export interface NewChampionshipInput {
  name: string
  format: Format
  settings: Settings
  teams: ChampTeam[]
  /** Formato grupos: ids dos times em cada grupo. */
  groups?: string[][]
  /** Mata-mata direto: ordem da chave (1º x 2º, 3º x 4º...). */
  bracket?: Pair[]
}

export function createChampionship(input: NewChampionshipInput): Championship {
  const base: Championship = {
    id: uid('c_'),
    name: input.name.trim(),
    format: input.format,
    status: 'active',
    createdAt: new Date().toISOString(),
    finishedAt: null,
    settings: input.settings,
    teams: input.teams,
    groups: [],
    stages: [],
    matches: [],
  }

  if (input.format === 'groups') {
    const groups: Group[] = (input.groups ?? []).map((teamIds, i) => ({
      id: uid('g_'),
      name: `Grupo ${GROUP_LETTERS[i]}`,
      teamIds,
    }))
    const legs = input.settings.groupLegs
    const toMatch = (f: Fixture, groupId: string, crossGroupId?: string): Match => ({
      id: uid('m_'),
      phase: 'group',
      groupId,
      ...(crossGroupId ? { crossGroupId } : {}),
      round: f.round,
      homeId: f.homeId,
      awayId: f.awayId,
      homeScore: null,
      awayScore: null,
      goals: [],
    })
    const matches: Match[] = []
    if (input.settings.groupMode === 'cross') {
      for (let i = 0; i < groups.length; i += 2) {
        const A = groups[i]
        const B = groups[i + 1]
        if (B) matches.push(...crossFixtures(A.teamIds, B.teamIds, legs).map((f) => toMatch(f, A.id, B.id)))
        else matches.push(...roundRobin(A.teamIds, legs).map((f) => toMatch(f, A.id))) // grupo sem par
      }
    } else {
      for (const g of groups) matches.push(...roundRobin(g.teamIds, legs).map((f) => toMatch(f, g.id)))
    }
    return { ...base, groups, matches }
  }

  return addKnockoutStage(base, input.bracket ?? [])
}

/** Quantidades de classificados por grupo que fecham uma chave (2, 4, 8, 16 ou 32 times). */
export function qualifierOptions(groupCount: number, teamsPerGroup: number): number[] {
  return Array.from({ length: teamsPerGroup }, (_, i) => i + 1).filter((n) => isPowerOfTwo(n * groupCount) && n * groupCount <= 32)
}

/** Classificados por grupo deste campeonato: o escolhido na criação ou, se não houver, 2 (ou o mais próximo que fecha a chave). */
export function defaultQualifiers(s: Settings): number {
  const opts = qualifierOptions(s.groupCount, s.teamsPerGroup)
  if (s.qualifiersPerGroup && opts.includes(s.qualifiersPerGroup)) return s.qualifiersPerGroup
  if (opts.includes(2)) return 2
  return opts.filter((n) => n < 2).pop() ?? opts[0] ?? Math.min(2, s.teamsPerGroup)
}

/** Jogos que contam para a tabela de um grupo (inclui os jogos cruzados contra o grupo par). */
export function groupMatches(c: Championship, groupId: string): Match[] {
  const g = c.groups.find((x) => x.id === groupId)
  if (!g) return []
  const ids = new Set(g.teamIds)
  return c.matches.filter((m) => m.phase === 'group' && (ids.has(m.homeId) || ids.has(m.awayId)))
}

/** Quantos jogos a fase de grupos terá com essas regras. */
export function groupStageMatchCount(s: Settings): number {
  const ids = (p: string) => Array.from({ length: s.teamsPerGroup }, (_, i) => p + i)
  if (s.groupMode === 'cross') {
    const pairs = Math.floor(s.groupCount / 2)
    const leftover = s.groupCount % 2
    return pairs * crossFixtures(ids('a'), ids('b'), s.groupLegs).length + leftover * roundRobin(ids('a'), s.groupLegs).length
  }
  return s.groupCount * roundRobin(ids('a'), s.groupLegs).length
}

/**
 * Sorteio automático dos grupos.
 * Por dono (quando dá): seleções do Amauro nos grupos A, C, E...; do Dodô nos grupos B, D, F...
 * Precisa de nº par de grupos e de cada um ter metade das seleções. Senão, sorteio livre.
 */
export function drawGroups(
  teams: readonly { id: string; owner: Owner }[],
  groupCount: number,
  perGroup: number,
  random: () => number = Math.random,
): { groups: string[][]; byOwner: boolean } {
  const half = (groupCount / 2) * perGroup
  const p1 = shuffle(teams.filter((t) => t.owner === 'p1').map((t) => t.id), random)
  const p2 = shuffle(teams.filter((t) => t.owner === 'p2').map((t) => t.id), random)
  if (groupCount % 2 === 0 && p1.length === half && p2.length === half) {
    const groups = Array.from({ length: groupCount }, (_, g) => {
      const src = g % 2 === 0 ? p1 : p2
      const k = Math.floor(g / 2)
      return src.slice(k * perGroup, (k + 1) * perGroup)
    })
    return { groups, byOwner: true }
  }
  const all = shuffle(teams.map((t) => t.id), random)
  return { groups: Array.from({ length: groupCount }, (_, g) => all.slice(g * perGroup, (g + 1) * perGroup)), byOwner: false }
}

/** A fase principal atual do mata-mata (ignora a disputa de 3º). */
export function currentStage(c: Championship): Stage | undefined {
  return [...c.stages].reverse().find((s) => s.kind !== 'third')
}

export const thirdPlaceStage = (c: Championship) => c.stages.find((s) => s.kind === 'third')

/**
 * Cria a próxima fase de mata-mata. Se for a final e houver disputa de 3º lugar,
 * cria também o jogo de 3º com os perdedores da semifinal.
 */
export function addKnockoutStage(c: Championship, pairs: readonly Pair[]): Championship {
  const kind = stageKindForTies(pairs.length)
  const legs = kind === 'final' ? c.settings.finalLegs : c.settings.knockoutLegs
  const { stage, matches } = buildStage(kind, pairs, legs)
  const stages = [...c.stages, stage]
  const allMatches = [...c.matches, ...matches]

  const prev = currentStage(c)
  if (kind === 'final' && c.settings.thirdPlace && prev?.kind === 'sf' && stageDone(prev)) {
    const losers = prev.ties.map(tieLoser) as string[]
    const third = buildStage('third', [[losers[0], losers[1]]], c.settings.finalLegs)
    stages.push(third.stage)
    allMatches.push(...third.matches)
  }
  return { ...c, stages, matches: allMatches }
}

/** Remove a última fase criada (só se nenhum jogo dela tiver resultado). */
export function canRemoveLastStage(c: Championship): boolean {
  const last = currentStage(c)
  if (!last) return false
  // No mata-mata direto, a primeira fase é a própria chave sorteada: não se remove.
  if (c.format === 'knockout' && c.stages.filter((s) => s.kind !== 'third').length === 1) return false
  const ids = new Set(
    c.stages.filter((s) => s === last || (last.kind === 'final' && s.kind === 'third')).flatMap((s) => s.ties.flatMap((t) => t.matchIds)),
  )
  return c.status === 'active' && c.matches.filter((m) => ids.has(m.id)).every((m) => !isPlayed(m))
}

export function removeLastStage(c: Championship): Championship {
  const last = currentStage(c)
  if (!last) return c
  const drop = new Set<string>([last.id])
  if (last.kind === 'final') c.stages.filter((s) => s.kind === 'third').forEach((s) => drop.add(s.id))
  return {
    ...c,
    stages: c.stages.filter((s) => !drop.has(s.id)),
    matches: c.matches.filter((m) => !m.stageId || !drop.has(m.stageId)),
  }
}

export type AdvanceState =
  | { kind: 'groups-to-knockout' }
  | { kind: 'next-stage'; from: Stage }
  | { kind: 'finish' }
  | { kind: 'waiting'; reason: string }
  | { kind: 'finished' }

/** O que dá para fazer agora no campeonato. */
export function advanceState(c: Championship): AdvanceState {
  if (c.status === 'finished') return { kind: 'finished' }
  const stage = currentStage(c)
  if (!stage) {
    if (c.format === 'groups') return { kind: 'groups-to-knockout' }
    return { kind: 'waiting', reason: 'Chave vazia' }
  }
  if (!stageDone(stage)) return { kind: 'waiting', reason: `Confirme quem avança em todos os confrontos da ${stage.name.toLowerCase()}.` }
  if (stage.kind === 'final') {
    const third = thirdPlaceStage(c)
    if (third && !stageDone(third)) return { kind: 'waiting', reason: 'Falta confirmar a disputa de 3º lugar.' }
    return { kind: 'finish' }
  }
  return { kind: 'next-stage', from: stage }
}

export interface Podium {
  champion: string | null
  vice: string | null
  third: string | null
}

export function podium(c: Championship): Podium {
  const final = c.stages.find((s) => s.kind === 'final')
  const third = thirdPlaceStage(c)
  const ft = final?.ties[0]
  return {
    champion: ft?.winnerId ?? null,
    vice: ft ? tieLoser(ft) : null,
    third: third?.ties[0]?.winnerId ?? null,
  }
}

export const teamOf = (c: Championship, id: string | null | undefined) =>
  id ? c.teams.find((t) => t.id === id) : undefined

/** Rótulo da fase de um jogo: "Grupo A · Rodada 2", "Semifinal · Ida"... */
export function phaseLabel(c: Championship, m: Match): string {
  if (m.phase === 'group') {
    const g = c.groups.find((x) => x.id === m.groupId)
    const g2 = m.crossGroupId ? c.groups.find((x) => x.id === m.crossGroupId) : undefined
    const name = g2 ? `${g?.name ?? 'Grupo'} x ${g2.name.replace('Grupo ', '')}` : (g?.name ?? 'Grupo')
    return `${name} · Rodada ${m.round}`
  }
  const s = c.stages.find((x) => x.id === m.stageId)
  if (!s) return 'Mata-mata'
  return s.legs === 2 ? `${s.name} · ${m.leg === 1 ? 'Ida' : 'Volta'}` : s.name
}

/** Chave usada no filtro "por fase". */
export const phaseKey = (c: Championship, m: Match): string =>
  m.phase === 'group' ? 'group' : (c.stages.find((s) => s.id === m.stageId)?.kind ?? 'knockout')

export const PHASE_FILTERS: { key: string; label: string }[] = [
  { key: 'group', label: 'Fase de grupos' },
  { key: 'r64', label: '32 avos' },
  { key: 'r32', label: '16 avos' },
  { key: 'r16', label: 'Oitavas' },
  { key: 'qf', label: 'Quartas' },
  { key: 'sf', label: 'Semifinal' },
  { key: 'third', label: '3º lugar' },
  { key: 'final', label: 'Final' },
]

export function formatLabel(c: Pick<Championship, 'format' | 'settings'>): string {
  if (c.format === 'groups') {
    const cross = c.settings.groupMode === 'cross' ? ' cruzados' : ''
    return `${c.settings.groupCount} grupo${c.settings.groupCount > 1 ? 's' : ''}${cross} de ${c.settings.teamsPerGroup} + mata-mata`
  }
  return 'Mata-mata'
}

export function progress(c: Championship) {
  const total = c.matches.length
  const played = c.matches.filter(isPlayed).length
  return { total, played, pct: total ? Math.round((played / total) * 100) : 0 }
}

/** Fase atual, em texto curto, para os cards da lista. */
export function currentPhaseLabel(c: Championship): string {
  if (c.status === 'finished') return 'Finalizado'
  const s = currentStage(c)
  if (s) return s.name
  return c.format === 'groups' ? 'Fase de grupos' : 'Mata-mata'
}
