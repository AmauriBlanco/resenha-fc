/**
 * Configuração do Firebase.
 *
 * Cole aqui o objeto `firebaseConfig` do console (Configurações do projeto → Seus apps → app Web).
 * Esses valores NÃO são secretos: vão para o navegador de qualquer jeito. Quem protege os dados
 * são as regras do Firestore (firestore.rules), que só deixam as 2 contas abaixo gravarem.
 *
 * Enquanto `apiKey` estiver vazio, o app continua no modo local (dados só neste navegador).
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
}

/**
 * UIDs das contas que podem editar (Authentication → Users → "UID do usuário").
 * Precisa ser igual à lista em firestore.rules. Vazio = qualquer conta logada edita
 * (o Firestore continua barrando quem não estiver nas regras).
 */
export const EDITOR_UIDS: string[] = []

export const firebaseEnabled = firebaseConfig.apiKey !== ''
