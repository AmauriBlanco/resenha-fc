import { useMemo, useState } from 'react'
import { PLAYERS } from '../config/players'
import { PHASE_FILTERS } from '../domain/championship'
import { assistsRanking, goalRecords, scorersRanking, type GoalFilters, type RankingRow } from '../domain/stats'
import type { Championship, Player, Team } from '../domain/types'
import { NATIONAL_TEAMS } from '../domain/teams'
import { Field, Segmented, Select } from './ui'
import { SoccerBall } from './SoccerBall'
import { Flag } from './Team'

/** Artilharia e assistências com filtros. Se `champ` vier, fica preso àquele campeonato. */
export function Rankings({
  champs,
  players,
  customTeams,
  champ,
}: {
  champs: Championship[]
  players: Player[]
  customTeams: Team[]
  champ?: Championship
}) {
  const [kind, setKind] = useState<'goals' | 'assists'>('goals')
  const [f, setF] = useState<GoalFilters>({ championshipId: champ?.id ?? 'all', teamId: 'all', phase: 'all', owner: 'all' })

  const scope = useMemo(() => (champ ? [champ] : champs), [champ, champs])
  const recs = useMemo(() => goalRecords(scope, { ...f, championshipId: champ?.id ?? f.championshipId }), [scope, f, champ])
  const rows = useMemo(() => (kind === 'goals' ? scorersRanking(recs, players) : assistsRanking(recs, players)), [kind, recs, players])

  const teamOptions = useMemo(() => {
    const ids = new Set(scope.flatMap((c) => c.teams.map((t) => t.id)))
    const all = [...NATIONAL_TEAMS, ...customTeams, ...scope.flatMap((c) => c.teams)]
    const seen = new Set<string>()
    return all.filter((t) => ids.has(t.id) && !seen.has(t.id) && seen.add(t.id)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [scope, customTeams])

  const teamById = (id: string) => teamOptions.find((t) => t.id === id) ?? NATIONAL_TEAMS.find((t) => t.id === id)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: 'goals', label: <span className="flex items-center gap-1.5"><SoccerBall className="size-4" /> Artilharia</span> },
            { value: 'assists', label: '🅰️ Assistências' },
          ]}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {!champ && (
          <Field label="Campeonato">
            <Select value={f.championshipId} onChange={(e) => setF({ ...f, championshipId: e.target.value })}>
              <option value="all">Geral (todos)</option>
              {champs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Seleção">
          <Select value={f.teamId} onChange={(e) => setF({ ...f, teamId: e.target.value })}>
            <option value="all">Todas</option>
            {teamOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Fase">
          <Select value={f.phase} onChange={(e) => setF({ ...f, phase: e.target.value })}>
            <option value="all">Todas</option>
            {PHASE_FILTERS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Dono">
          <Select value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value as GoalFilters['owner'] })}>
            <option value="all">Os dois</option>
            <option value="p1">{PLAYERS.p1.name}</option>
            <option value="p2">{PLAYERS.p2.name}</option>
          </Select>
        </Field>
      </div>
      <RankingList rows={rows} teamById={teamById} kind={kind} />
    </div>
  )
}

export function RankingList({
  rows,
  teamById,
  kind,
  limit,
}: {
  rows: RankingRow[]
  teamById: (id: string) => Pick<Team, 'flag' | 'code' | 'color' | 'name'> | undefined
  kind: 'goals' | 'assists'
  limit?: number
}) {
  if (!rows.length) {
    return <p className="py-8 text-center text-sm text-neutral-500">Nenhum {kind === 'goals' ? 'gol' : 'passe para gol'} registrado com esses filtros.</p>
  }
  const shown = limit ? rows.slice(0, limit) : rows
  const max = rows[0].value
  // Posição com empate: quem tem o mesmo número divide a posição.
  const positions = shown.map((r) => rows.findIndex((x) => x.value === r.value) + 1)
  return (
    <ol className="divide-y divide-neutral-100 dark:divide-night-800">
      {shown.map((r, i) => {
        const pos = positions[i]
        const t = teamById(r.teamId)
        return (
          <li key={r.playerId} className="flex items-center gap-3 py-2.5">
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-extrabold ${
                pos === 1 ? 'bg-brand-500 text-white' : 'bg-neutral-100 text-neutral-500 dark:bg-night-800'
              }`}
            >
              {pos}
            </span>
            <Flag team={t} size="md" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{r.name}</div>
              <div className="relative mt-1 h-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-night-800">
                <div className="absolute inset-y-0 left-0 rounded-full bg-brand-500" style={{ width: `${(r.value / max) * 100}%` }} />
              </div>
            </div>
            <div className="text-right">
              <div className="text-lg font-extrabold tabular-nums">{r.value}</div>
              {kind === 'goals' && r.penalties > 0 && <div className="text-[10px] text-neutral-500">{r.penalties} pên.</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
