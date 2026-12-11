import { doc, getDoc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import type { PosicionGps, UbicacionGuardada, VendorLocationService } from '../ubicacion';
import { firebase } from './app';

/** Guarda la última posición del vendedor autenticado (privada, ver firestore.rules). */
export class FirebaseVendorLocation implements VendorLocationService {
  readonly disponible = true;

  private ref() {
    const { auth, db } = firebase();
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('sin-sesion');
    return doc(db, 'ubicacionesVendedor', uid);
  }

  async actualizar({ lat, lng, precisionM }: PosicionGps) {
    await setDoc(this.ref(), { lat, lng, precisionM, fuente: 'gps', actualizadaEn: serverTimestamp() });
  }

  async leerUltima(): Promise<UbicacionGuardada | null> {
    const snap = await getDoc(this.ref());
    if (!snap.exists()) return null;
    const d = snap.data() as PosicionGps & { actualizadaEn?: Timestamp };
    return { lat: d.lat, lng: d.lng, precisionM: d.precisionM, actualizadaEn: d.actualizadaEn?.toDate() ?? null };
  }
}
