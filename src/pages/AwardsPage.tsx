import type { ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { SoccerBall } from '../components/SoccerBall'
import { Flag, OwnerChip, TeamName } from '../components/Team'
import { Button, ButtonLink, Card, Empty, PageHeader } from '../components/ui'
import { PLAYERS } from '../config/players'
import { useAuth } from '../data/auth'
import { updateChampionship, useChampionship, useDB } from '../data/store'
import { advanceState, teamOf } from '../domain/championship'
import { computeAwards, type RankingRow } from '../domain/stats'
import type { ChampTeam, Championship } from '../domain/types'
import { NotFound } from './NotFound'

export function AwardsPage() {
  const { id } = useParams()
  const c = useChampionship(id)
  const db = useDB()
  const { canEdit } = useAuth()
  const navigate = useNavigate()
  if (!c) return <NotFound />

  const st = advanceState(c)
  if (st.kind !== 'finish' && st.kind !== 'finished') {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader back={`/c/${c.id}`} title="Premiação" subtitle={c.name} />
        <Empty icon="⏳" title="A premiação sai quando a final for decidida." />
      </div>
    )
  }

  const aw = computeAwards(c, db.players)
  const t = (tid: string | null) => teamOf(c, tid)
  const finishing = c.status === 'active'

  async function finish() {
    await updateChampionship(c!.id, (x) => ({ ...x, status: 'finished', finishedAt: new Date().toISOString() }))
    navigate(`/c/${c!.id}/premiacao`, { replace: true })
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader back={`/c/${c.id}`} title="Premiação" subtitle={c.name} />

      {finishing && (
        <Card className="mb-5 border-brand-500/50">
          <p className="text-sm">Confira a premiação abaixo. Ao finalizar, o campeonato vai para o histórico (dá para reabrir depois em Gerenciar).</p>
          {canEdit && (
            <Button className="mt-3" onClick={finish}>
              🏁 Finalizar campeonato
            </Button>
          )}
        </Card>
      )}

      {/* Pódio */}
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-b from-night-900 to-night-950 px-4 pt-8 pb-0 text-white ring-1 ring-night-800">
        {!finishing && <Confetti />}
        <div className="relative grid grid-cols-3 items-end gap-2 sm:gap-4">
          <PodiumStep team={t(aw.vice)} place={2} height="h-20" />
          <PodiumStep team={t(aw.champion)} place={1} height="h-28" />
          <PodiumStep team={t(aw.third)} place={3} height="h-14" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AwardCard icon={<SoccerBall className="size-5" />} title="Artilheiro">
          <PlayerList rows={aw.topScorers} c={c} unit="gol" />
        </AwardCard>
        <AwardCard icon="🅰️" title="Líder de assistências">
          <PlayerList rows={aw.topAssists} c={c} unit="assistência" />
        </AwardCard>
        <AwardCard icon="🔥" title="Melhor ataque">
          {aw.bestAttack.length ? (
            aw.bestAttack.map((x) => (
              <TeamLine key={x.teamId} team={t(x.teamId)} value={`${x.gf} gols`} sub={`${x.played} jogos`} />
            ))
          ) : (
            <None />
          )}
        </AwardCard>
        <AwardCard icon="🧱" title="Melhor defesa">
          {aw.bestDefense.map((x) => (
            <TeamLine key={x.teamId} team={t(x.teamId)} value={`${x.ga} sofridos`} sub={`média ${x.avg.toFixed(2).replace('.', ',')} por jogo · ${x.played} jogos`} />
          ))}
        </AwardCard>
      </div>

      <Card className="mt-4 !p-0 overflow-hidden">
        <div className="px-4 pt-4 text-center text-xs font-bold uppercase tracking-wider text-neutral-500">
          {PLAYERS.p1.name} x {PLAYERS.p2.name} neste campeonato
        </div>
        <div className="grid grid-cols-3 items-center p-4 text-center">
          <div>
            <div className="text-4xl font-black text-brand-500 tabular-nums">{aw.duel.p1Wins}</div>
            <div className="text-xs text-neutral-500">vitórias {PLAYERS.p1.name}</div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-400 tabular-nums">{aw.duel.draws}</div>
            <div className="text-xs text-neutral-500">empates</div>
          </div>
          <div>
            <div className="text-4xl font-black tabular-nums">{aw.duel.p2Wins}</div>
            <div className="text-xs text-neutral-500">vitórias {PLAYERS.p2.name}</div>
          </div>
        </div>
        <div className="border-t border-neutral-200 py-2 text-center text-xs text-neutral-500 dark:border-night-800">
          Gols: {PLAYERS.p1.name} {aw.duel.p1Goals} x {aw.duel.p2Goals} {PLAYERS.p2.name} · {aw.duel.matches} jogos entre os dois
        </div>
      </Card>

      <div className="mt-6 flex justify-center">
        <ButtonLink to={`/c/${c.id}`} variant="secondary">
          Ver campeonato completo
        </ButtonLink>
      </div>
    </div>
  )
}

