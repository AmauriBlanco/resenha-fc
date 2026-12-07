import type { Championship, DB, Player, Team } from '../domain/types'

/**
 * Onde os dados moram. Hoje: localStorage (LocalSource).
 * Na etapa 5 entra uma FirestoreSource com a mesma interface — o resto do app não muda.
 */
export interface DataSource {
  /** Começa a ouvir os dados. `onChange` recebe o banco inteiro a cada mudança. Devolve a função para parar. */
  subscribe(onChange: (db: DB) => void): () => void
  putChampionship(c: Championship): Promise<void>
  removeChampionship(id: string): Promise<void>
  putPlayers(players: Player[]): Promise<void>
  removePlayer(id: string): Promise<void>
  putCustomTeam(t: Team): Promise<void>
  removeCustomTeam(id: string): Promise<void>
  /** Substitui tudo (importar backup). */
  replaceAll(db: DB): Promise<void>
  clearAll(): Promise<void>
}
