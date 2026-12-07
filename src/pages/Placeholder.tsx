import { Card } from '../components/Card'

export function Placeholder({ title, stage }: { title: string; stage: number }) {
  return (
    <Card>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">Em construção — chega na etapa {stage}.</p>
    </Card>
  )
}
