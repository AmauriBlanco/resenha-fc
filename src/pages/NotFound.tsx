import { Link } from 'react-router'
import { Card } from '../components/Card'

export function NotFound() {
  return (
    <Card className="text-center">
      <p className="text-5xl">🥅</p>
      <h1 className="mt-2 text-2xl font-bold">Bola fora!</h1>
      <p className="mt-1 text-neutral-500 dark:text-neutral-400">Essa página não existe.</p>
      <Link to="/" className="mt-4 inline-block font-semibold text-brand-500 hover:underline">
        Voltar ao início
      </Link>
    </Card>
  )
}
