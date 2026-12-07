import { useState } from 'react'
import { groupMatches, teamOf } from '../domain/championship'
import { computeStandings } from '../domain/standings'
import type { Championship, Group } from '../domain/types'
import { TeamMatchesModal } from './TeamMatchesModal'
import { TeamName } from './Team'

export function StandingsTable({ c, group, highlight = 0 }: { c: Championship; group: Group; highlight?: number }) {
  const matches = groupMatches(c, group.id)
  const rows = computeStandings(group.teamIds, matches, (id) => teamOf(c, id)?.name ?? id)
  const qualified = new Set(c.stages[0]?.ties.flatMap((t) => [t.aId, t.bId]) ?? [])
  const [open, setOpen] = useState<string | null>(null)

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-neutral-500">
            <th className="py-2 pr-2 font-semibold">#</th>
            <th className="py-2 pr-2 font-semibold">{group.name}</th>
            <th className="px-1.5 py-2 text-center font-semibold">P</th>
            <th className="px-1.5 py-2 text-center font-semibold">J</th>
            <th className="px-1.5 py-2 text-center font-semibold">V</th>
            <th className="px-1.5 py-2 text-center font-semibold">E</th>
            <th className="px-1.5 py-2 text-center font-semibold">D</th>
            <th className="hidden px-1.5 py-2 text-center font-semibold sm:table-cell">GP</th>
            <th className="hidden px-1.5 py-2 text-center font-semibold sm:table-cell">GC</th>
            <th className="px-1.5 py-2 text-center font-semibold">SG</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const isQ = qualified.has(r.teamId)
            const isHigh = !c.stages.length && i < highlight
            return (
              <tr key={r.teamId} className="border-t border-neutral-100 dark:border-night-800">
                <td className="py-2 pr-2">
                  <span
                    className={`grid size-6 place-items-center rounded-md text-xs font-bold ${
                      isQ || isHigh ? 'bg-brand-500 text-white' : 'bg-neutral-100 text-neutral-500 dark:bg-night-800'
                    }`}
                  >
                    {i + 1}
                  </span>
                </td>
                <td className="max-w-[160px] py-2 pr-2 font-medium">
                  <button
                    onClick={() => setOpen(r.teamId)}
                    className="-mx-1 w-full rounded-md px-1 py-0.5 text-left transition hover:bg-neutral-100 hover:text-brand-500 dark:hover:bg-night-800"
                    title="Ver os jogos desta seleção"
                  >
                    <TeamName team={teamOf(c, r.teamId)} />
                  </button>
                </td>
                <td className="px-1.5 py-2 text-center font-extrabold">{r.points}</td>
                <td className="px-1.5 py-2 text-center">{r.played}</td>
                <td className="px-1.5 py-2 text-center">{r.wins}</td>
                <td className="px-1.5 py-2 text-center">{r.draws}</td>
                <td className="px-1.5 py-2 text-center">{r.losses}</td>
                <td className="hidden px-1.5 py-2 text-center sm:table-cell">{r.gf}</td>
                <td className="hidden px-1.5 py-2 text-center sm:table-cell">{r.ga}</td>
                <td className="px-1.5 py-2 text-center">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <TeamMatchesModal c={c} teamId={open} onClose={() => setOpen(null)} />
    </div>
  )
}
