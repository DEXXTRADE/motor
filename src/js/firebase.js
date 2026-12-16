/**
 * Konfigurasi & Inisialisasi Firebase SDK (Firestore, Auth, Analytics)
 * Terhubung ke proyek Firebase baru pengguna (project: motor-cd697).
 */

import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  collection,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDmwRvpnokO5QRK4zYZqasAzXpLYI9THZY',
  authDomain: 'motor-cd697.firebaseapp.com',
  projectId: 'motor-cd697',
  storageBucket: 'motor-cd697.firebasestorage.app',
  messagingSenderId: '319402217507',
  appId: '1:319402217507:web:3b7efa8cd01387e458e196',
  measurementId: 'G-TZ2SZ112R8',
};

export const BOOTSTRAPPED_ADMIN_EMAIL = 'fahrikil.123@gmail.com';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export let analytics = null;
// Inisialisasi Google Analytics jika measurementId tersedia dan didukung browser
if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {});
}

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

/**
 * Penanganan error standar Firestore sesuai diagnosa aturan keamanan.
 * @param {unknown} error
 * @param {string} operationType
 * @param {string | null} path
 */
export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId || null,
          email: provider.email || null,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Menguji konektivitas server Firestore saat aplikasi pertama kali dijalankan.
 */
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'settings', 'main'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
    }
  }
}

/**
 * Memeriksa apakah pengguna Firebase Auth saat ini memiliki hak akses Admin.
 * @param {import('firebase/auth').User | null} user
 * @returns {Promise<boolean>}
 */
export async function checkIsAdminUser(user) {
  if (!user || !user.emailVerified) return false;
  if (String(user.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists() && adminSnap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

export {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  writeBatch,
  serverTimestamp,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
};
