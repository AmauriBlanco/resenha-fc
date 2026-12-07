import { emptyDB, type DB } from '../domain/types'
import { normalizeDB } from './backup'
import type { DataSource } from './source'

const KEY = 'resenha-fc:db'

const UPLOADED = 'resenha-fc:uploaded'

/** Dados no localStorage do navegador. Sincroniza entre abas abertas no mesmo PC. */
export class LocalSource implements DataSource {
  /** Lê o que está guardado no navegador sem ligar a fonte (null se já foi enviado para a nuvem). */
  static peek(): DB | null {
    if (localStorage.getItem(UPLOADED)) return null
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? normalizeDB(JSON.parse(raw)) : null
    } catch {
      return null
    }
  }

  static markUploaded() {
    localStorage.setItem(UPLOADED, new Date().toISOString())
  }

  private db: DB = this.read()
  private listeners = new Set<(db: DB) => void>()

  private read(): DB {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? normalizeDB(JSON.parse(raw)) : emptyDB()
    } catch {
      return emptyDB()
    }
  }

  private commit(next: DB) {
    this.db = next
    localStorage.setItem(KEY, JSON.stringify(next))
    this.listeners.forEach((l) => l(next))
  }

  subscribe(onChange: (db: DB) => void) {
    this.listeners.add(onChange)
    onChange(this.db)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY) return
      this.db = this.read()
      this.listeners.forEach((l) => l(this.db))
    }
    window.addEventListener('storage', onStorage)
    return () => {
      this.listeners.delete(onChange)
      window.removeEventListener('storage', onStorage)
    }
  }

  async putChampionship(c: DB['championships'][number]) {
    const exists = this.db.championships.some((x) => x.id === c.id)
    this.commit({
      ...this.db,
      championships: exists ? this.db.championships.map((x) => (x.id === c.id ? c : x)) : [c, ...this.db.championships],
    })
  }

  async removeChampionship(id: string) {
    this.commit({ ...this.db, championships: this.db.championships.filter((c) => c.id !== id) })
  }

  async putPlayers(players: DB['players']) {
    const map = new Map(this.db.players.map((p) => [p.id, p]))
    players.forEach((p) => map.set(p.id, p))
    this.commit({ ...this.db, players: [...map.values()] })
  }

  async removePlayer(id: string) {
    this.commit({ ...this.db, players: this.db.players.filter((p) => p.id !== id) })
  }

  async putCustomTeam(t: DB['customTeams'][number]) {
    const exists = this.db.customTeams.some((x) => x.id === t.id)
    this.commit({
      ...this.db,
      customTeams: exists ? this.db.customTeams.map((x) => (x.id === t.id ? t : x)) : [...this.db.customTeams, t],
    })
  }

  async removeCustomTeam(id: string) {
    this.commit({ ...this.db, customTeams: this.db.customTeams.filter((t) => t.id !== id) })
  }

  async replaceAll(db: DB) {
    this.commit(normalizeDB(db))
  }

  async clearAll() {
    this.commit(emptyDB())
  }
}
