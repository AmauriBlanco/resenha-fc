import { useSyncExternalStore } from 'react'
import { EDITOR_UIDS, firebaseEnabled } from '../config/firebase'

/**
 * Quem pode editar.
 * - Modo local (sem Firebase configurado): qualquer um edita, os dados ficam só no navegador.
 * - Modo nuvem: visitantes só veem; as contas em EDITOR_UIDS editam (e o Firestore confere nas regras).
 */
export interface AuthState {
  canEdit: boolean
  user: { uid: string; email: string } | null
  mode: 'local' | 'firebase'
  /** false até o Firebase dizer se há alguém logado. */
  ready: boolean
}

const LOCAL: AuthState = { canEdit: true, user: null, mode: 'local', ready: true }

let state: AuthState = firebaseEnabled ? { canEdit: false, user: null, mode: 'firebase', ready: false } : LOCAL
const listeners = new Set<() => void>()

const firebaseAuth = firebaseEnabled ? Promise.all([import('firebase/auth'), import('./firebase')]) : null

firebaseAuth?.then(([{ onAuthStateChanged }, { auth }]) =>
  onAuthStateChanged(auth, (u) => {
    const user = u ? { uid: u.uid, email: u.email ?? '' } : null
    const canEdit = !!user && (EDITOR_UIDS.length === 0 || EDITOR_UIDS.includes(user.uid))
    state = { canEdit, user, mode: 'firebase', ready: true }
    listeners.forEach((l) => l())
  }),
)

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, () => state)
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/user-disabled': 'Esta conta está desativada.',
  'auth/too-many-requests': 'Muitas tentativas. Espere um pouco e tente de novo.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
}

/** Entra com e-mail e senha. Lança um Error com a mensagem já em português. */
export async function signIn(email: string, password: string) {
  if (!firebaseAuth) throw new Error('O login ainda não foi configurado.')
  const [{ signInWithEmailAndPassword }, { auth }] = await firebaseAuth
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password)
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    throw new Error(MESSAGES[code] ?? 'Não foi possível entrar. Tente de novo.', { cause: e })
  }
}

export async function signOutUser() {
  if (!firebaseAuth) return
  const [{ signOut }, { auth }] = await firebaseAuth
  await signOut(auth)
}
