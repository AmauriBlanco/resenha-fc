import { Link } from 'react-router'
import { STAGE_NAMES, stageKindForTies, suggestedWinner, tieScore } from '../domain/knockout'
import { teamOf } from '../domain/championship'
import type { Championship, Stage, Tie } from '../domain/types'
import { Flag, OwnerDot } from './Team'

const SLOT = 92 // altura de cada confronto da primeira coluna (px)

/** Chave do mata-mata desenhada: uma coluna por fase, com linhas ligando os confrontos. */
export function Bracket({ c }: { c: Championship }) {
  const main = c.stages.filter((s) => s.kind !== 'third')
  const third = c.stages.find((s) => s.kind === 'third')
  if (!main.length) return null

  // Fases futuras (ainda não criadas) aparecem como "A definir".
  const columns: { name: string; stage?: Stage; count: number }[] = main.map((s) => ({ name: s.name, stage: s, count: s.ties.length }))
  let n = main[main.length - 1].ties.length
  while (n > 1) {
    n = n / 2
    columns.push({ name: STAGE_NAMES[stageKindForTies(n)], count: n })
  }
  const height = columns[0].count * SLOT

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2">
      <div className="flex min-w-max gap-0">
        {columns.map((col, ci) => (
          <div key={ci} className="flex w-56 flex-col">
            <div className="mb-3 px-3 text-center text-xs font-bold uppercase tracking-wider text-neutral-500">{col.name}</div>
            <div className="relative flex flex-col" style={{ height }}>
              {Array.from({ length: col.count }).map((_, ti) => {
                const tie = col.stage?.ties[ti]
                const isTop = ti % 2 === 0
                const hasNext = ci < columns.length - 1
                return (
                  <div key={ti} className="relative flex flex-1 items-center px-3">
                    {/* linha de entrada (vinda da fase anterior) */}
                    {ci > 0 && <span className="absolute left-0 top-1/2 h-px w-3 bg-neutral-300 dark:bg-night-700" />}
                    {/* linha de saída + perna vertical ligando os pares */}
                    {hasNext && (
                      <>
                        <span className="absolute right-0 top-1/2 h-px w-3 bg-neutral-300 dark:bg-night-700" />
                        <span
                          className={`absolute right-0 w-px bg-neutral-300 dark:bg-night-700 ${isTop ? 'top-1/2 bottom-0' : 'top-0 bottom-1/2'}`}
                        />
                      </>
                    )}
                    <TieBox c={c} tie={tie} legs={col.stage?.legs} highlight={col.stage?.kind === 'final'} />
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {third && (
        <div className="mt-6 w-56 px-3">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">{third.name}</div>
          <TieBox c={c} tie={third.ties[0]} legs={third.legs} />
        </div>
      )}
    </div>
  )
}

function TieBox({ c, tie, legs, highlight }: { c: Championship; tie?: Tie; legs?: number; highlight?: boolean }) {
  const ringFor = (pending: boolean) => (pending ? 'ring-2 ring-amber-500/70' : highlight ? 'ring-2 ring-brand-500/60' : '')
  if (!tie) {
    return (
      <div className="w-full rounded-xl border border-dashed border-neutral-300 px-3 py-2 text-xs text-neutral-400 dark:border-night-700">
        <div className="py-1">A definir</div>
        <div className="border-t border-dashed border-neutral-200 py-1 dark:border-night-800">A definir</div>
      </div>
    )
  }
  const s = tieScore(tie, c.matches)
  const played = c.matches.some((m) => tie.matchIds.includes(m.id) && m.homeScore !== null)
  const pending = !tie.winnerId && suggestedWinner(tie, c.matches)
  const rows = [
    { id: tie.aId, score: s.a, pen: s.penA },
    { id: tie.bId, score: s.b, pen: s.penB },
  ]
  return (
    <Link
      // Abre o próximo jogo a lançar do confronto (ida antes da volta); se todos já foram, o último.
      to={`/c/${c.id}/jogo/${c.matches.find((m) => tie.matchIds.includes(m.id) && m.homeScore === null)?.id ?? tie.matchIds[tie.matchIds.length - 1]}?de=chave`}
      title={pending ? 'Falta confirmar quem avança' : undefined}
      className={`block w-full overflow-hidden rounded-xl border border-neutral-200 bg-white text-sm shadow-sm transition hover:border-brand-500/60 dark:border-night-800 dark:bg-night-900 ${ringFor(!!pending)}`}
    >
      {rows.map((r, i) => {
        const t = teamOf(c, r.id)
        const won = tie.winnerId === r.id
        const lost = tie.winnerId && !won
        return (
          <div
            key={r.id}
            className={`flex items-center gap-2 px-2.5 py-1.5 ${i ? 'border-t border-neutral-100 dark:border-night-800' : ''} ${
              won ? 'bg-brand-500/10 font-bold' : ''
            } ${lost ? 'opacity-50' : ''}`}
          >
            <Flag team={t} size="sm" />
            <span className="min-w-0 flex-1 truncate">{t?.name}</span>
            <OwnerDot owner={t?.owner} />
            {r.pen !== null && <span className="text-[10px] text-neutral-500">({r.pen})</span>}
            <span className="w-4 text-right font-bold tabular-nums">{played ? r.score : ''}</span>
          </div>
        )
      })}
      {legs === 2 && (
        <div className="border-t border-neutral-100 px-2.5 py-0.5 text-[10px] text-neutral-500 dark:border-night-800">Agregado · ida e volta</div>
      )}
    </Link>
  )
}
