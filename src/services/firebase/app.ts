/**
 * Inicialización única de Firebase (Auth + Firestore).
 * Este módulo solo se descarga si hay un proyecto configurado (import dinámico),
 * así el SDK no pesa en la carga inicial ni en el modo sin autenticación.
 */
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { appConfig } from '@/config/appConfig';

let instancia: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null;

export function firebase() {
  if (instancia) return instancia;
  const { apiKey, authDomain, projectId, appId, usarEmulador, hostEmulador } = appConfig.firebase;
  const app = initializeApp({ apiKey, authDomain, projectId, appId });
  const auth = getAuth(app);
  // Correos (recuperación, verificación) y pantallas de los proveedores en español.
  auth.languageCode = 'es';
  const db = getFirestore(app);
  if (usarEmulador) {
    connectAuthEmulator(auth, `http://${hostEmulador}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, hostEmulador, 8085);
  }
  instancia = { app, auth, db };
  return instancia;
}
