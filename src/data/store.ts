import { useSyncExternalStore } from 'react'
import { emptyDB, type Championship, type DB, type Player, type Team } from '../domain/types'
import { uid } from '../domain/ids'
import { firebaseEnabled } from '../config/firebase'
import { LocalSource } from './localSource'
import type { DataSource } from './source'

// Fonte de dados ativa: Firestore quando configurado (src/config/firebase.ts), senão o navegador.
// O SDK do Firebase só é baixado quando for usado.
const local = firebaseEnabled ? null : new LocalSource()
const sourceReady: Promise<DataSource> = local
  ? Promise.resolve(local)
  : import('./firestoreSource').then((m) => new m.FirestoreSource())

let state: DB = emptyDB()
let loaded = false
const listeners = new Set<() => void>()

function receive(db: DB) {
  state = db
  loaded = true
  listeners.forEach((l) => l())
}
if (local) local.subscribe(receive)
else sourceReady.then((s) => s.subscribe(receive))

const source = {
  run: <T>(fn: (s: DataSource) => Promise<T>) => sourceReady.then(fn),
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** false enquanto os dados da nuvem não chegaram pela primeira vez. */
export function useLoaded(): boolean {
  return useSyncExternalStore(subscribe, () => loaded)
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

export const saveChampionship = (c: Championship) => source.run((s) => s.putChampionship(c))

export async function updateChampionship(id: string, fn: (c: Championship) => Championship) {
  const c = state.championships.find((x) => x.id === id)
  if (!c) throw new Error('Campeonato não encontrado')
  await source.run((s) => s.putChampionship(fn(c)))
}

export const deleteChampionship = (id: string) => source.run((s) => s.removeChampionship(id))

/** Acha o jogador pelo nome (sem diferenciar maiúsculas/acentos) dentro da seleção, ou cria um novo. */
export function resolvePlayer(name: string, teamId: string, pending: Player[] = []): Player {
  const norm = normalizeName(name)
  const all = [...state.players, ...pending]
  const found = all.find((p) => p.teamId === teamId && normalizeName(p.name) === norm)
  return found ?? { id: uid('p_'), name: name.trim().replace(/\s+/g, ' '), teamId }
}

export const savePlayers = (players: Player[]) => (players.length ? source.run((s) => s.putPlayers(players)) : Promise.resolve())
export const removePlayer = (id: string) => source.run((s) => s.removePlayer(id))

export const saveCustomTeam = (t: Team) => source.run((s) => s.putCustomTeam(t))
export const removeCustomTeam = (id: string) => source.run((s) => s.removeCustomTeam(id))

export const replaceAll = (db: DB) => source.run((s) => s.replaceAll(db))
export const clearAll = () => source.run((s) => s.clearAll())

/**
 * Dados que ficaram no navegador do modo local (antes do Firebase).
 * Só faz sentido no modo nuvem; devolve null se não houver nada.
 */
export function localLeftovers(): DB | null {
  if (!firebaseEnabled) return null
  const db = LocalSource.peek()
  return db && (db.championships.length || db.players.length || db.customTeams.length) ? db : null
}

/** Envia para a nuvem o que estava no navegador, sem apagar nada que já esteja lá (mesmo id = substitui). */
export async function uploadLocal(db: DB) {
  await source.run(async (s) => {
    for (const c of db.championships) await s.putChampionship(c)
    await s.putPlayers(db.players)
    for (const t of db.customTeams) await s.putCustomTeam(t)
  })
  LocalSource.markUploaded()
}

export function normalizeName(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}
