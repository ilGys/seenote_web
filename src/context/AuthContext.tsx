"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  auth,
  ensureGenerationsLoaded,
  resetGenerationsCache,
  signOutUser,
} from "@/lib/firebase";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  generations: number | null;
  refreshGenerations: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  generations: null,
  refreshGenerations: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [generations, setGenerations] = useState<number | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        resetGenerationsCache();
        setGenerations(null);
        setLoading(false);
        return;
      }

      setLoading(false);
      const count = await ensureGenerationsLoaded(nextUser);
      setGenerations(count);
    });

    return () => unsubscribe();
  }, []);

  const refreshGenerations = useCallback(async () => {
    if (!auth.currentUser) return;
    const count = await ensureGenerationsLoaded(auth.currentUser, true);
    setGenerations(count);
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setGenerations(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, generations, refreshGenerations, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
