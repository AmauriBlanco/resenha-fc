import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { PairEditor } from '../components/PairEditor'
import { validatePairs, type DraftPair } from '../components/pairs'
import { TeamName } from '../components/Team'
import { Button, ButtonLink, Card, Empty, PageHeader, Select } from '../components/ui'
import { useAuth } from '../data/auth'
import { updateChampionship, useChampionship } from '../data/store'
import { addKnockoutStage, advanceState, defaultQualifiers, groupMatches, teamOf } from '../domain/championship'
import { isPowerOfTwo } from '../domain/ids'
import { nextPairsFromStage, STAGE_NAMES, stageKindForTies, suggestGroupCross } from '../domain/knockout'
import { computeStandings, isPlayed } from '../domain/standings'
import type { Championship } from '../domain/types'
import { NotFound } from './NotFound'

export function AdvancePage() {
  const { id } = useParams()
  const c = useChampionship(id)
  const { canEdit } = useAuth()
  if (!c) return <NotFound />
  if (!canEdit) return <Empty title="Só quem está logado pode avançar fases." />
  const st = advanceState(c)
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader back={`/c/${c.id}`} title="Avançar fase" subtitle={c.name} />
      {st.kind === 'groups-to-knockout' && <FromGroups c={c} />}
      {st.kind === 'next-stage' && <FromStage c={c} />}
      {st.kind === 'waiting' && <Empty icon="⏳" title="Ainda não dá para avançar">{st.reason}</Empty>}
      {st.kind === 'finish' && (
        <Empty icon="🏆" title="A final já foi decidida!">
          <ButtonLink to={`/c/${c.id}/premiacao`} className="mt-3">
            Ir para a premiação
          </ButtonLink>
        </Empty>
      )}
      {st.kind === 'finished' && <Empty icon="🏁" title="Campeonato finalizado" />}
    </div>
  )
}

function useCreateStage(c: Championship) {
  const navigate = useNavigate()
  return async (pairs: DraftPair[]) => {
    await updateChampionship(c.id, (x) => addKnockoutStage(x, pairs))
    navigate(`/c/${c.id}?aba=chave`, { replace: true })
  }
}

