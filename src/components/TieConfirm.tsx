import { updateChampionship } from '../data/store'
import { teamOf } from '../domain/championship'
import { suggestedWinner, tieScore } from '../domain/knockout'
import type { Championship, Tie } from '../domain/types'
import { Button } from './ui'
import { useConfirm } from './useConfirm'
import { TeamName } from './Team'

/** Confirmação de quem avança num confronto de mata-mata. */
export function TieConfirm({ c, tie, canEdit }: { c: Championship; tie: Tie; canEdit: boolean }) {
  const [confirmDialog, ask] = useConfirm()
  const s = tieScore(tie, c.matches)
  const suggested = suggestedWinner(tie, c.matches)
  const a = teamOf(c, tie.aId)
  const b = teamOf(c, tie.bId)

  const setWinner = (winnerId: string | null) =>
    updateChampionship(c.id, (x) => ({
      ...x,
      stages: x.stages.map((st) => ({ ...st, ties: st.ties.map((t) => (t.id === tie.id ? { ...t, winnerId } : t)) })),
    }))

  const pens = s.penA !== null ? ` (pên. ${s.penA}-${s.penB})` : ''
  const summary = s.complete ? `${a?.code} ${s.a} x ${s.b} ${b?.code}${tie.matchIds.length > 1 ? ' no agregado' : ''}${pens}` : 'Confronto em andamento'

  if (tie.winnerId) {
    const mismatch = suggested && suggested !== tie.winnerId
    return (
      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
        {confirmDialog}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">✓ Classificado:</span>
          <TeamName team={teamOf(c, tie.winnerId)} className="font-bold" />
          <span className="text-xs text-neutral-500">{summary}</span>
          {canEdit && c.status === 'active' && (
            <Button variant="ghost" className="ml-auto !px-2 !py-1 text-xs" onClick={() =>
                ask({
                  title: 'Desfazer classificação?',
                  message: <><b>{teamOf(c, tie.winnerId)?.name}</b> deixa de estar confirmado como classificado. Você poderá escolher de novo quem avança.</>,
                  confirmLabel: 'Desfazer',
                  onConfirm: () => setWinner(null),
                })
              }>
              Desfazer
            </Button>
          )}
        </div>
        {mismatch && <p className="mt-1 text-xs font-medium text-amber-600">Atenção: pelo placar atual, quem avança seria {teamOf(c, suggested)?.name}.</p>}
      </div>
    )
  }

  if (!s.complete) return null

  return (
    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
      <p className="font-semibold">Quem avança? <span className="font-normal text-neutral-500">{summary}</span></p>
      {suggested ? (
        <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">Pelo placar, {teamOf(c, suggested)?.name} avança. Confirme:</p>
      ) : (
        <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">Empate sem pênaltis lançados. Lance os pênaltis no jogo decisivo ou escolha:</p>
      )}
      {canEdit && (
        <div className="mt-2 flex flex-wrap gap-2">
          {[a, b].map((t) =>
            t ? (
              <Button key={t.id} variant={t.id === suggested ? 'primary' : 'secondary'} className="!py-1.5" onClick={() => setWinner(t.id)}>
                {t.id === suggested ? '✓ ' : ''}
                {t.name}
              </Button>
            ) : null,
          )}
        </div>
      )}
    </div>
  )
}
