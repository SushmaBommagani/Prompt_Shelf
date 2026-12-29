/**
 * Sign-in for the app's own users. The server keeps the session; this file asks it
 * who is signed in and offers signIn and signOut to the screens.
 *
 *   // src/App.tsx: wrap the app once, then guard the pages that need a user
 *   <AuthProvider>...</AuthProvider>
 *   <Route element={<RequireSignIn><Outlet /></RequireSignIn>}>...</Route>
 *
 *   // anywhere: who is signed in, and signing in or out
 *   const { user, loading, signIn, signOut } = useAuth();
 *   await signIn(email, password);   // throws with a message the person can read
 *   await signOut();
 *
 * The server checks every request as well; this only decides what the screens show.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";

export interface User {
  id: number;
  name: string;
  email: string;
  role: "curator" | "member";
}

interface AuthValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json() as Promise<User | null>)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 401) throw new Error("Wrong email or password.");
    if (!res.ok) throw new Error("Could not sign in. Try again.");
    setUser((await res.json()) as User);
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signIn, signOut }),
    [user, loading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

/** Shows its content only to someone signed in; sends anyone else to /sign-in. */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
