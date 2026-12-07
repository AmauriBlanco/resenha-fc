import { uid } from './ids'
import { isPlayed } from './standings'
import type { Legs, Match, Stage, StageKind, Tie } from './types'

export const STAGE_NAMES: Record<StageKind, string> = {
  r64: '32 avos de final',
  r32: '16 avos de final',
  r16: 'Oitavas de final',
  qf: 'Quartas de final',
  sf: 'Semifinal',
  final: 'Final',
  third: 'Disputa de 3º lugar',
}

/** Nome da fase pelo número de confrontos (1 = final, 2 = semi, 4 = quartas...). */
export function stageKindForTies(ties: number): StageKind {
  switch (ties) {
    case 1:
      return 'final'
    case 2:
      return 'sf'
    case 4:
      return 'qf'
    case 8:
      return 'r16'
    case 16:
      return 'r32'
    default:
      return 'r64'
  }
}

export type Pair = [aId: string, bId: string]

/** Cria uma fase de mata-mata com seus jogos. */
export function buildStage(kind: StageKind, pairs: readonly Pair[], legs: Legs): { stage: Stage; matches: Match[] } {
  const stageId = uid('s_')
  const matches: Match[] = []
  const ties: Tie[] = pairs.map(([aId, bId]) => {
    const tieId = uid('t_')
    const legMatches: Match[] = [
      {
        id: uid('m_'),
        phase: 'knockout',
        stageId,
        tieId,
        leg: 1,
        round: 1,
        homeId: aId,
        awayId: bId,
        homeScore: null,
        awayScore: null,
        goals: [],
      },
    ]
    if (legs === 2) {
      legMatches.push({ ...legMatches[0], id: uid('m_'), leg: 2, round: 2, homeId: bId, awayId: aId, goals: [] })
    }
    matches.push(...legMatches)
    return { id: tieId, aId, bId, matchIds: legMatches.map((m) => m.id), winnerId: null }
  })
  return { stage: { id: stageId, kind, name: STAGE_NAMES[kind], legs, ties }, matches }
}

export interface TieScore {
  /** Gols de A e de B (soma dos jogos, sem pênaltis). */
  a: number
  b: number
  /** Todos os jogos do confronto já têm placar. */
  complete: boolean
  /** Pênaltis do jogo decisivo, já convertidos para A/B. */
  penA: number | null
  penB: number | null
}

export function tieMatches(tie: Tie, matches: readonly Match[]): Match[] {
  return tie.matchIds.map((id) => matches.find((m) => m.id === id)).filter((m): m is Match => !!m)
}

export function tieScore(tie: Tie, matches: readonly Match[]): TieScore {
  const ms = tieMatches(tie, matches)
  let a = 0
  let b = 0
  for (const m of ms) {
    if (!isPlayed(m)) continue
    if (m.homeId === tie.aId) {
      a += m.homeScore!
      b += m.awayScore!
    } else {
      a += m.awayScore!
      b += m.homeScore!
    }
  }
  const last = ms[ms.length - 1]
  let penA: number | null = null
  let penB: number | null = null
  if (last?.penalties) {
    const aIsHome = last.homeId === tie.aId
    penA = aIsHome ? last.penalties.home : last.penalties.away
    penB = aIsHome ? last.penalties.away : last.penalties.home
  }
  return { a, b, complete: ms.length > 0 && ms.every(isPlayed), penA, penB }
}

/** O jogo é o decisivo do confronto (o único, ou a volta). */
export function isDecisiveMatch(tie: Tie, matchId: string) {
  return tie.matchIds[tie.matchIds.length - 1] === matchId
}

/**
 * Se, com o placar deste jogo, o confronto termina empatado (no agregado) e precisa de pênaltis.
 * `homeScore`/`awayScore` são os valores que estão sendo digitados no formulário.
 */
export function needsPenalties(
  tie: Tie,
  matches: readonly Match[],
  matchId: string,
  homeScore: number | null,
  awayScore: number | null,
): boolean {
  if (!isDecisiveMatch(tie, matchId) || homeScore === null || awayScore === null) return false
  const draft = matches.map((m) => (m.id === matchId ? { ...m, homeScore, awayScore } : m))
  const s = tieScore(tie, draft)
  return s.complete && s.a === s.b
}

/** Vencedor sugerido pelo placar (agregado e, se empatar, pênaltis). null = ainda indefinido. */
export function suggestedWinner(tie: Tie, matches: readonly Match[]): string | null {
  const s = tieScore(tie, matches)
  if (!s.complete) return null
  if (s.a > s.b) return tie.aId
  if (s.b > s.a) return tie.bId
  if (s.penA !== null && s.penB !== null && s.penA !== s.penB) return s.penA > s.penB ? tie.aId : tie.bId
  return null
}

export const tieLoser = (tie: Tie) =>
  tie.winnerId ? (tie.winnerId === tie.aId ? tie.bId : tie.aId) : null

export const stageDone = (stage: Stage) => stage.ties.every((t) => !!t.winnerId)

/** Próximos confrontos: vencedor do 1º x vencedor do 2º, 3º x 4º... (ordem da chave). */
export function nextPairsFromStage(stage: Stage): Pair[] {
  const winners = stage.ties.map((t) => t.winnerId!)
  const pairs: Pair[] = []
  for (let i = 0; i + 1 < winners.length; i += 2) pairs.push([winners[i], winners[i + 1]])
  return pairs
}

/** Pares do sorteio/ordem manual: 1º x 2º, 3º x 4º... */
export function pairsFromOrder(ids: readonly string[]): Pair[] {
  const pairs: Pair[] = []
  for (let i = 0; i + 1 < ids.length; i += 2) pairs.push([ids[i], ids[i + 1]])
  return pairs
}

/**
 * Cruzamento padrão saindo dos grupos.
 * `qualified[g]` = classificados do grupo g, em ordem (1º, 2º, ...).
 * - 2 por grupo e nº par de grupos: 1ºA x 2ºB, 1ºC x 2ºD, ..., 1ºB x 2ºA, 1ºD x 2ºC
 *   (times do mesmo grupo só podem se reencontrar na final).
 * - 1 por grupo: 1ºA x 1ºB, 1ºC x 1ºD...
 * - Outros casos: melhores contra piores (1º colocado geral x último classificado).
 */
export function suggestGroupCross(qualified: readonly (readonly string[])[]): Pair[] {
  const g = qualified.length
  const per = qualified[0]?.length ?? 0
  if (qualified.some((q) => q.length !== per)) return seedPairs(qualified)

  if (per === 1) return pairsFromOrder(qualified.map((q) => q[0]))

  if (per === 2 && g % 2 === 0) {
    const top: Pair[] = []
    const bottom: Pair[] = []
    for (let i = 0; i < g; i += 2) {
      const A = qualified[i]
      const B = qualified[i + 1]
      top.push([A[0], B[1]])
      bottom.push([B[0], A[1]])
    }
    return [...top, ...bottom]
  }
  return seedPairs(qualified)
}

function seedPairs(qualified: readonly (readonly string[])[]): Pair[] {
  const maxPer = Math.max(0, ...qualified.map((q) => q.length))
  const seeds: string[] = []
  for (let pos = 0; pos < maxPer; pos++) for (const q of qualified) if (q[pos]) seeds.push(q[pos])
  const pairs: Pair[] = []
  for (let i = 0; i < Math.floor(seeds.length / 2); i++) pairs.push([seeds[i], seeds[seeds.length - 1 - i]])
  return pairs
}
