import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Flag } from '../components/Team'
import { useConfirm } from '../components/useConfirm'
import { Badge, Button, Card, Empty, Field, Input, Modal, PageHeader } from '../components/ui'
import { useAuth } from '../data/auth'
import { downloadJSON, makeBackup, normalizeDB } from '../data/backup'
import {
  clearAll,
  localLeftovers,
  deleteChampionship,
  removeCustomTeam,
  removePlayer,
  replaceAll,
  savePlayers,
  updateChampionship,
  uploadLocal,
  useDB,
} from '../data/store'
import { formatLabel } from '../domain/championship'
import { NATIONAL_TEAMS } from '../domain/teams'
import type { Championship, DB } from '../domain/types'

export function Manage() {
  const db = useDB()
  const { canEdit } = useAuth()
  const [toDelete, setToDelete] = useState<Championship | null>(null)
  const [importing, setImporting] = useState<DB | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [wipe, setWipe] = useState<0 | 1 | 2>(0)
  const [msg, setMsg] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmDialog, ask] = useConfirm()
  const [leftovers, setLeftovers] = useState(() => localLeftovers())
  const [uploading, setUploading] = useState(false)

  if (!canEdit) return <Empty icon="🔒" title="Entre para gerenciar os dados." />

  const flash = (m: string) => {
    setMsg(m)
    setTimeout(() => setMsg(null), 3000)
  }

  function exportBackup() {
    const d = new Date().toISOString().slice(0, 10)
    downloadJSON(`resenha-fc-backup-${d}.json`, makeBackup(db))
    flash('Backup exportado.')
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setImportError(null)
    try {
      setImporting(normalizeDB(JSON.parse(await file.text())))
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Arquivo inválido.')
    }
  }

  const usedPlayerIds = new Set(db.championships.flatMap((c) => c.matches.flatMap((m) => m.goals.flatMap((g) => [g.playerId, g.assistId ?? '']))))
  const usedTeamIds = new Set(db.championships.flatMap((c) => c.teams.map((t) => t.id)))
  const teamName = (id: string) => [...NATIONAL_TEAMS, ...db.customTeams].find((t) => t.id === id)

  return (
    <div className="space-y-6">
      {confirmDialog}
      <PageHeader title="Gerenciamento" subtitle="Campeonatos, jogadores, backup e limpeza." />
      {msg && <p className="animate-fade-up rounded-xl bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-600">✓ {msg}</p>}

      {/* Dados do modo local que ainda não foram para a nuvem */}
      {leftovers && (
        <Card className="!border-brand-500/40">
          <h2 className="mb-1 font-bold">☁️ Dados deste navegador</h2>
          <p className="mb-3 text-sm text-neutral-500">
            Este navegador tem {leftovers.championships.length} campeonato(s), {leftovers.players.length} jogador(es) e {leftovers.customTeams.length} time(s)
            personalizado(s) da época do modo local. Envie para a nuvem para os dois verem.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={uploading}
              onClick={() =>
                ask({
                  title: 'Enviar para a nuvem?',
                  message: 'Os dados deste navegador serão somados aos da nuvem. Nada da nuvem é apagado (só um item com o mesmo id seria substituído).',
                  confirmLabel: 'Enviar',
                  danger: false,
                  onConfirm: async () => {
                    setUploading(true)
                    try {
                      await uploadLocal(leftovers)
                      setLeftovers(null)
                      flash('Dados enviados para a nuvem.')
                    } finally {
                      setUploading(false)
                    }
                  },
                })
              }
            >
              {uploading ? 'Enviando…' : 'Enviar para a nuvem'}
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                ask({
                  title: 'Ignorar dados deste navegador?',
                  message: 'O aviso some e os dados locais não serão enviados. Eles continuam guardados neste navegador.',
                  confirmLabel: 'Ignorar',
                  onConfirm: () => {
                    localStorage.setItem('resenha-fc:uploaded', 'ignorado')
                    setLeftovers(null)
                  },
                })
              }
            >
              Ignorar
            </Button>
          </div>
        </Card>
      )}

      {/* Campeonatos */}
      <Card>
        <h2 className="mb-3 font-bold">Campeonatos</h2>
        {db.championships.length === 0 && <p className="text-sm text-neutral-500">Nenhum campeonato.</p>}
        <ul className="divide-y divide-neutral-100 dark:divide-night-800">
          {db.championships.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 py-2.5">
              <div className="min-w-0 flex-1">
                <Link to={`/c/${c.id}`} className="font-semibold hover:text-brand-500">
                  {c.name}
                </Link>
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  {c.status === 'finished' ? <Badge tone="green">Finalizado</Badge> : <Badge tone="brand">Em andamento</Badge>}
                  {formatLabel(c)}
                </div>
              </div>
              {c.status === 'finished' && (
                <Button
                  variant="secondary"
                  className="!py-1.5 text-xs"
                  onClick={async () => {
                    await updateChampionship(c.id, (x) => ({ ...x, status: 'active', finishedAt: null }))
                    flash(`“${c.name}” foi reaberto.`)
                  }}
                >
                  ↺ Reabrir
                </Button>
              )}
              <Button variant="ghost" className="!py-1.5 text-xs text-red-600" onClick={() => setToDelete(c)}>
                Excluir
              </Button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-neutral-500">Para editar um resultado, abra o campeonato e toque no jogo.</p>
      </Card>

      {/* Backup */}
      <Card>
        <h2 className="mb-1 font-bold">Backup</h2>
        <p className="mb-3 text-sm text-neutral-500">Salve tudo num arquivo .json ou restaure um backup.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportBackup}>⬇ Exportar backup</Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            ⬆ Importar backup
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
        </div>
        {importError && <p className="mt-2 text-sm font-medium text-red-600">{importError}</p>}
      </Card>

      {/* Jogadores */}
      <Card>
        <h2 className="mb-1 font-bold">Jogadores ({db.players.length})</h2>
        <p className="mb-3 text-sm text-neutral-500">Corrija nomes digitados errado. Só dá para excluir jogador sem gols nem assistências.</p>
        {db.players.length === 0 ? (
          <p className="text-sm text-neutral-500">Os jogadores são cadastrados na hora de lançar os gols.</p>
        ) : (
          <ul className="grid max-h-80 gap-1 overflow-y-auto sm:grid-cols-2">
            {[...db.players]
              .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
              .map((p) => (
                <li key={p.id} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-neutral-100 dark:hover:bg-night-800">
                  <Flag team={teamName(p.teamId) ?? db.championships.flatMap((c) => c.teams).find((t) => t.id === p.teamId)} size="sm" />
                  <input
                    defaultValue={p.name}
                    className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-sm outline-none focus:ring-1 focus:ring-brand-500"
                    onBlur={(e) => {
                      const v = e.target.value.trim()
                      if (v && v !== p.name) {
                        savePlayers([{ ...p, name: v }])
                        flash('Nome atualizado.')
                      } else e.target.value = p.name
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  />
                  {!usedPlayerIds.has(p.id) && (
                    <button onClick={() =>
                        ask({
                          title: 'Excluir jogador?',
                          message: <><b>{p.name}</b> sairá da lista de jogadores. Ele não tem gols nem assistências lançados.</>,
                          confirmLabel: 'Excluir jogador',
                          onConfirm: () => {
                            removePlayer(p.id)
                            flash('Jogador excluído.')
                          },
                        })
                      } className="px-1 text-neutral-400 hover:text-red-600" aria-label="Excluir jogador">
                      ×
                    </button>
                  )}
                </li>
              ))}
          </ul>
        )}
      </Card>

      {/* Times personalizados */}
      {db.customTeams.length > 0 && (
        <Card>
          <h2 className="mb-3 font-bold">Times personalizados</h2>
          <ul className="flex flex-wrap gap-2">
            {db.customTeams.map((t) => (
              <li key={t.id} className="flex items-center gap-2 rounded-xl bg-neutral-100 py-1.5 pr-1.5 pl-3 text-sm dark:bg-night-800">
                <Flag team={t} />
                {t.name}
                {!usedTeamIds.has(t.id) && (
                  <button onClick={() =>
                      ask({
                        title: 'Excluir time?',
                        message: <>O time personalizado <b>{t.name}</b> será excluído. Ele não está em nenhum campeonato.</>,
                        confirmLabel: 'Excluir time',
                        onConfirm: () => {
                          removeCustomTeam(t.id)
                          flash('Time excluído.')
                        },
                      })
                    } className="px-1 text-neutral-400 hover:text-red-600" aria-label="Excluir time">
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Zona de perigo */}
      <Card className="!border-red-500/40">
        <h2 className="mb-1 font-bold text-red-600">Zona de perigo</h2>
        <p className="mb-3 text-sm text-neutral-500">Apaga todos os campeonatos, jogadores e times. Exporte um backup antes!</p>
        <Button variant="danger" onClick={() => setWipe(1)}>
          Excluir tudo
        </Button>
      </Card>

      <DeleteChampModal
        champ={toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={async (c) => {
          await deleteChampionship(c.id)
          setToDelete(null)
          flash(`“${c.name}” foi excluído.`)
        }}
      />

      <Modal open={!!importing} onClose={() => setImporting(null)} title="Importar backup">
        {importing && (
          <div className="space-y-3 text-sm">
            <p>
              O arquivo tem <b>{importing.championships.length}</b> campeonato(s), <b>{importing.players.length}</b> jogador(es) e{' '}
              <b>{importing.customTeams.length}</b> time(s) personalizado(s).
            </p>
            <p className="rounded-lg bg-amber-500/10 p-2 font-medium text-amber-700 dark:text-amber-400">
              ⚠️ Isso SUBSTITUI todos os dados atuais pelos do backup.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setImporting(null)}>
                Cancelar
              </Button>
              <Button
                onClick={async () => {
                  await replaceAll(importing)
                  setImporting(null)
                  flash('Backup importado.')
                }}
              >
                Substituir e importar
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <WipeModals
        step={wipe}
        setStep={setWipe}
        onConfirm={async () => {
          await clearAll()
          setWipe(0)
          flash('Todos os dados foram apagados.')
        }}
      />
    </div>
  )
}

function DeleteChampModal({ champ, onClose, onConfirm }: { champ: Championship | null; onClose: () => void; onConfirm: (c: Championship) => void }) {
  const [typed, setTyped] = useState('')
  return (
    <Modal
      open={!!champ}
      onClose={() => {
        setTyped('')
        onClose()
      }}
      title="Excluir campeonato"
    >
      {champ && (
        <div className="space-y-3 text-sm">
          <p>
            Isso apaga <b>{champ.name}</b> com todos os jogos e gols. Não dá para desfazer.
          </p>
          <Field label={`Digite o nome do campeonato para confirmar`}>
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={champ.name} autoFocus />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={typed.trim() !== champ.name}
              onClick={() => {
                setTyped('')
                onConfirm(champ)
              }}
            >
              Excluir definitivamente
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

const WIPE_WORD = 'EXCLUIR TUDO'

function WipeModals({ step, setStep, onConfirm }: { step: 0 | 1 | 2; setStep: (s: 0 | 1 | 2) => void; onConfirm: () => void }) {
  const [typed, setTyped] = useState('')
  const close = () => {
    setTyped('')
    setStep(0)
  }
  return (
    <>
      <Modal open={step === 1} onClose={close} title="Excluir tudo?">
        <p className="text-sm">Todos os campeonatos, jogadores e times personalizados serão apagados. Tem certeza?</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => setStep(2)}>
            Sim, continuar
          </Button>
        </div>
      </Modal>
      <Modal open={step === 2} onClose={close} title="Última confirmação">
        <div className="space-y-3 text-sm">
          <p>
            Digite <b>{WIPE_WORD}</b> para apagar tudo. Não dá para desfazer.
          </p>
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus placeholder={WIPE_WORD} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={typed.trim().toUpperCase() !== WIPE_WORD}
              onClick={() => {
                setTyped('')
                onConfirm()
              }}
            >
              Apagar tudo
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
