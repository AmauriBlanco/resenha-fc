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
  apiKey: 'AIzaSyAGWo0q7BewtsMFG2Eh_TFHC-NuLkN1pT4',
  authDomain: 'resenhafc-2fe7a.firebaseapp.com',
  projectId: 'resenhafc-2fe7a',
  storageBucket: 'resenhafc-2fe7a.firebasestorage.app',
  messagingSenderId: '716070567542',
  appId: '1:716070567542:web:1770d0e2df160548d96957',
}

/**
 * UIDs das contas que podem editar (Authentication → Users → "UID do usuário").
 * Precisa ser igual à lista em firestore.rules. Vazio = qualquer conta logada edita
 * (o Firestore continua barrando quem não estiver nas regras).
 */
export const EDITOR_UIDS: string[] = [
  'g7zA6zGORUM5E846k2RV9oaIgF82', // Amauro
  'qQ6rDtIVyIWJyTeGAH1rpbqnJQy2', // Dodô
]

export const firebaseEnabled = firebaseConfig.apiKey !== ''
