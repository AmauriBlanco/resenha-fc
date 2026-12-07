import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { PairEditor } from '../components/PairEditor'
import { validatePairs, type DraftPair } from '../components/pairs'
import { Flag, OwnerChip, TeamName } from '../components/Team'
import { Button, Card, Field, Input, Modal, PageHeader, Segmented, Select } from '../components/ui'
import { PLAYERS } from '../config/players'
import { useConfirm } from '../components/useConfirm'
import { saveChampionship, saveCustomTeam, useDB } from '../data/store'
import { createChampionship, defaultQualifiers, drawGroups, GROUP_LETTERS, groupStageMatchCount, qualifierOptions } from '../domain/championship'
import { uid, shuffle } from '../domain/ids'
import { pairsFromOrder, STAGE_NAMES, stageKindForTies } from '../domain/knockout'
import { CUSTOM_COLORS, NATIONAL_TEAMS } from '../domain/teams'
import type { ChampTeam, Format, GroupMode, Legs, Owner, Settings, Team } from '../domain/types'

const STEPS = ['Formato', 'Regras', 'Seleções', 'Distribuição', 'Revisão']
const KO_SIZES = [2, 4, 8, 16, 32]

export function NewChampionship() {
  const db = useDB()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)

  const [name, setName] = useState('')
  const [format, setFormat] = useState<Format>('groups')
  const [settings, setSettings] = useState<Settings>({
    groupMode: 'cross',
    groupCount: 2,
    teamsPerGroup: 4,
    groupLegs: 1,
    knockoutLegs: 1,
    finalLegs: 1,
    thirdPlace: false,
  })
  const [koSize, setKoSize] = useState(8)
  const [selected, setSelected] = useState<ChampTeam[]>([])
  const [distMode, setDistMode] = useState<'draw' | 'manual'>('draw')
  const [groups, setGroups] = useState<string[][]>([])
  const [pairs, setPairs] = useState<DraftPair[]>([])
  const [drawnByOwner, setDrawnByOwner] = useState(true)
  const cross = format === 'groups' && settings.groupMode === 'cross'

  const needed = format === 'groups' ? settings.groupCount * settings.teamsPerGroup : koSize
  const set = (s: Partial<Settings>) => setSettings({ ...settings, ...s })

  // ---------- Distribuição ----------
  function draw(teams = selected) {
    if (format === 'groups') {
      // Automático: seleções do Amauro nos grupos A, C...; do Dodô nos grupos B, D...
      const d = drawGroups(teams, settings.groupCount, settings.teamsPerGroup)
      setGroups(d.groups)
      setDrawnByOwner(d.byOwner)
    } else {
      setPairs(pairsFromOrder(shuffle(teams.map((t) => t.id))) as DraftPair[])
    }
  }
  function startManual() {
    if (format === 'groups') setGroups(Array.from({ length: settings.groupCount }, () => []))
    else setPairs(Array.from({ length: koSize / 2 }, () => ['', ''] as DraftPair))
  }

  const groupError = useMemo(() => {
    if (format !== 'groups') return null
    const placed = groups.flat()
    if (placed.length !== needed || new Set(placed).size !== needed) return 'Coloque todas as seleções nos grupos.'
    if (groups.some((g) => g.length !== settings.teamsPerGroup)) return `Cada grupo precisa de ${settings.teamsPerGroup} seleções.`
    return null
  }, [format, groups, needed, settings.teamsPerGroup])

  const distError = format === 'groups' ? groupError : pairs.length !== koSize / 2 ? 'Monte a chave.' : validatePairs(pairs)

  // ---------- Navegação ----------
  const canNext = [
    name.trim().length > 0,
    true,
    selected.length === needed,
    !distError,
    true,
  ][step]

  function next() {
    if (step === 2) {
      // Entrando na distribuição: já deixa um sorteio pronto.
      setDistMode('draw')
      draw()
    }
    setStep(step + 1)
  }

  async function create() {
    const c = createChampionship({
      name,
      format,
      settings: format === 'groups' ? { ...settings, qualifiersPerGroup: qOptions.length ? qualifiers : undefined } : { ...settings, groupCount: 0, teamsPerGroup: 0, thirdPlace: settings.thirdPlace && koSize >= 4 },
      teams: selected,
      groups: format === 'groups' ? groups : undefined,
      bracket: format === 'knockout' ? pairs : undefined,
    })
    await saveChampionship(c)
    navigate(`/c/${c.id}`, { replace: true })
  }

  const matchCount = format === 'groups' ? groupStageMatchCount(settings) : null
  const qOptions = qualifierOptions(settings.groupCount, settings.teamsPerGroup)
  const qualifiers = defaultQualifiers(settings)
  const qualified = qualifiers * settings.groupCount
  const stageFor = (total: number) => (total >= 2 ? STAGE_NAMES[stageKindForTies(total / 2)] : '')
  /** "na final", "na semifinal", "nas quartas de final"... */
  const startsAt = (total: number) => {
    const kind = stageKindForTies(total / 2)
    return `${kind === 'final' || kind === 'sf' ? 'na' : 'nas'} ${stageFor(total).toLowerCase()}`
  }
  const setMode = (groupMode: GroupMode) =>
    set({ groupMode, groupCount: groupMode === 'cross' && settings.groupCount % 2 ? settings.groupCount + 1 : settings.groupCount })

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Novo campeonato" back="/" />

      {/* Etapas */}
      <ol className="mb-6 flex items-center gap-1 overflow-x-auto">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-1">
            <button
              disabled={i > step}
              onClick={() => setStep(i)}
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                i === step
                  ? 'bg-brand-500 text-white'
                  : i < step
                    ? 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300 dark:bg-night-800 dark:text-neutral-300'
                    : 'text-neutral-400'
              }`}
            >
              <span className="grid size-5 place-items-center rounded-full bg-black/10 text-[10px] dark:bg-white/10">{i < step ? '✓' : i + 1}</span>
              {s}
            </button>
            {i < STEPS.length - 1 && <span className="h-px w-3 bg-neutral-300 dark:bg-night-700" />}
          </li>
        ))}
      </ol>

      <Card key={step}>
        {step === 0 && (
          <div className="space-y-5">
            <Field label="Nome do campeonato">
              <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Copa da Resenha 2027" maxLength={60} />
            </Field>
            <div>
              <span className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">Formato</span>
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ['groups', '🏟️', 'Grupos + mata-mata', 'Fase de grupos (cruzados ou todos contra todos); depois vocês escolhem quem passa.'],
                    ['knockout', '⚔️', 'Mata-mata direto', 'Chave eliminatória do início ao fim.'],
                  ] as const
                ).map(([v, icon, title, desc]) => (
                  <button
                    key={v}
                    onClick={() => setFormat(v)}
                    className={`rounded-2xl border-2 p-4 text-left transition ${
                      format === v ? 'border-brand-500 bg-brand-500/5' : 'border-neutral-200 hover:border-neutral-300 dark:border-night-700'
                    }`}
                  >
                    <div className="text-3xl">{icon}</div>
                    <div className="mt-2 font-bold">{title}</div>
                    <div className="mt-1 text-sm text-neutral-500">{desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            {format === 'groups' ? (
              <>
                <div>
                  <span className="mb-2 block text-sm font-medium text-neutral-700 dark:text-neutral-300">Jogos da fase de grupos</span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ['cross', 'Grupos cruzados', 'Grupo A só enfrenta o Grupo B (C x D...). No sorteio, Amauro fica num grupo e Dodô no outro.'],
                        ['internal', 'Dentro do grupo', 'Todos contra todos dentro do próprio grupo.'],
                      ] as const
                    ).map(([v, title, desc]) => (
                      <button
                        key={v}
                        onClick={() => setMode(v)}
                        className={`rounded-2xl border-2 p-3 text-left transition ${
                          settings.groupMode === v ? 'border-brand-500 bg-brand-500/5' : 'border-neutral-200 hover:border-neutral-300 dark:border-night-700'
                        }`}
                      >
                        <div className="font-bold">{title}</div>
                        <div className="mt-1 text-xs text-neutral-500">{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Quantidade de grupos">
                    <Select value={settings.groupCount} onChange={(e) => set({ groupCount: +e.target.value })}>
                      {(cross ? [2, 4, 6, 8] : [1, 2, 3, 4, 5, 6, 7, 8]).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Seleções por grupo">
                    <Select value={settings.teamsPerGroup} onChange={(e) => set({ teamsPerGroup: +e.target.value })}>
                      {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Classificados por grupo</span>
                  {qOptions.length ? (
                    <Segmented
                      value={qualifiers}
                      onChange={(n) => set({ qualifiersPerGroup: n })}
                      options={qOptions.map((n) => ({ value: n, label: `${n}` }))}
                    />
                  ) : (
                    <span className="text-xs text-amber-600">Com {settings.groupCount} grupos não fecha uma chave certinha — escolham na hora de avançar.</span>
                  )}
                </div>
                {qOptions.length > 0 && (
                  <p className="-mt-3 text-right text-xs text-neutral-500">
                    {qualified} no mata-mata → começa {startsAt(qualified)}
                  </p>
                )}
                <LegsField label="Jogos nos grupos" value={settings.groupLegs} onChange={(v) => set({ groupLegs: v })} a="Turno único" b="Ida e volta" />
              </>
            ) : (
              <Field label="Tamanho da chave">
                <Segmented value={koSize} onChange={setKoSize} options={KO_SIZES.map((n) => ({ value: n, label: `${n}` }))} />
              </Field>
            )}
            <LegsField label="Mata-mata" value={settings.knockoutLegs} onChange={(v) => set({ knockoutLegs: v })} />
            <LegsField label="Final" value={settings.finalLegs} onChange={(v) => set({ finalLegs: v })} />
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                className="size-5 accent-brand-500"
                checked={settings.thirdPlace}
                onChange={(e) => set({ thirdPlace: e.target.checked })}
              />
              <span className="text-sm font-medium">Disputa de 3º lugar</span>
            </label>
            <p className="rounded-xl bg-neutral-100 p-3 text-sm text-neutral-600 dark:bg-night-800 dark:text-neutral-300">
              {format === 'groups' ? (
                <>
                  <b>{needed}</b> seleções{cross ? <> (<b>{needed / 2}</b> de cada um)</> : null} · <b>{matchCount}</b> jogos na fase de grupos
                  {cross ? ', todos Amauro x Dodô' : ''}. A passagem para o mata-mata é manual: vocês escolhem quem passa.
                </>
              ) : (
                <>
                  <b>{needed}</b> seleções na chave. Empate no jogo único ou no agregado vai para os pênaltis (sem gol fora de casa).
                </>
              )}
            </p>
          </div>
        )}

        {step === 2 && (
          <TeamPicker needed={needed} perOwner={format === 'groups' && settings.groupCount % 2 === 0 ? needed / 2 : undefined} selected={selected} onChange={setSelected} customTeams={db.customTeams} />
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                value={distMode}
                onChange={(m) => {
                  setDistMode(m)
                  if (m === 'draw') draw()
                  else startManual()
                }}
                options={[
                  { value: 'draw', label: '🎲 Sorteio' },
                  { value: 'manual', label: '✋ Manual' },
                ]}
              />
              {distMode === 'draw' && (
                <Button variant="secondary" onClick={() => draw()}>
                  Sortear de novo
                </Button>
              )}
            </div>
            {format === 'groups' && distMode === 'draw' && (
              <p className={`rounded-xl px-3 py-2 text-sm ${drawnByOwner ? 'bg-neutral-100 text-neutral-600 dark:bg-night-800 dark:text-neutral-300' : 'bg-amber-500/10 font-medium text-amber-700 dark:text-amber-400'}`}>
                {drawnByOwner
                  ? `Seleções do ${PLAYERS.p1.name} ${groupList(groups.length, 0)}; do ${PLAYERS.p2.name} ${groupList(groups.length, 1)}.`
                  : `Sorteio livre: para separar por dono, cada um precisa ter ${needed / 2} seleções${settings.groupCount % 2 ? ' e o número de grupos precisa ser par' : ''}. Use o modo manual se quiser montar do seu jeito.`}
              </p>
            )}
            {format === 'groups' ? (
              <GroupsEditor groups={groups} teams={selected} perGroup={settings.teamsPerGroup} manual={distMode === 'manual'} cross={cross} onChange={setGroups} />
            ) : (
              <PairEditor pairs={pairs} teams={selected} onChange={setPairs} />
            )}
            {distError && distMode === 'manual' && <p className="text-sm font-medium text-amber-600">{distError}</p>}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold uppercase text-neutral-500">Campeonato</div>
              <div className="text-xl font-bold">{name}</div>
            </div>
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              <li>
                <b>Formato:</b> {format === 'groups' ? `${settings.groupCount} grupo(s) de ${settings.teamsPerGroup} + mata-mata` : `Mata-mata com ${koSize}`}
              </li>
              {format === 'groups' && (
                <li>
                  <b>Grupos:</b> {cross ? 'cruzados (A x B)' : 'todos contra todos'}, {settings.groupLegs === 1 ? 'turno único' : 'ida e volta'}
                </li>
              )}
              <li>
                <b>Mata-mata:</b> {settings.knockoutLegs === 1 ? 'jogo único' : 'ida e volta'}
              </li>
              <li>
                <b>Final:</b> {settings.finalLegs === 1 ? 'jogo único' : 'ida e volta'}
              </li>
              {format === 'groups' && qOptions.length > 0 && (
                <li>
                  <b>Classificados:</b> {qualifiers} por grupo ({qualified} → {stageFor(qualified).toLowerCase()})
                </li>
              )}
              <li>
                <b>3º lugar:</b> {settings.thirdPlace ? 'sim' : 'não'}
              </li>
              <li>
                <b>Seleções:</b> {PLAYERS.p1.name} {selected.filter((t) => t.owner === 'p1').length} · {PLAYERS.p2.name}{' '}
                {selected.filter((t) => t.owner === 'p2').length}
              </li>
            </ul>
            {format === 'groups' ? (
              <GroupsEditor groups={groups} teams={selected} perGroup={settings.teamsPerGroup} manual={false} cross={cross} onChange={() => {}} />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {pairs.map(([a, b], i) => (
                  <div key={i} className="flex items-center gap-2 rounded-xl bg-neutral-100 px-3 py-2 text-sm dark:bg-night-800">
                    <TeamName team={selected.find((t) => t.id === a)} className="flex-1" />
                    <span className="text-neutral-400">x</span>
                    <TeamName team={selected.find((t) => t.id === b)} reverse className="flex-1" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      <div className="mt-4 flex justify-between gap-3">
        <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
          ← Voltar
        </Button>
        {step < STEPS.length - 1 ? (
          <Button disabled={!canNext} onClick={next}>
            Continuar →
          </Button>
        ) : (
          <Button onClick={create}>🏁 Criar campeonato</Button>
        )}
      </div>
    </div>
  )
}

/** "no grupo A" / "nos grupos A e C" — grupos de índice par (0) ou ímpar (1). */
function groupList(count: number, parity: 0 | 1) {
  const letters = Array.from({ length: count }, (_, i) => GROUP_LETTERS[i]).filter((_, i) => i % 2 === parity)
  if (letters.length === 1) return `no grupo ${letters[0]}`
  return `nos grupos ${letters.slice(0, -1).join(', ')} e ${letters[letters.length - 1]}`
}

function LegsField({
  label,
  value,
  onChange,
  a = 'Jogo único',
  b = 'Ida e volta',
}: {
  label: string
  value: Legs
  onChange: (v: Legs) => void
  a?: string
  b?: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{label}</span>
      <Segmented
        value={value}
        onChange={onChange}
        options={[
          { value: 1 as Legs, label: a },
          { value: 2 as Legs, label: b },
        ]}
      />
    </div>
  )
}

// ---------- Escolha das seleções ----------

function TeamPicker({
  needed,
  perOwner,
  selected,
  onChange,
  customTeams,
}: {
  needed: number
  /** Quantas seleções cada um deve ter para o sorteio por dono. */
  perOwner?: number
  selected: ChampTeam[]
  onChange: (t: ChampTeam[]) => void
  customTeams: Team[]
}) {
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(false)
  const [confirmDialog, ask] = useConfirm()
  const all = [...customTeams, ...NATIONAL_TEAMS]
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const list = all.filter((t) => norm(t.name).includes(norm(q)) || norm(t.code).includes(norm(q)))
  const isSel = (id: string) => selected.some((t) => t.id === id)
  const count = (o: Owner) => selected.filter((t) => t.owner === o).length

  function toggle(t: Team) {
    if (isSel(t.id)) onChange(selected.filter((x) => x.id !== t.id))
    else if (selected.length < needed) onChange([...selected, { ...t, owner: count('p1') <= count('p2') ? 'p1' : 'p2' }])
  }
  const setOwner = (id: string, owner: Owner) => onChange(selected.map((t) => (t.id === id ? { ...t, owner } : t)))

  return (
    <div className="grid gap-5 md:grid-cols-[1fr_280px]">
      {confirmDialog}
      <div>
        <div className="mb-3 flex gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar seleção..." />
          <Button variant="secondary" onClick={() => setCreating(true)} className="whitespace-nowrap">
            ＋ Time
          </Button>
        </div>
        <div className="grid max-h-[420px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {list.map((t) => {
            const sel = isSel(t.id)
            return (
              <button
                key={t.id}
                onClick={() => toggle(t)}
                disabled={!sel && selected.length >= needed}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-sm transition disabled:opacity-40 ${
                  sel
                    ? 'border-brand-500 bg-brand-500/10 font-semibold'
                    : 'border-neutral-200 hover:border-neutral-400 dark:border-night-800 dark:hover:border-night-700'
                }`}
              >
                <Flag team={t} />
                <span className="truncate">{t.name}</span>
                {sel && <span className="ml-auto text-brand-500">✓</span>}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-sm font-bold">Escolhidas</span>
          <span className={`text-sm font-bold tabular-nums ${selected.length === needed ? 'text-emerald-600' : 'text-neutral-500'}`}>
            {selected.length}/{needed}
          </span>
        </div>
        <p className="mb-2 text-xs text-neutral-500">Toque no nome do dono para trocar.</p>
        <ul className="max-h-[380px] space-y-1 overflow-y-auto">
          {selected.map((t) => (
            <li key={t.id} className="flex items-center gap-2 rounded-lg bg-neutral-100 px-2 py-1.5 text-sm dark:bg-night-800">
              <TeamName team={t} showOwner={false} className="flex-1" />
              <button onClick={() => setOwner(t.id, t.owner === 'p1' ? 'p2' : 'p1')} title="Trocar dono">
                <OwnerChip owner={t.owner} />
              </button>
              <button
                onClick={() =>
                  ask({
                    title: 'Remover seleção?',
                    message: <><b>{t.name}</b> ({PLAYERS[t.owner].name}) sairá da lista de escolhidas.</>,
                    confirmLabel: 'Remover',
                    onConfirm: () => toggle(t),
                  })
                }
                className="px-1 text-neutral-400 hover:text-brand-500"
                aria-label="Remover"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        {selected.length > 0 && (
          <div className="mt-2 flex gap-3 text-xs text-neutral-500">
            {(['p1', 'p2'] as Owner[]).map((o) => (
              <span key={o} className={perOwner && count(o) !== perOwner ? 'font-semibold text-amber-600' : ''}>
                {PLAYERS[o].name}: <b>{count(o)}</b>
                {perOwner ? `/${perOwner}` : ''}
              </span>
            ))}
          </div>
        )}
        {perOwner && (
          <p className="mt-1 text-[11px] text-neutral-500">Para o sorteio separar por dono, cada um precisa de {perOwner} seleções.</p>
        )}
      </div>

      <CustomTeamModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={(t) => {
          setCreating(false)
          saveCustomTeam(t)
          if (selected.length < needed) onChange([...selected, { ...t, owner: count('p1') <= count('p2') ? 'p1' : 'p2' }])
        }}
      />
    </div>
  )
}

function CustomTeamModal({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (t: Team) => void }) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [color, setColor] = useState(CUSTOM_COLORS[0])
  const finalCode = (code || name.replace(/[^A-Za-zÀ-ú]/g, '').slice(0, 3)).toUpperCase()
  return (
    <Modal open={open} onClose={onClose} title="Novo time personalizado">
      <div className="space-y-4">
        <Field label="Nome">
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Resenha United" maxLength={30} />
        </Field>
        <Field label="Sigla (3 letras)">
          <Input value={code} onChange={(e) => setCode(e.target.value.slice(0, 3))} placeholder={finalCode || 'RES'} />
        </Field>
        <div>
          <span className="mb-1 block text-sm font-medium">Cor</span>
          <div className="flex flex-wrap gap-2">
            {CUSTOM_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`size-8 rounded-full ring-2 ring-offset-2 ring-offset-white dark:ring-offset-night-900 ${color === c ? 'ring-brand-500' : 'ring-transparent'}`}
                style={{ background: c, border: '1px solid #8884' }}
                aria-label={c}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-neutral-100 p-3 dark:bg-night-800">
          <Flag team={{ code: finalCode || '?', color }} size="lg" />
          <span className="font-semibold">{name || 'Prévia'}</span>
        </div>
        <Button
          className="w-full"
          disabled={!name.trim()}
          onClick={() => {
            onCreate({ id: uid('x_'), name: name.trim(), code: finalCode || 'TIM', color, custom: true })
            setName('')
            setCode('')
          }}
        >
          Criar time
        </Button>
      </div>
    </Modal>
  )
}