function FromGroups({ c }: { c: Championship }) {
  const create = useCreateStage(c)
  const pending = c.matches.filter((m) => m.phase === 'group' && !isPlayed(m)).length
  const tables = useMemo(
    () =>
      c.groups.map((g) => ({
        g,
        rows: computeStandings(
          g.teamIds,
          groupMatches(c, g.id),
          (tid) => teamOf(c, tid)?.name ?? tid,
        ),
      })),
    [c],
  )
  const defaultPer = defaultQualifiers(c.settings)
  const [per, setPer] = useState(defaultPer)
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(tables.flatMap((t) => t.rows.slice(0, defaultPer).map((r) => r.teamId))))
  const [pairs, setPairs] = useState<DraftPair[]>([])

  const qualifiedByGroup = tables.map((t) => t.rows.filter((r) => chosen.has(r.teamId)).map((r) => r.teamId))
  const total = chosen.size
  const qualifiedTeams = c.teams.filter((t) => chosen.has(t.id))

  function applyPer(n: number) {
    setPer(n)
    setChosen(new Set(tables.flatMap((t) => t.rows.slice(0, n).map((r) => r.teamId))))
    setPairs([])
  }
  function toggle(tid: string) {
    const next = new Set(chosen)
    if (next.has(tid)) next.delete(tid)
    else next.add(tid)
    setChosen(next)
    setPairs([])
  }
  const suggest = () => setPairs(suggestGroupCross(qualifiedByGroup) as DraftPair[])
  const manual = () => setPairs(Array.from({ length: total / 2 }, () => ['', ''] as DraftPair))

  const sizeError = !isPowerOfTwo(total) ? `Escolha 2, 4, 8, 16 ou 32 classificados (agora: ${total}).` : null
  const pairsError = pairs.length ? validatePairs(pairs) : 'Monte os confrontos.'

  return (
    <div className="space-y-5">
      {pending > 0 && (
        <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-700 dark:text-amber-400">
          ⚠️ Ainda há {pending} jogo(s) da fase de grupos sem resultado. Dá para avançar mesmo assim, se vocês quiserem.
        </p>
      )}

      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="flex-1 font-bold">1. Quem passa?</h2>
          <label className="flex items-center gap-2 text-sm">
            Por grupo:
            <Select className="!w-auto" value={per} onChange={(e) => applyPer(+e.target.value)}>
              {Array.from({ length: c.settings.teamsPerGroup }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {tables.map(({ g, rows }) => (
            <div key={g.id} className="rounded-xl border border-neutral-200 p-3 dark:border-night-800">
              <div className="mb-2 font-bold">{g.name}</div>
              <ul className="space-y-1">
                {rows.map((r, i) => (
                  <li key={r.teamId}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-sm hover:bg-neutral-100 dark:hover:bg-night-800">
                      <input type="checkbox" className="size-4 accent-brand-500" checked={chosen.has(r.teamId)} onChange={() => toggle(r.teamId)} />
                      <span className="w-4 text-xs font-bold text-neutral-400">{i + 1}º</span>
                      <TeamName team={teamOf(c, r.teamId)} className="flex-1" />
                      <span className="text-xs tabular-nums text-neutral-500">
                        {r.points} pts · {r.gd > 0 ? '+' : ''}
                        {r.gd}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className={`mt-3 text-sm font-medium ${sizeError ? 'text-amber-600' : 'text-emerald-600'}`}>
          {sizeError ?? `${total} classificados → ${STAGE_NAMES[stageKindForTies(total / 2)]}`}
        </p>
      </Card>

      {!sizeError && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="flex-1 font-bold">2. Confrontos</h2>
            <Button variant="secondary" onClick={suggest}>
              Sugerir cruzamento (1ºA x 2ºB)
            </Button>
            <Button variant="ghost" onClick={manual}>
              Montar do zero
            </Button>
          </div>
          {pairs.length > 0 ? (
            <PairEditor pairs={pairs} teams={qualifiedTeams} onChange={setPairs} />
          ) : (
            <p className="py-6 text-center text-sm text-neutral-500">Use a sugestão ou monte os confrontos do zero.</p>
          )}
          <p className="mt-3 text-xs text-neutral-500">O primeiro time de cada confronto tem o mando no jogo de ida. A ordem dos confrontos define a chave.</p>
        </Card>
      )}

      <div className="flex justify-end">
        <Button disabled={!!sizeError || !!pairsError} onClick={() => create(pairs)}>
          Criar {sizeError ? 'mata-mata' : STAGE_NAMES[stageKindForTies(total / 2)].toLowerCase()} →
        </Button>
      </div>
    </div>
  )
}

function FromStage({ c }: { c: Championship }) {
  const create = useCreateStage(c)
  const st = advanceState(c)
  const from = st.kind === 'next-stage' ? st.from : null
  const [pairs, setPairs] = useState<DraftPair[]>(() => (from ? (nextPairsFromStage(from) as DraftPair[]) : []))
  if (!from) return null
  const winners = from.ties.map((t) => t.winnerId!)
  const teams = c.teams.filter((t) => winners.includes(t.id))
  const nextKind = stageKindForTies(pairs.length)
  const err = validatePairs(pairs)

  return (
    <div className="space-y-5">
      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="flex-1 font-bold">
            {STAGE_NAMES[nextKind]} <span className="font-normal text-neutral-500">— classificados da {from.name.toLowerCase()}</span>
          </h2>
          <Button variant="secondary" onClick={() => setPairs(nextPairsFromStage(from) as DraftPair[])}>
            Seguir a chave
          </Button>
        </div>
        <PairEditor pairs={pairs} teams={teams} onChange={setPairs} />
        {nextKind === 'final' && c.settings.thirdPlace && (
          <p className="mt-3 text-sm text-neutral-500">🥉 A disputa de 3º lugar entre os perdedores da semifinal será criada junto.</p>
        )}
      </Card>
      <div className="flex justify-end">
        <Button disabled={!!err} onClick={() => create(pairs)}>
          Criar {STAGE_NAMES[nextKind].toLowerCase()} →
        </Button>
      </div>
    </div>
  )
}
