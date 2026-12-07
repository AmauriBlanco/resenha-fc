import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { RankingList } from '../components/Rankings'
import { OwnerChip, TeamName } from '../components/Team'
import { Badge, ButtonLink, Card, Empty, PageHeader, Segmented } from '../components/ui'
import { PLAYERS } from '../config/players'
import { useDB } from '../data/store'
import { currentPhaseLabel, formatLabel, podium, teamOf } from '../domain/championship'
import { computeAwards, duelStats, goalRecords, scorersRanking, titles } from '../domain/stats'
import { NATIONAL_TEAMS } from '../domain/teams'
import type { Owner } from '../domain/types'

export function History() {
  const db = useDB()
  const [filter, setFilter] = useState<'all' | 'active' | 'finished'>('all')
  const champs = db.championships
  const list = champs
    .filter((c) => filter === 'all' || c.status === filter)
    .sort((a, b) => (b.finishedAt ?? b.createdAt).localeCompare(a.finishedAt ?? a.createdAt))

  const t = titles(champs)
  const duel = duelStats(champs)
  const scorers = useMemo(() => scorersRanking(goalRecords(champs), db.players), [champs, db.players])
  const totalGoals = champs.reduce((s, c) => s + c.matches.reduce((x, m) => x + (m.homeScore ?? 0) + (m.awayScore ?? 0), 0), 0)
  const allTeams = [...NATIONAL_TEAMS, ...db.customTeams, ...champs.flatMap((c) => c.teams)]
  const teamById = (id: string) => allTeams.find((x) => x.id === id)

  // Títulos por seleção (campeões)
  const titlesByTeam = useMemo(() => {
    const m = new Map<string, { teamId: string; count: number; owners: Owner[] }>()
    for (const c of champs) {
      if (c.status !== 'finished') continue
      const ch = teamOf(c, podium(c).champion)
      if (!ch) continue
      const row = m.get(ch.id) ?? { teamId: ch.id, count: 0, owners: [] }
      row.count++
      row.owners.push(ch.owner)
      m.set(ch.id, row)
    }
    return [...m.values()].sort((a, b) => b.count - a.count)
  }, [champs])

  if (!champs.length) {
    return (
      <div>
        <PageHeader title="Histórico" />
        <Empty icon="📜" title="Nenhum campeonato ainda">
          O histórico aparece aqui conforme vocês forem jogando.
        </Empty>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Histórico e estatísticas" subtitle={`${champs.length} campeonato(s) · ${totalGoals} gols marcados`} />

      {/* Títulos */}
      <div className="grid grid-cols-2 gap-4">
        {(['p1', 'p2'] as Owner[]).map((o) => (
          <Card key={o} className={o === 'p1' ? '!border-brand-500/50' : ''}>
            <div className="flex items-center justify-between">
              <OwnerChip owner={o} />
              <span className="text-2xl">🏆</span>
            </div>
            <div className="mt-2 text-4xl font-black tabular-nums">{t[o]}</div>
            <div className="text-xs text-neutral-500">título{t[o] === 1 ? '' : 's'}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold">
            Confronto {PLAYERS.p1.name} x {PLAYERS.p2.name}
          </h2>
          <DuelBar a={duel.p1Wins} d={duel.draws} b={duel.p2Wins} />
          <div className="mt-3 grid grid-cols-3 text-center text-sm">
            <div>
              <div className="text-2xl font-black text-brand-500 tabular-nums">{duel.p1Wins}</div>
              <div className="text-xs text-neutral-500">vitórias {PLAYERS.p1.name}</div>
            </div>
            <div>
              <div className="text-2xl font-black text-neutral-400 tabular-nums">{duel.draws}</div>
              <div className="text-xs text-neutral-500">empates</div>
            </div>
            <div>
              <div className="text-2xl font-black tabular-nums">{duel.p2Wins}</div>
              <div className="text-xs text-neutral-500">vitórias {PLAYERS.p2.name}</div>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-neutral-500">
            {duel.matches} jogos · gols {duel.p1Goals} x {duel.p2Goals} · decisão por pênaltis conta como empate
          </p>
        </Card>

        <Card>
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-bold">Maiores artilheiros</h2>
            <ButtonLink to="/artilharia" variant="ghost" className="!px-2 !py-1 text-xs">
              Ver tudo →
            </ButtonLink>
          </div>
          <RankingList rows={scorers} kind="goals" teamById={teamById} limit={5} />
        </Card>
      </div>

      {titlesByTeam.length > 0 && (
        <Card>
          <h2 className="mb-3 font-bold">Seleções campeãs</h2>
          <div className="flex flex-wrap gap-2">
            {titlesByTeam.map((r) => (
              <div key={r.teamId} className="flex items-center gap-2 rounded-xl bg-neutral-100 px-3 py-2 text-sm dark:bg-night-800">
                <TeamName team={teamById(r.teamId)} showOwner={false} className="font-semibold" />
                <Badge tone="brand">{r.count}×</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Lista */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Campeonatos</h2>
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Todos' },
              { value: 'active', label: 'Em andamento' },
              { value: 'finished', label: 'Finalizados' },
            ]}
          />
        </div>
        <div className="space-y-2">
          {list.map((c) => {
            const aw = computeAwards(c, db.players)
            const champ = teamOf(c, aw.champion)
            const vice = teamOf(c, aw.vice)
            const top = aw.topScorers[0]
            return (
              <Link
                key={c.id}
                to={`/c/${c.id}`}
                className="animate-fade-up grid gap-2 rounded-2xl border border-neutral-200 bg-white p-4 transition hover:border-brand-500/60 sm:grid-cols-[1.4fr_1fr_1fr_1fr] sm:items-center dark:border-night-800 dark:bg-night-900"
              >
                <div className="min-w-0">
                  <div className="truncate font-bold">{c.name}</div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                    {c.status === 'finished' ? <Badge tone="green">Finalizado</Badge> : <Badge tone="brand">{currentPhaseLabel(c)}</Badge>}
                    <span>{formatLabel(c)}</span>
                    <span>{new Date(c.createdAt).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>
                <Cell label="🏆 Campeão">{champ ? <TeamName team={champ} className="font-semibold" /> : '—'}</Cell>
                <Cell label="🥈 Vice">{vice ? <TeamName team={vice} /> : '—'}</Cell>
                <Cell label="Artilheiro">
                  {top ? (
                    <span className="truncate">
                      {top.name} <b>({top.value})</b>
                      {aw.topScorers.length > 1 && <span className="text-neutral-500"> +{aw.topScorers.length - 1}</span>}
                    </span>
                  ) : (
                    '—'
                  )}
                </Cell>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm sm:block">
      <div className="w-24 shrink-0 text-[11px] font-semibold uppercase text-neutral-500 sm:w-auto">{label}</div>
      <div className="min-w-0 truncate">{children}</div>
    </div>
  )
}

function DuelBar({ a, d, b }: { a: number; d: number; b: number }) {
  const total = a + d + b || 1
  return (
    <div className="flex h-3 overflow-hidden rounded-full bg-neutral-200 dark:bg-night-800">
      <div className="bg-brand-500 transition-all" style={{ width: `${(a / total) * 100}%` }} />
      <div className="bg-neutral-400 transition-all" style={{ width: `${(d / total) * 100}%` }} />
      <div className="bg-neutral-900 transition-all dark:bg-white" style={{ width: `${(b / total) * 100}%` }} />
    </div>
  )
}
