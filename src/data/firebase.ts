import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { firebaseConfig } from '../config/firebase'

// Só é importado (sob demanda) quando o Firebase está configurado.
export const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)

export const firestore = initializeFirestore(app, {
  // Cache no aparelho: abre rápido, funciona offline e sincroniza quando a internet volta.
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  // Campos opcionais (undefined) são simplesmente omitidos.
  ignoreUndefinedProperties: true,
})
