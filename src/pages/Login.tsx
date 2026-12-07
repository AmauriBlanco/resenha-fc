import { Card } from '../components/Card'

export function Login() {
  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <h1 className="text-2xl font-bold">Entrar</h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Visitantes podem ver tudo sem login. Para lançar resultados, entre com sua conta.
        </p>
        <form className="mt-5 space-y-3" onSubmit={(e) => e.preventDefault()}>
          <input
            type="email"
            placeholder="E-mail"
            disabled
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-night-700"
          />
          <input
            type="password"
            placeholder="Senha"
            disabled
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-night-700"
          />
          <button
            disabled
            className="w-full rounded-lg bg-brand-500 py-2 font-semibold text-white opacity-60"
          >
            Entrar
          </button>
        </form>
        <p className="mt-3 text-xs text-neutral-500">O login com Firebase chega na etapa 5.</p>
      </Card>
    </div>
  )
}
