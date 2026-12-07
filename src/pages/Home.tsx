import { Link } from 'react-router'
import { Card } from '../components/Card'
import { PLAYERS, VERSUS_LABEL } from '../config/players'

export function Home() {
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
        <Link
          to="/novo"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 font-semibold text-white shadow-lg shadow-brand-500/30 transition hover:scale-[1.02] hover:bg-brand-600"
        >
          ＋ Novo campeonato
        </Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Em andamento</p>
          <p className="mt-1 text-3xl font-bold">0</p>
        </Card>
        <Card>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Finalizados</p>
          <p className="mt-1 text-3xl font-bold">0</p>
        </Card>
        <Card>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Placar geral · títulos</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="text-center">
              <p className="text-3xl font-bold">0</p>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{PLAYERS.p1.name}</p>
            </div>
            <span className="text-neutral-400">x</span>
            <div className="text-center">
              <p className="text-3xl font-bold">0</p>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{PLAYERS.p2.name}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="font-semibold">Campeonatos</h2>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
          Nenhum campeonato ainda. Crie o primeiro!
        </p>
      </Card>
    </div>
  )
}
