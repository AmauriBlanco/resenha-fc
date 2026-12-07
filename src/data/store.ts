import { useSyncExternalStore } from 'react'
import { emptyDB, type Championship, type DB, type Player, type Team } from '../domain/types'
import { uid } from '../domain/ids'
import { LocalSource } from './localSource'
import type { DataSource } from './source'

// Fonte de dados ativa. Na etapa 5 trocamos por FirestoreSource aqui.
const source: DataSource = new LocalSource()

let state: DB = emptyDB()
const listeners = new Set<() => void>()

source.subscribe((db) => {
  state = db
  listeners.forEach((l) => l())
})

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useDB(): DB {
  return useSyncExternalStore(subscribe, () => state)
}

export function useChampionship(id: string | undefined): Championship | undefined {
  const db = useDB()
  return db.championships.find((c) => c.id === id)
}

export const getDB = () => state

// ---------- Ações ----------

export const saveChampionship = (c: Championship) => source.putChampionship(c)

export async function updateChampionship(id: string, fn: (c: Championship) => Championship) {
  const c = state.championships.find((x) => x.id === id)
  if (!c) throw new Error('Campeonato não encontrado')
  await source.putChampionship(fn(c))
}

export const deleteChampionship = (id: string) => source.removeChampionship(id)

/** Acha o jogador pelo nome (sem diferenciar maiúsculas/acentos) dentro da seleção, ou cria um novo. */
export function resolvePlayer(name: string, teamId: string, pending: Player[] = []): Player {
  const norm = normalizeName(name)
  const all = [...state.players, ...pending]
  const found = all.find((p) => p.teamId === teamId && normalizeName(p.name) === norm)
  return found ?? { id: uid('p_'), name: name.trim().replace(/\s+/g, ' '), teamId }
}

export const savePlayers = (players: Player[]) => (players.length ? source.putPlayers(players) : Promise.resolve())
export const removePlayer = (id: string) => source.removePlayer(id)

export const saveCustomTeam = (t: Team) => source.putCustomTeam(t)
export const removeCustomTeam = (id: string) => source.removeCustomTeam(id)

export const replaceAll = (db: DB) => source.replaceAll(db)
export const clearAll = () => source.clearAll()

export function normalizeName(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}
