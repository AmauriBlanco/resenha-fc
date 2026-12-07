import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { TieConfirm } from '../components/TieConfirm'
import { useConfirm } from '../components/useConfirm'
import { Flag, OwnerChip } from '../components/Team'
import { Button, ButtonLink, Card, Input, PageHeader, Select } from '../components/ui'
import { useAuth } from '../data/auth'
import { resolvePlayer, savePlayers, updateChampionship, useChampionship, useDB } from '../data/store'
import { phaseLabel, teamOf } from '../domain/championship'
import { uid } from '../domain/ids'
import { isDecisiveMatch, needsPenalties, tieScore } from '../domain/knockout'
import type { ChampTeam, Goal, GoalType, Player, Side } from '../domain/types'
import { NotFound } from './NotFound'

interface DraftGoal {
  id: string
  side: Side
  player: string
  type: GoalType
  assist: string
}

const TYPE_LABEL: Record<GoalType, string> = { normal: 'Normal', penalty: 'Pênalti', own: 'Contra' }

/** Recria o formulário ao trocar de jogo (o estado do formulário nasce do jogo). */
export function MatchEditorRoute() {
  const { matchId } = useParams()
  return <MatchEditor key={matchId} />
}

function MatchEditor() {
  const { id, matchId } = useParams()
  const c = useChampionship(id)
  const db = useDB()
  const { canEdit } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const m = c?.matches.find((x) => x.id === matchId)
  // Aba de onde a pessoa veio (Jogos ou Chave), para voltar para o mesmo lugar.
  const de = params.get('de')
  const from = de === 'chave' || de === 'tabela' ? de : 'jogos'

  const nameOf = (pid?: string | null) => (pid ? (db.players.find((p) => p.id === pid)?.name ?? '') : '')
  const [home, setHome] = useState<string>(m?.homeScore?.toString() ?? '')
  const [away, setAway] = useState<string>(m?.awayScore?.toString() ?? '')
  const [penH, setPenH] = useState<string>(m?.penalties?.home.toString() ?? '')
  const [penA, setPenA] = useState<string>(m?.penalties?.away.toString() ?? '')
  const [goals, setGoals] = useState<DraftGoal[]>(
    () => m?.goals.map((g) => ({ id: g.id, side: g.side, player: nameOf(g.playerId), type: g.type, assist: nameOf(g.assistId) })) ?? [],
  )
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [confirmDialog, ask] = useConfirm()

  const tie = useMemo(() => c?.stages.flatMap((s) => s.ties).find((t) => t.id === m?.tieId), [c, m])

  if (!c || !m) return <NotFound />
  const homeTeam = teamOf(c, m.homeId)!
  const awayTeam = teamOf(c, m.awayId)!
  const hs = home === '' ? null : Math.max(0, Math.floor(+home))
  const as = away === '' ? null : Math.max(0, Math.floor(+away))
  const showPens = !!tie && needsPenalties(tie, c.matches, m.id, hs, as)
  const readOnly = !canEdit

  // Time do jogador que marcou (gol contra: o adversário de quem recebe o gol)
  const scorerTeam = (g: DraftGoal) => ((g.side === 'home') !== (g.type === 'own') ? homeTeam : awayTeam)
  const countSide = (s: Side) => goals.filter((g) => g.side === s).length
  const mismatch = hs !== null && as !== null && goals.length > 0 && (countSide('home') !== hs || countSide('away') !== as)
  const missingGoals = hs !== null && as !== null && goals.length === 0 && hs + as > 0

  // Ida e volta: mostra o agregado
  const aggregate = tie && tie.matchIds.length > 1 && hs !== null && as !== null ? tieScore(tie, c.matches.map((x) => (x.id === m.id ? { ...x, homeScore: hs, awayScore: as } : x))) : null

  const playersOf = (teamId: string) => db.players.filter((p) => p.teamId === teamId).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  function addGoal(side: Side) {
    setGoals([...goals, { id: uid('g_'), side, player: '', type: 'normal', assist: '' }])
  }
  const updGoal = (gid: string, patch: Partial<DraftGoal>) => setGoals(goals.map((g) => (g.id === gid ? { ...g, ...patch } : g)))

  async function save(clear = false) {
    setError(null)
    if (clear) {
      await updateChampionship(c!.id, (x) => ({
        ...x,
        matches: x.matches.map((mm) => (mm.id === m!.id ? { ...mm, homeScore: null, awayScore: null, penalties: null, goals: [], playedAt: null } : mm)),
      }))
      setHome('')
      setAway('')
      setPenH('')
      setPenA('')
      setGoals([])
      return
    }
    if (hs === null || as === null) return setError('Informe o placar dos dois times.')
    if (goals.some((g) => !g.player.trim())) return setError('Preencha o jogador de cada gol (ou remova a linha).')
    let penalties = null
    if (showPens && (penH !== '' || penA !== '')) {
      const ph = Math.floor(+penH)
      const pa = Math.floor(+penA)
      if (penH === '' || penA === '' || ph < 0 || pa < 0) return setError('Informe os pênaltis dos dois times.')
      if (ph === pa) return setError('A disputa de pênaltis não pode terminar empatada.')
      penalties = { home: ph, away: pa }
    }

    const pending: Player[] = []
    const getPlayer = (name: string, teamId: string) => {
      const p = resolvePlayer(name, teamId, pending)
      if (!db.players.some((x) => x.id === p.id) && !pending.some((x) => x.id === p.id)) pending.push(p)
      return p
    }
    const finalGoals: Goal[] = goals.map((g) => {
      const team = scorerTeam(g)
      const scorer = getPlayer(g.player, team.id)
      const assist = g.type !== 'own' && g.assist.trim() ? getPlayer(g.assist, team.id) : null
      return { id: g.id, side: g.side, playerId: scorer.id, type: g.type, assistId: assist?.id ?? null }
    })

    await savePlayers(pending)
    await updateChampionship(c!.id, (x) => ({
      ...x,
      matches: x.matches.map((mm) =>
        mm.id === m!.id ? { ...mm, homeScore: hs, awayScore: as, penalties, goals: finalGoals, playedAt: mm.playedAt ?? new Date().toISOString() } : mm,
      ),
    }))
    setSaved(true)
    if (m!.phase === 'group' || !tie || !isDecisiveMatch(tie, m!.id)) {
      navigate(`/c/${c!.id}?aba=${from}`)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      {confirmDialog}
      <PageHeader back={`/c/${c.id}?aba=${from}`} title={readOnly ? 'Jogo' : m.homeScore === null ? 'Lançar resultado' : 'Editar resultado'} subtitle={`${c.name} · ${phaseLabel(c, m)}`} />

      {/* Placar */}
      <Card className="!p-0 overflow-hidden">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-gradient-to-b from-night-950 to-night-900 px-3 py-6 text-white sm:px-6">
          <TeamSide team={homeTeam} label="Mandante" />
          <div className="flex items-center gap-2">
            <ScoreInput value={home} onChange={setHome} disabled={readOnly} label={`Gols de ${homeTeam.name}`} />
            <span className="text-2xl font-black text-neutral-500">x</span>
            <ScoreInput value={away} onChange={setAway} disabled={readOnly} label={`Gols de ${awayTeam.name}`} />
          </div>
          <TeamSide team={awayTeam} label="Visitante" />
        </div>
        {aggregate && (
          <div className="border-t border-night-800 bg-night-900 py-2 text-center text-xs text-neutral-300">
            Agregado: {teamOf(c, tie!.aId)?.code} {aggregate.a} x {aggregate.b} {teamOf(c, tie!.bId)?.code}
          </div>
        )}
        {showPens && (
          <div className="border-t border-amber-500/30 bg-amber-500/10 px-4 py-3">
            <div className="mb-2 text-center text-sm font-semibold text-amber-700 dark:text-amber-400">
              Empate{tie!.matchIds.length > 1 ? ' no agregado' : ''} — disputa de pênaltis
            </div>
            <div className="flex items-center justify-center gap-3">
              <Flag team={homeTeam} />
              <ScoreInput small value={penH} onChange={setPenH} disabled={readOnly} label="Pênaltis mandante" />
              <span className="font-bold text-neutral-400">x</span>
              <ScoreInput small value={penA} onChange={setPenA} disabled={readOnly} label="Pênaltis visitante" />
              <Flag team={awayTeam} />
            </div>
            <p className="mt-2 text-center text-[11px] text-neutral-500">Gols da disputa de pênaltis não entram na artilharia.</p>
          </div>
        )}
      </Card>

      {/* Gols */}
      <Card className="mt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="flex-1 font-bold">Gols</h2>
          {!readOnly && (
            <>
              <Button variant="secondary" className="!py-1.5" onClick={() => addGoal('home')}>
                <Flag team={homeTeam} size="sm" /> ＋ Gol
              </Button>
              <Button variant="secondary" className="!py-1.5" onClick={() => addGoal('away')}>
                <Flag team={awayTeam} size="sm" /> ＋ Gol
              </Button>
            </>
          )}
        </div>

        {goals.length === 0 && <p className="py-4 text-center text-sm text-neutral-500">Nenhum gol lançado.</p>}

        <ul className="space-y-2">
          {goals.map((g, i) => {
            const team = scorerTeam(g)
            const credited = g.side === 'home' ? homeTeam : awayTeam
            return (
              <li key={g.id} className="animate-fade-up rounded-xl border border-neutral-200 p-2.5 dark:border-night-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-5 text-center text-xs font-bold text-neutral-400">{i + 1}</span>
                  <button
                    disabled={readOnly}
                    onClick={() => updGoal(g.id, { side: g.side === 'home' ? 'away' : 'home' })}
                    className="flex items-center gap-1.5 rounded-lg bg-neutral-100 px-2 py-1 text-xs font-semibold dark:bg-night-800"
                    title="Gol para qual time (toque para trocar)"
                  >
                    <Flag team={credited} size="sm" /> {credited.code}
                  </button>
                  <Select
                    disabled={readOnly}
                    value={g.type}
                    onChange={(e) => updGoal(g.id, { type: e.target.value as GoalType, assist: e.target.value === 'own' ? '' : g.assist })}
                    className="!w-auto !py-1 text-xs"
                  >
                    {Object.entries(TYPE_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </Select>
                  {!readOnly && (
                    <button onClick={() => {
                        const remove = () => setGoals((gs) => gs.filter((x) => x.id !== g.id))
                        // Linha vazia (sem autor nem assistência) sai direto; com dados, confirma.
                        if (!g.player.trim() && !g.assist.trim()) return remove()
                        ask({
                          title: 'Remover gol?',
                          message: <>O gol de <b>{g.player.trim() || 'autor não informado'}</b> será removido da lista. Ele só some de vez quando você salvar.</>,
                          confirmLabel: 'Remover gol',
                          onConfirm: remove,
                        })
                      }} className="ml-auto px-2 text-lg text-neutral-400 hover:text-brand-500" aria-label="Remover gol">
                      ×
                    </button>
                  )}
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-0.5 flex items-center gap-1 text-[11px] font-medium text-neutral-500">
                      {g.type === 'own' ? <>Jogador ({team.name}) que fez contra</> : <>Autor do gol ({team.name})</>}
                    </span>
                    <Input
                      disabled={readOnly}
                      list={`pl-${team.id}`}
                      value={g.player}
                      onChange={(e) => updGoal(g.id, { player: e.target.value })}
                      placeholder="Nome do jogador"
                      className="!py-1.5"
                    />
                  </label>
                  {g.type !== 'own' && (
                    <label className="block">
                      <span className="mb-0.5 block text-[11px] font-medium text-neutral-500">Assistência (opcional)</span>
                      <Input
                        disabled={readOnly}
                        list={`pl-${team.id}`}
                        value={g.assist}
                        onChange={(e) => updGoal(g.id, { assist: e.target.value })}
                        placeholder="—"
                        className="!py-1.5"
                      />
                    </label>
                  )}
                </div>
              </li>
            )
          })}
        </ul>

        {[homeTeam, awayTeam].map((t) => (
          <datalist key={t.id} id={`pl-${t.id}`}>
            {playersOf(t.id).map((p) => (
              <option key={p.id} value={p.name} />
            ))}
          </datalist>
        ))}

        {mismatch && (
          <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-700 dark:text-amber-400">
            ⚠️ Os gols lançados ({countSide('home')} x {countSide('away')}) não batem com o placar ({hs} x {as}).
          </p>
        )}
        {missingGoals && <p className="mt-3 text-xs text-neutral-500">Dica: lance os gols para alimentar a artilharia.</p>}
      </Card>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm font-medium text-red-600">{error}</p>}

      {!readOnly && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => save()} className="flex-1 sm:flex-none">
            💾 Salvar resultado
          </Button>
          {m.homeScore !== null && (
            <Button variant="ghost" onClick={() =>
                ask({
                  title: 'Apagar resultado?',
                  message: 'O placar, os pênaltis e todos os gols deste jogo serão apagados. O jogo volta a ficar pendente.',
                  confirmLabel: 'Apagar resultado',
                  onConfirm: () => save(true),
                })
              }>
              Apagar resultado
            </Button>
          )}
          {saved && <span className="self-center text-sm font-semibold text-emerald-600">✓ Salvo</span>}
        </div>
      )}

      {tie && isDecisiveMatch(tie, m.id) && (
        <div className="mt-6">
          <TieConfirm c={c} tie={tie} canEdit={canEdit} />
        </div>
      )}

      {m.phase === 'knockout' && (
        <div className="mt-6 flex flex-wrap gap-2 border-t border-neutral-200 pt-4 dark:border-night-800">
          <ButtonLink to={`/c/${c.id}?aba=chave`} variant="secondary">
            ← Voltar para o chaveamento
          </ButtonLink>
          {tie && tie.matchIds.length > 1 && (
            <ButtonLink to={`/c/${c.id}/jogo/${tie.matchIds.find((x) => x !== m.id)}?de=${from}`} variant="ghost">
              {m.leg === 1 ? 'Ir para o jogo de volta →' : '← Ir para o jogo de ida'}
            </ButtonLink>
          )}
        </div>
      )}
    </div>
  )
}

function TeamSide({ team, label }: { team: ChampTeam; label: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <Flag team={team} size="xl" />
      <div className="w-full truncate text-sm font-bold sm:text-base">{team.name}</div>
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-neutral-400">
        {label} <OwnerChip owner={team.owner} short />
      </div>
    </div>
  )
}

function ScoreInput({
  value,
  onChange,
  disabled,
  label,
  small,
}: {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  label: string
  small?: boolean
}) {
  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={99}
      aria-label={label}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 2))}
      onFocus={(e) => e.target.select()}
      placeholder="–"
      className={`${
        small ? 'size-11 text-xl' : 'size-14 text-3xl sm:size-16 sm:text-4xl'
      } ${
        small ? 'border-neutral-300 bg-white dark:border-white/10 dark:bg-white/5' : 'border-white/10 bg-white/5 focus:bg-white/10'
      } rounded-xl border-2 text-center font-black tabular-nums text-inherit outline-none transition placeholder:text-neutral-500 focus:border-brand-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
    />
  )
}
