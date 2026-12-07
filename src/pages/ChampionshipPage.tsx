import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { Bracket } from '../components/Bracket'
import { MatchCard } from '../components/MatchCard'
import { Rankings } from '../components/Rankings'
import { StandingsTable } from '../components/StandingsTable'
import { TieConfirm } from '../components/TieConfirm'
import { TeamName } from '../components/Team'
import { useConfirm } from '../components/useConfirm'
import { Badge, Button, ButtonLink, Card, Empty, PageHeader, Segmented, Tabs } from '../components/ui'
import { PLAYERS } from '../config/players'
import { useAuth } from '../data/auth'
import { updateChampionship, useChampionship, useDB } from '../data/store'
import {
  advanceState,
  canRemoveLastStage,
  currentStage,
  defaultQualifiers,
  formatLabel,
  podium,
  progress,
  removeLastStage,
  teamOf,
} from '../domain/championship'
import { isPlayed } from '../domain/standings'
import type { Championship, Match } from '../domain/types'
import { NotFound } from './NotFound'

type Tab = 'jogos' | 'tabela' | 'chave' | 'artilharia'

export function ChampionshipPage() {
  const { id } = useParams()
  const c = useChampionship(id)
  const db = useDB()
  const { canEdit } = useAuth()
  const [params, setParams] = useSearchParams()
  const [confirmDialog, ask] = useConfirm()
  if (!c) return <NotFound />

  const tabs: { value: Tab; label: string }[] = [
    { value: 'jogos', label: 'Jogos' },
    ...(c.format === 'groups' ? [{ value: 'tabela' as Tab, label: 'Tabela' }] : []),
    { value: 'chave', label: 'Chave' },
    { value: 'artilharia', label: 'Artilharia' },
  ]
  const tab = (tabs.some((t) => t.value === params.get('aba')) ? params.get('aba') : 'jogos') as Tab
  const adv = advanceState(c)
  const p = progress(c)

  return (
    <div>
      {confirmDialog}
      <PageHeader
        back="/"
        title={c.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {c.status === 'finished' ? <Badge tone="green">Finalizado</Badge> : <Badge tone="brand">Em andamento</Badge>}
            <span>{formatLabel(c)}</span>
            <span>·</span>
            <span>
              {p.played}/{p.total} jogos
            </span>
          </span>
        }
        actions={
          <>
            {canEdit && (adv.kind === 'groups-to-knockout' || adv.kind === 'next-stage') && (
              <ButtonLink to={`/c/${c.id}/avancar`}>Avançar fase →</ButtonLink>
            )}
            {canEdit && adv.kind === 'finish' && <ButtonLink to={`/c/${c.id}/premiacao`}>🏆 Finalizar e premiar</ButtonLink>}
            {c.status === 'finished' && <ButtonLink to={`/c/${c.id}/premiacao`}>🏆 Premiação</ButtonLink>}
          </>
        }
      />

      {c.status === 'finished' && <ChampionBanner c={c} />}
      {adv.kind === 'waiting' && c.stages.length > 0 && (
        <p className="mb-4 rounded-xl bg-neutral-100 px-3 py-2 text-sm text-neutral-600 dark:bg-night-800 dark:text-neutral-300">ℹ️ {adv.reason}</p>
      )}

      <Tabs value={tab} tabs={tabs} onChange={(v) => setParams({ aba: v }, { replace: true })} />

      {tab === 'jogos' && <GamesTab c={c} />}
      {tab === 'tabela' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {c.groups.map((g) => (
            <Card key={g.id}>
              <StandingsTable c={c} group={g} highlight={defaultQualifiers(c.settings)} />
            </Card>
          ))}
          <p className="text-xs text-neutral-500 lg:col-span-2">
            Toque numa seleção para ver os jogos dela. Desempate: pontos › vitórias › saldo › gols pró › confronto direto.{' '}
            {c.stages.length ? 'Em vermelho, quem foi para o mata-mata.' : `Em vermelho, os ${defaultQualifiers(c.settings)} primeiros de cada grupo (zona de classificação — a decisão final é de vocês).`}
          </p>
        </div>
      )}
      {tab === 'chave' &&
        (c.stages.length ? (
          <div className="space-y-6">
            <Card>
              <Bracket c={c} />
            </Card>
            <PendingTies c={c} canEdit={canEdit} />
            {canEdit && canRemoveLastStage(c) && (
              <div className="text-right">
                <Button
                  variant="ghost"
                  className="text-xs"
                  onClick={() =>
                    ask({
                      title: `Desfazer “${currentStage(c)?.name}”?`,
                      message: 'Os confrontos desta fase serão apagados (nenhum jogo dela foi lançado). Depois é só montar de novo em “Avançar fase”.',
                      confirmLabel: 'Desfazer fase',
                      onConfirm: () => updateChampionship(c.id, removeLastStage),
                    })
                  }
                >
                  ↩ Desfazer “{currentStage(c)?.name}”
                </Button>
              </div>
            )}
          </div>
        ) : (
          <Empty icon="🧩" title="O mata-mata ainda não começou">
            Termine a fase de grupos e use “Avançar fase” para montar os confrontos.
          </Empty>
        ))}
      {tab === 'artilharia' && (
        <Card>
          <Rankings champs={db.championships} players={db.players} customTeams={db.customTeams} champ={c} />
        </Card>
      )}
    </div>
  )
}

