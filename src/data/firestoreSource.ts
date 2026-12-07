import { collection, deleteDoc, doc, getDocs, onSnapshot, setDoc, writeBatch, type DocumentData } from 'firebase/firestore'
import type { Championship, DB, Player, Team } from '../domain/types'
import { normalizeDB } from './backup'
import { firestore } from './firebase'
import type { DataSource } from './source'

const COLS = { championships: 'championships', players: 'players', customTeams: 'customTeams' } as const
type ColName = keyof typeof COLS

/** Cada campeonato, jogador e time personalizado é um documento; o id do documento é o id do item. */
export class FirestoreSource implements DataSource {
  subscribe(onChange: (db: DB) => void) {
    const parts: Partial<Record<ColName, DocumentData[]>> = {}
    const emit = () => {
      // Só avisa quando as 3 coleções já chegaram, para não piscar dados pela metade.
      if (!parts.championships || !parts.players || !parts.customTeams) return
      const db = normalizeDB({ version: 1, championships: parts.championships, players: parts.players, customTeams: parts.customTeams })
      db.championships.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      onChange(db)
    }
    const unsubs = (Object.keys(COLS) as ColName[]).map((name) =>
      onSnapshot(
        collection(firestore, COLS[name]),
        (snap) => {
          parts[name] = snap.docs.map((d) => d.data())
          emit()
        },
        (err) => {
          // Sem permissão ou sem rede: segue com a coleção vazia em vez de travar no "carregando".
          console.error(`Firestore (${name}):`, err)
          parts[name] ??= []
          emit()
        },
      ),
    )
    return () => unsubs.forEach((u) => u())
  }

  putChampionship(c: Championship) {
    return setDoc(doc(firestore, COLS.championships, c.id), c)
  }

  removeChampionship(id: string) {
    return deleteDoc(doc(firestore, COLS.championships, id))
  }

  async putPlayers(players: Player[]) {
    await this.inBatches(players.map((p) => (b) => b.set(doc(firestore, COLS.players, p.id), p)))
  }

  removePlayer(id: string) {
    return deleteDoc(doc(firestore, COLS.players, id))
  }

  putCustomTeam(t: Team) {
    return setDoc(doc(firestore, COLS.customTeams, t.id), t)
  }

  removeCustomTeam(id: string) {
    return deleteDoc(doc(firestore, COLS.customTeams, id))
  }

  async replaceAll(db: DB) {
    const clean = normalizeDB(db)
    await this.clearAll()
    await this.inBatches([
      ...clean.championships.map((c) => (b: ReturnType<typeof writeBatch>) => b.set(doc(firestore, COLS.championships, c.id), c)),
      ...clean.players.map((p) => (b: ReturnType<typeof writeBatch>) => b.set(doc(firestore, COLS.players, p.id), p)),
      ...clean.customTeams.map((t) => (b: ReturnType<typeof writeBatch>) => b.set(doc(firestore, COLS.customTeams, t.id), t)),
    ])
  }

  async clearAll() {
    const ops: ((b: ReturnType<typeof writeBatch>) => void)[] = []
    for (const name of Object.values(COLS)) {
      const snap = await getDocs(collection(firestore, name))
      snap.docs.forEach((d) => ops.push((b) => b.delete(d.ref)))
    }
    await this.inBatches(ops)
  }

  /** O Firestore aceita até 500 operações por lote. */
  private async inBatches(ops: ((b: ReturnType<typeof writeBatch>) => void)[]) {
    for (let i = 0; i < ops.length; i += 400) {
      const b = writeBatch(firestore)
      ops.slice(i, i + 400).forEach((op) => op(b))
      await b.commit()
    }
  }
}
