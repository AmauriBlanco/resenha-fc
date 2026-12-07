import { teamOf } from '../domain/championship'
import { isPlayed } from '../domain/standings'
import type { Championship } from '../domain/types'
import { MatchCard } from './MatchCard'
import { OwnerChip, TeamName } from './Team'
import { Modal } from './ui'

/** Todos os jogos de uma seleção no campeonato (grupos e mata-mata), com o resumo da campanha. */
export function TeamMatchesModal({ c, teamId, onClose }: { c: Championship; teamId: string | null; onClose: () => void }) {
  const team = teamOf(c, teamId)
  const matches = teamId
    ? c.matches
        .filter((m) => m.homeId === teamId || m.awayId === teamId)
        // Grupos por rodada; depois o mata-mata na ordem das fases.
        .sort((a, b) => {
          const order = (m: typeof a) =>
            m.phase === 'group' ? m.round : 1000 + c.stages.findIndex((s) => s.id === m.stageId) * 10 + (m.leg ?? 1)
          return order(a) - order(b)
        })
    : []

  let w = 0
  let d = 0
  let l = 0
  let gf = 0
  let ga = 0
  for (const m of matches) {
    if (!isPlayed(m)) continue
    const home = m.homeId === teamId
    const f = home ? m.homeScore! : m.awayScore!
    const a = home ? m.awayScore! : m.homeScore!
    gf += f
    ga += a
    if (f > a) w++
    else if (f < a) l++
    else d++
  }
  const played = w + d + l

  return (
    <Modal
      open={!!team}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <TeamName team={team} size="lg" showOwner={false} />
          <OwnerChip owner={team?.owner} />
        </span>
      }
    >
      <div className="mb-4 grid grid-cols-5 gap-1 rounded-xl bg-neutral-100 p-2 text-center dark:bg-night-800">
        {[
          ['J', played],
          ['V', w],
          ['E', d],
          ['D', l],
          ['Gols', `${gf}-${ga}`],
        ].map(([k, v]) => (
          <div key={k}>
            <div className="text-lg font-extrabold tabular-nums">{v}</div>
            <div className="text-[10px] font-semibold uppercase text-neutral-500">{k}</div>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {matches.map((m) => (
          <MatchCard key={m.id} c={c} m={m} from="tabela" />
        ))}
      </div>
    </Modal>
  )
}