// ---------- Grupos ----------

function GroupsEditor({
  groups,
  teams,
  perGroup,
  manual,
  cross = false,
  onChange,
}: {
  groups: string[][]
  teams: ChampTeam[]
  perGroup: number
  manual: boolean
  cross?: boolean
  onChange: (g: string[][]) => void
}) {
  const placed = new Set(groups.flat())
  const unplaced = teams.filter((t) => !placed.has(t.id))
  const byId = (id: string) => teams.find((t) => t.id === id)
  /** Dono do grupo, se todas as seleções dele forem da mesma pessoa. */
  const groupOwner = (g: string[]) => {
    const owners = new Set(g.map((id) => byId(id)?.owner))
    return g.length && owners.size === 1 ? [...owners][0] : undefined
  }

  function put(teamId: string, g: number) {
    const next = groups.map((x) => x.filter((id) => id !== teamId))
    if (g >= 0) next[g] = [...next[g], teamId]
    onChange(next)
  }

  return (
    <div className="space-y-4">
      {manual && unplaced.length > 0 && (
        <div className="rounded-xl border border-dashed border-neutral-300 p-3 dark:border-night-700">
          <div className="mb-2 text-xs font-bold uppercase text-neutral-500">Sem grupo ({unplaced.length})</div>
          <div className="flex flex-wrap gap-2">
            {unplaced.map((t) => (
              <div key={t.id} className="flex items-center gap-1 rounded-lg bg-neutral-100 py-1 pr-1 pl-2 text-sm dark:bg-night-800">
                <TeamName team={t} />
                <Select className="!w-auto !py-1 text-xs" value="" onChange={(e) => put(t.id, +e.target.value)}>
                  <option value="" disabled>
                    Grupo…
                  </option>
                  {groups.map((g, i) => (
                    <option key={i} value={i} disabled={g.length >= perGroup}>
                      {GROUP_LETTERS[i]} ({g.length}/{perGroup})
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g, i) => (
          <div key={i} className="rounded-xl border border-neutral-200 p-3 dark:border-night-800">
            <div className="mb-2 flex items-center gap-2">
              <span className="font-bold">Grupo {GROUP_LETTERS[i]}</span>
              {groupOwner(g) && <OwnerChip owner={groupOwner(g)} />}
              <span className="ml-auto text-xs text-neutral-500">
                {cross && groups[i ^ 1] ? `x ${GROUP_LETTERS[i ^ 1]} · ` : ''}
                {g.length}/{perGroup}
              </span>
            </div>
            <ul className="space-y-1">
              {g.map((id) => (
                <li key={id} className="flex items-center gap-2 text-sm">
                  <TeamName team={byId(id)} className="flex-1" />
                  {manual && (
                    <button onClick={() => put(id, -1)} className="px-1 text-neutral-400 hover:text-brand-500" aria-label="Tirar do grupo">
                      ×
                    </button>
                  )}
                </li>
              ))}
              {Array.from({ length: Math.max(0, perGroup - g.length) }).map((_, k) => (
                <li key={`e${k}`} className="h-5 rounded border border-dashed border-neutral-200 dark:border-night-800" />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
