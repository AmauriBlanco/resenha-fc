/**
 * Quem pode editar. Por enquanto (dados só no navegador), qualquer um edita.
 * Na etapa 5: visitantes só leem; as 2 contas do Firebase editam.
 */
export interface AuthState {
  canEdit: boolean
  user: { email: string } | null
  mode: 'local' | 'firebase'
}

export function useAuth(): AuthState {
  return { canEdit: true, user: null, mode: 'local' }
}