function PodiumStep({ team, place, height }: { team?: ChampTeam; place: 1 | 2 | 3; height: string }) {
  const medal = { 1: '🥇', 2: '🥈', 3: '🥉' }[place]
  const label = { 1: 'Campeão', 2: 'Vice', 3: '3º lugar' }[place]
  return (
    <div className="flex flex-col items-center text-center">
      {team ? (
        <>
          <div className={`text-3xl ${place === 1 ? 'animate-bounce-slow text-5xl' : ''}`}>{medal}</div>
          <Flag team={team} size={place === 1 ? 'xl' : 'lg'} />
          <div className={`mt-1 w-full truncate font-bold ${place === 1 ? 'text-lg' : 'text-sm'}`}>{team.name}</div>
          <div className="mb-2 mt-0.5">
            <OwnerChip owner={team.owner} />
          </div>
        </>
      ) : (
        <div className="mb-2 text-xs text-neutral-500">{place === 3 ? 'Sem disputa de 3º' : '—'}</div>
      )}
      <div
        className={`${height} w-full rounded-t-xl ${
          place === 1 ? 'bg-brand-500' : place === 2 ? 'bg-neutral-200 text-neutral-900' : 'bg-neutral-700'
        } flex items-start justify-center pt-2 text-xs font-bold uppercase tracking-wider`}
      >
        {label}
      </div>
    </div>
  )
}

function AwardCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Card>
      <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
        <span className="text-lg">{icon}</span>
        {title}
      </div>
      <div className="space-y-2">{children}</div>
    </Card>
  )
}

function PlayerList({ rows, c, unit }: { rows: RankingRow[]; c: Championship; unit: string }) {
  if (!rows.length) return <None />
  return (
    <>
      {rows.map((r) => (
        <div key={r.playerId} className="flex items-center gap-2">
          <Flag team={teamOf(c, r.teamId)} />
          <span className="flex-1 truncate font-bold">{r.name}</span>
          <span className="font-extrabold tabular-nums">
            {r.value} <span className="text-xs font-normal text-neutral-500">{unit + (r.value === 1 ? '' : 's')}</span>
          </span>
        </div>
      ))}
    </>
  )
}

function TeamLine({ team, value, sub }: { team?: ChampTeam; value: string; sub: string }) {
  return (
    <div className="flex items-center gap-2">
      <TeamName team={team} className="flex-1 font-bold" />
      <div className="text-right">
        <div className="font-extrabold tabular-nums">{value}</div>
        <div className="text-[10px] text-neutral-500">{sub}</div>
      </div>
    </div>
  )
}

const None = () => <p className="text-sm text-neutral-500">Sem dados (nenhum gol lançado).</p>

function Confetti() {
  const colors = ['#e30613', '#ffffff', '#000000', '#ff4d55']
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 36 }).map((_, i) => (
        <span
          key={i}
          className="confetti absolute top-0 block h-2.5 w-1.5 rounded-sm"
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 12) * 0.25}s`,
            animationDuration: `${2.8 + (i % 5) * 0.4}s`,
          }}
        />
      ))}
    </div>
  )
}
