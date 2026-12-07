import { emptyDB, type DB } from '../domain/types'

export const BACKUP_APP = 'resenha-fc'

export interface BackupFile {
  app: typeof BACKUP_APP
  exportedAt: string
  data: DB
}

/** Garante a forma do banco (arquivos antigos, campos faltando). Lança erro se não for um backup válido. */
export function normalizeDB(input: unknown): DB {
  const raw = (input && typeof input === 'object' && 'data' in input ? (input as { data: unknown }).data : input) as Partial<DB> | null
  if (!raw || typeof raw !== 'object') throw new Error('Arquivo não é um backup do Resenha FC.')
  const base = emptyDB()
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
  const db: DB = {
    version: 1,
    championships: arr<DB['championships'][number]>(raw.championships),
    players: arr<DB['players'][number]>(raw.players),
    customTeams: arr<DB['customTeams'][number]>(raw.customTeams),
  }
  for (const c of db.championships) {
    if (!c || typeof c.id !== 'string' || typeof c.name !== 'string' || !Array.isArray(c.matches) || !Array.isArray(c.teams)) {
      throw new Error('Backup com campeonato inválido.')
    }
    c.groups ??= []
    c.stages ??= []
  }
  return { ...base, ...db }
}

export function makeBackup(db: DB): BackupFile {
  return { app: BACKUP_APP, exportedAt: new Date().toISOString(), data: db }
}

export function downloadJSON(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
