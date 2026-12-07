import { Link } from 'react-router'
import { currentPhaseLabel, formatLabel, podium, progress, teamOf } from '../domain/championship'
import type { Championship } from '../domain/types'
import { Badge } from './ui'
import { Flag, TeamName } from './Team'

export function ChampCard({ c }: { c: Championship }) {
  const p = progress(c)
  const pod = podium(c)
  const champion = teamOf(c, pod.champion)
  return (
    <Link
      to={`/c/${c.id}`}
      className="animate-fade-up group relative block overflow-hidden rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-500/60 hover:shadow-lg dark:border-night-800 dark:bg-night-900"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {c.status === 'finished' ? <Badge tone="green">Finalizado</Badge> : <Badge tone="brand">{currentPhaseLabel(c)}</Badge>}
            <span className="text-xs text-neutral-500">{new Date(c.createdAt).toLocaleDateString('pt-BR')}</span>
          </div>
          <h3 className="mt-1.5 truncate text-lg font-bold group-hover:text-brand-500">{c.name}</h3>
          <p className="text-xs text-neutral-500">
            {formatLabel(c)} · {c.teams.length} seleções
          </p>
        </div>
        {champion && (
          <div className="text-right">
            <div className="text-2xl">🏆</div>
          </div>
        )}
      </div>

      {c.status === 'finished' && champion ? (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-neutral-100 px-3 py-2 text-sm dark:bg-night-800">
          <span className="text-xs font-semibold uppercase text-neutral-500">Campeão</span>
          <TeamName team={champion} className="font-bold" />
        </div>
      ) : (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-neutral-500">
            <span>
              {p.played}/{p.total} jogos
            </span>
            <span>{p.pct}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-night-800">
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${p.pct}%` }} />
          </div>
          <div className="mt-3 flex -space-x-1">
            {c.teams.slice(0, 12).map((t) => (
              <Flag key={t.id} team={t} size="sm" />
            ))}
            {c.teams.length > 12 && <span className="pl-2 text-xs text-neutral-500">+{c.teams.length - 12}</span>}
          </div>
        </div>
      )}
    </Link>
  )
}
