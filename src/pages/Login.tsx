import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, Field, Input } from '../components/ui'
import { signIn, signOutUser, useAuth } from '../data/auth'

export function Login() {
  const { mode, user, canEdit, ready } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signIn(email, password)
      navigate('/')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <h1 className="text-2xl font-bold">{user ? 'Sua conta' : 'Entrar'}</h1>

        {mode === 'local' ? (
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            O app está no modo local: os dados ficam só neste navegador e qualquer um edita. O login aparece quando o Firebase for configurado.
          </p>
        ) : !ready ? (
          <p className="mt-2 text-sm text-neutral-500">Carregando…</p>
        ) : user ? (
          <div className="mt-3 space-y-3">
            <p className="text-sm">
              Conectado como <b>{user.email}</b>.
            </p>
            {!canEdit && (
              <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
                Esta conta não está liberada para editar. Você pode ver tudo normalmente.
              </p>
            )}
            <Button variant="secondary" className="w-full" onClick={() => signOutUser()}>
              Sair
            </Button>
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Visitantes podem ver tudo sem login. Para lançar resultados, entre com sua conta.
            </p>
            <form className="mt-5 space-y-3" onSubmit={submit}>
              <Field label="E-mail">
                <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label="Senha">
                <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm font-medium text-red-600">{error}</p>}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? 'Entrando…' : 'Entrar'}
              </Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
