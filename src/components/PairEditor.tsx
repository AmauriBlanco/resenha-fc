import type { ChampTeam } from '../domain/types'
import { Select } from './ui'
import { Flag, OwnerDot } from './Team'

import type { DraftPair } from './pairs'

/** Monta confrontos escolhendo os times em listas. Destaca time repetido ou faltando. */
export function PairEditor({
  pairs,
  teams,
  onChange,
  title = (i: number) => `Confronto ${i + 1}`,
}: {
  pairs: DraftPair[]
  teams: ChampTeam[]
  onChange: (p: DraftPair[]) => void
  title?: (i: number) => string
}) {
  const counts = new Map<string, number>()
  pairs.flat().forEach((id) => id && counts.set(id, (counts.get(id) ?? 0) + 1))
  const set = (i: number, side: 0 | 1, id: string) => {
    const next = pairs.map((p) => [...p] as DraftPair)
    next[i][side] = id
    onChange(next)
  }
  const byId = (id: string) => teams.find((t) => t.id === id)

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {pairs.map((p, i) => (
        <div key={i} className="rounded-xl border border-neutral-200 p-3 dark:border-night-800">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">{title(i)}</div>
          {([0, 1] as const).map((side) => {
            const id = p[side]
            const dup = id && (counts.get(id) ?? 0) > 1
            return (
              <div key={side} className={`flex items-center gap-2 ${side ? 'mt-2' : ''}`}>
                <Flag team={byId(id)} />
                <Select
                  value={id}
                  onChange={(e) => set(i, side, e.target.value)}
                  className={dup ? '!border-amber-500 !ring-2 !ring-amber-500/30' : ''}
                >
                  <option value="">— escolher —</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {(counts.get(t.id) ?? 0) > 0 && t.id !== id ? ' (já usado)' : ''}
                    </option>
                  ))}
                </Select>
                <OwnerDot owner={byId(id)?.owner} />
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
