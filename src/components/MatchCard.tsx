import { Link } from 'react-router'
import { phaseLabel, teamOf } from '../domain/championship'
import { isPlayed } from '../domain/standings'
import type { Championship, Match } from '../domain/types'
import { SoccerBall } from './SoccerBall'
import { TeamName } from './Team'

export function MatchCard({ c, m, showPhase = true, from }: { c: Championship; m: Match; showPhase?: boolean; from?: 'jogos' | 'chave' | 'tabela' }) {
  const home = teamOf(c, m.homeId)
  const away = teamOf(c, m.awayId)
  const played = isPlayed(m)
  const hs = m.homeScore ?? 0
  const as = m.awayScore ?? 0
  const pens = m.penalties
  const homeWon = played && (hs > as || (hs === as && !!pens && pens.home > pens.away))
  const awayWon = played && (as > hs || (hs === as && !!pens && pens.away > pens.home))

  return (
    <Link
      to={`/c/${c.id}/jogo/${m.id}${from ? `?de=${from}` : ''}`}
      className="group block rounded-xl border border-neutral-200 bg-white px-3 py-2.5 transition hover:border-brand-500/60 hover:shadow-md dark:border-night-800 dark:bg-night-900 dark:hover:border-brand-500/60"
    >
      {showPhase && (
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-neutral-500">
          <span>{phaseLabel(c, m)}</span>
          {!played && <span className="text-brand-500 opacity-0 transition group-hover:opacity-100">Lançar →</span>}
          {played && m.goals.length > 0 && <span className="flex items-center gap-1"><SoccerBall className="size-3" /> {m.goals.length}</span>}
        </div>
      )}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
        <TeamName team={home} reverse className={homeWon ? 'font-bold' : ''} />
        <div className="flex min-w-[64px] flex-col items-center">
          {played ? (
            <span className="rounded-lg bg-neutral-900 px-2.5 py-0.5 font-extrabold tabular-nums text-white dark:bg-black">
              {hs} <span className="text-neutral-500">-</span> {as}
            </span>
          ) : (
            <span className="rounded-lg border border-dashed border-neutral-300 px-2.5 py-0.5 text-xs font-semibold text-neutral-400 dark:border-night-700">
              x
            </span>
          )}
          {pens && played && (
            <span className="mt-0.5 text-[10px] font-semibold text-neutral-500">
              pên. {pens.home}-{pens.away}
            </span>
          )}
        </div>
        <TeamName team={away} className={awayWon ? 'font-bold' : ''} />
      </div>
    </Link>
  )
}
