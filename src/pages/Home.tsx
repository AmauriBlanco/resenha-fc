import { Link } from 'react-router'
import { Card } from '../components/Card'

export function Home() {
  return (
    <div className="space-y-6">
      <section className="animate-fade-up overflow-hidden rounded-3xl bg-gradient-to-br from-pitch-600 to-emerald-900 p-6 text-white sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-pitch-50/80">Bem-vindo à</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Resenha FC</h1>
        <p className="mt-2 max-w-md text-pitch-50/90">
          Os campeonatos do videogame, com tabela, chave, artilharia e a eterna disputa Eu x Amigo.
        </p>
        <Link
          to="/novo"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold text-emerald-900 shadow transition hover:scale-[1.02]"
        >
          ➕ Novo campeonato
        </Link>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Em andamento</p>
          <p className="mt-1 text-3xl font-bold">0</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Finalizados</p>
          <p className="mt-1 text-3xl font-bold">0</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Placar geral</p>
          <p className="mt-1 text-3xl font-bold">
            0 <span className="text-slate-400">x</span> 0
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="font-semibold">Campeonatos</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Nenhum campeonato ainda. Crie o primeiro!
        </p>
      </Card>
    </div>
  )
}
