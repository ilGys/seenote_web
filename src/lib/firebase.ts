import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
  type UserCredential,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyCm2mKHpRSiqK3BXUilWcc_vUeHEafj2rk",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "try-seenote.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "try-seenote",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "try-seenote.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "442690725594",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:442690725594:web:da538c1dca547d308267e3",
};

const app: FirebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);

// In-memory session cache matching seenote_desktop's AuthService:
// loads `generations` at most once per signed-in session (0 extra reads).
let cachedUid: string | null = null;
let cachedGenerations: number | null = null;
let pendingLoad: Promise<number> | null = null;

function extractGenerations(data: Record<string, unknown> | undefined): number {
  if (!data) return 0;
  const raw = data.videosLeft ?? data.generations;
  return typeof raw === "number" && Number.isFinite(raw) ? Math.trunc(raw) : 0;
}

export function resetGenerationsCache(): void {
  cachedUid = null;
  cachedGenerations = null;
  pendingLoad = null;
}

export async function ensureGenerationsLoaded(
  user: User | null,
  forceRefresh = false
): Promise<number | null> {
  if (!user) {
    resetGenerationsCache();
    return null;
  }

  if (cachedUid !== user.uid) {
    cachedUid = user.uid;
    cachedGenerations = null;
    pendingLoad = null;
  }

  if (!forceRefresh && cachedGenerations !== null) {
    return cachedGenerations;
  }

  if (!forceRefresh && pendingLoad) {
    return pendingLoad;
  }

  const uid = user.uid;
  pendingLoad = (async () => {
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (cachedUid !== uid) return 0;
      const count = snap.exists() ? extractGenerations(snap.data()) : 0;
      cachedGenerations = count;
      return count;
    } catch (error) {
      console.error("Failed to load generations:", error);
      return cachedGenerations ?? 0;
    } finally {
      pendingLoad = null;
    }
  })();

  return pendingLoad;
}

async function createUserDocument(user: User): Promise<number> {
  const ref = doc(db, "users", user.uid);
  await setDoc(
    ref,
    {
      email: user.email ?? "",
      generations: 0,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
  cachedUid = user.uid;
  cachedGenerations = 0;
  return 0;
}

async function ensureUserDocument(user: User): Promise<number> {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return createUserDocument(user);
  }
  const count = extractGenerations(snap.data());
  cachedUid = user.uid;
  cachedGenerations = count;
  return count;
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<UserCredential> {
  const cred = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  await createUserDocument(cred.user);
  return cred;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<UserCredential> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserDocument(cred.user);
  return cred;
}

export async function signInWithGoogle(): Promise<UserCredential> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  await ensureUserDocument(cred.user);
  return cred;
}

export async function signOutUser(): Promise<void> {
  resetGenerationsCache();
  await firebaseSignOut(auth);
}
