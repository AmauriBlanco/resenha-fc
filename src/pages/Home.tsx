import { useAuth } from '../data/auth'
import { useDB } from '../data/store'
import { ChampCard } from '../components/ChampCard'
import { ButtonLink, Card, Empty } from '../components/ui'
import { PLAYERS, VERSUS_LABEL } from '../config/players'
import { duelStats, titles } from '../domain/stats'

export function Home() {
  const db = useDB()
  const { canEdit } = useAuth()
  const active = db.championships.filter((c) => c.status === 'active')
  const finished = db.championships.filter((c) => c.status === 'finished')
  const t = titles(db.championships)
  const duel = duelStats(db.championships)

  return (
    <div className="space-y-6">
      <section className="animate-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-night-950 via-night-900 to-brand-700 p-6 text-white ring-1 ring-night-800 sm:p-8">
        <div className="tricolor-sash pointer-events-none absolute inset-0 opacity-90" aria-hidden />
        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-400">Bem-vindo à</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">
            Resenha <span className="text-brand-500">FC</span>
          </h1>
          <p className="mt-2 max-w-[60%] text-neutral-300 sm:max-w-md">
            Os campeonatos do videogame, com tabela, chave, artilharia e a eterna disputa {VERSUS_LABEL}.
          </p>
          {canEdit && (
            <ButtonLink to="/novo" className="mt-5 shadow-lg shadow-brand-500/30">
              ＋ Novo campeonato
            </ButtonLink>
          )}
        </div>
      </section>

      <Card className="overflow-hidden !p-0">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center">
          <div className="bg-brand-500 px-4 py-4 text-white sm:px-6">
            <div className="text-xs font-semibold uppercase tracking-wider opacity-80">{PLAYERS.p1.name}</div>
            <div className="text-4xl font-black tabular-nums">{t.p1}</div>
            <div className="text-xs opacity-80">título{t.p1 === 1 ? '' : 's'}</div>
          </div>
          <div className="px-3 text-center">
            <div className="text-xs font-bold uppercase text-neutral-500">Placar geral</div>
            <div className="text-xl font-black text-neutral-400">x</div>
          </div>
          <div className="bg-neutral-900 px-4 py-4 text-right text-white sm:px-6 dark:bg-white dark:text-neutral-900">
            <div className="text-xs font-semibold uppercase tracking-wider opacity-70">{PLAYERS.p2.name}</div>
            <div className="text-4xl font-black tabular-nums">{t.p2}</div>
            <div className="text-xs opacity-70">título{t.p2 === 1 ? '' : 's'}</div>
          </div>
        </div>
        <div className="grid grid-cols-3 border-t border-neutral-200 text-center text-sm dark:border-night-800">
          <div className="py-2.5">
            <div className="font-bold tabular-nums">{duel.p1Wins}</div>
            <div className="text-[11px] text-neutral-500">vitórias {PLAYERS.p1.name}</div>
          </div>
          <div className="border-x border-neutral-200 py-2.5 dark:border-night-800">
            <div className="font-bold tabular-nums">{duel.draws}</div>
            <div className="text-[11px] text-neutral-500">empates</div>
          </div>
          <div className="py-2.5">
            <div className="font-bold tabular-nums">{duel.p2Wins}</div>
            <div className="text-[11px] text-neutral-500">vitórias {PLAYERS.p2.name}</div>
          </div>
        </div>
      </Card>

      <section>
        <h2 className="mb-3 text-lg font-bold">Em andamento</h2>
        {active.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {active.map((c) => (
              <ChampCard key={c.id} c={c} />
            ))}
          </div>
        ) : (
          <Empty title="Nenhum campeonato em andamento">{canEdit ? 'Crie um novo campeonato para começar a resenha.' : 'Volte mais tarde!'}</Empty>
        )}
      </section>

      {finished.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Finalizados recentemente</h2>
            <ButtonLink to="/historico" variant="ghost">
              Ver histórico →
            </ButtonLink>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {finished.slice(0, 4).map((c) => (
              <ChampCard key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
