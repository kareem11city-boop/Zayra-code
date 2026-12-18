import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  Auth,
  User,
  UserCredential,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let authInstance: Auth;
try {
  authInstance = initializeAuth(app, {
    persistence: [browserLocalPersistence, browserSessionPersistence, inMemoryPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
  });
} catch {
  authInstance = getAuth(app);
}

export const auth = authInstance;
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

// Prevent concurrent signInWithPopup calls from triggering Firebase Auth 13.1.0's
// "INTERNAL ASSERTION FAILED: Pending promise was never set" race in PopupOperation.
let activeGoogleSignIn: Promise<UserCredential> | null = null;
let lastPopupEndedAt = 0;
let popupRejectionListenerInstalled = false;

function installFirebasePopupRaceGuard() {
  if (popupRejectionListenerInstalled || typeof window === 'undefined') return;
  popupRejectionListenerInstalled = true;
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const message = typeof reason?.message === 'string' ? reason.message : String(reason || '');
    const stack = typeof reason?.stack === 'string' ? reason.stack : '';
    const isKnownPopupAssertion =
      message.includes('Pending promise was never set') &&
      (stack.includes('PopupOperation') || stack.includes('firebase_auth'));
    if (isKnownPopupAssertion) {
      event.preventDefault();
    }
  });
}

installFirebasePopupRaceGuard();

export async function signInWithGoogleSafe(): Promise<UserCredential> {
  if (activeGoogleSignIn) {
    return activeGoogleSignIn;
  }

  // Wait briefly after a closed/rejected popup so Firebase completes internal cleanup
  const elapsed = Date.now() - lastPopupEndedAt;
  if (lastPopupEndedAt > 0 && elapsed < 400) {
    await new Promise((resolve) => setTimeout(resolve, 400 - elapsed));
  }

  const popupPromise = signInWithPopup(auth, googleAuthProvider, browserPopupRedirectResolver).finally(() => {
    activeGoogleSignIn = null;
    lastPopupEndedAt = Date.now();
  });

  activeGoogleSignIn = popupPromise;
  return popupPromise;
}

export {
  signInWithPopup,
  firebaseSignOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
};
export type { User, UserCredential };
