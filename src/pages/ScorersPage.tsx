import { Rankings } from '../components/Rankings'
import { Card, Empty, PageHeader } from '../components/ui'
import { useDB } from '../data/store'

export function ScorersPage() {
  const db = useDB()
  return (
    <div>
      <PageHeader title="Artilharia" subtitle="Gols e assistências de todos os campeonatos. Gol contra e gols da disputa de pênaltis não contam." />
      {db.championships.length ? (
        <Card>
          <Rankings champs={db.championships} players={db.players} customTeams={db.customTeams} />
        </Card>
      ) : (
        <Empty title="Nenhum gol ainda" />
      )}
    </div>
  )
}