function ChampionBanner({ c }: { c: Championship }) {
  const pod = podium(c)
  const champ = teamOf(c, pod.champion)
  if (!champ) return null
  return (
    <div className="animate-fade-up mb-5 flex items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 to-night-950 p-4 text-white">
      <span className="text-4xl">🏆</span>
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider opacity-80">Campeão</div>
        <TeamName team={champ} size="lg" showOwner={false} className="text-xl font-extrabold" />
        <div className="text-xs opacity-80">de {PLAYERS[champ.owner].name}</div>
      </div>
    </div>
  )
}

function PendingTies({ c, canEdit }: { c: Championship; canEdit: boolean }) {
  const ties = c.stages.flatMap((s) => s.ties.map((t) => ({ s, t })))
  const relevant = ties.filter(({ t }) => {
    const ms = c.matches.filter((m) => t.matchIds.includes(m.id))
    return ms.every(isPlayed)
  })
  if (!relevant.length) return null
  return (
    <div className="space-y-3">
      <h3 className="font-bold">Confrontos decididos</h3>
      {[...relevant].reverse().map(({ s, t }) => (
        <div key={t.id}>
          <div className="mb-1 text-xs font-semibold uppercase text-neutral-500">{s.name}</div>
          <TieConfirm c={c} tie={t} canEdit={canEdit} />
        </div>
      ))}
    </div>
  )
}

function GamesTab({ c }: { c: Championship }) {
  const pending = c.matches.filter((m) => !isPlayed(m)).length
  const [filter, setFilter] = useState<'pend' | 'all' | 'done'>(pending ? 'pend' : 'all')
  const show = (m: Match) => (filter === 'all' ? true : filter === 'pend' ? !isPlayed(m) : isPlayed(m))

  // Seções: fases do mata-mata (mais recente primeiro) e depois as rodadas dos grupos.
  const sections: { title: string; matches: Match[] }[] = []
  for (const s of [...c.stages].reverse()) {
    const ids = new Set(s.ties.flatMap((t) => t.matchIds))
    sections.push({ title: s.name, matches: c.matches.filter((m) => ids.has(m.id)).sort((a, b) => (a.leg ?? 1) - (b.leg ?? 1)) })
  }
  const rounds = [...new Set(c.matches.filter((m) => m.phase === 'group').map((m) => m.round))].sort((a, b) => a - b)
  for (const r of rounds) {
    sections.push({ title: `Rodada ${r}`, matches: c.matches.filter((m) => m.phase === 'group' && m.round === r) })
  }

  const visible = sections.map((s) => ({ ...s, matches: s.matches.filter(show) })).filter((s) => s.matches.length)

  return (
    <div className="space-y-5">
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'pend', label: `A jogar (${pending})` },
          { value: 'done', label: 'Jogados' },
          { value: 'all', label: 'Todos' },
        ]}
      />
      {visible.length === 0 && (
        <Empty icon="✅" title={filter === 'pend' ? 'Nenhum jogo pendente' : 'Nenhum jogo aqui'}>
          {filter === 'pend' && c.status === 'active' ? 'Veja se é hora de avançar de fase.' : null}
        </Empty>
      )}
      {visible.map((s) => (
        <section key={s.title}>
          <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-neutral-500">{s.title}</h3>
          <div className="grid gap-2 md:grid-cols-2">
            {s.matches.map((m) => (
              <MatchCard key={m.id} c={c} m={m} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
