import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { collection, getFirestore, onSnapshot, query, where } from 'firebase/firestore'
export function connect(config: FirebaseOptions, change: () => void) {
  const app = initializeApp(config)
  const auth = getAuth(app)
  const db = getFirestore(app)
  onAuthStateChanged(auth, change)
  return {
    token: () => auth.currentUser?.getIdToken(),
    account: () => auth.currentUser,
    login: () => signInWithPopup(auth, new GoogleAuthProvider()),
    logout: () => signOut(auth),
    watch: (uid: string, refresh: () => void) =>
      onSnapshot(query(collection(db, 'notices'), where('uid', '==', uid)), refresh),
  }
}
