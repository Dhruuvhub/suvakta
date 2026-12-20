import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  ApiError,
  setStoredToken,
  clearStoredToken,
  getStoredToken,
  SESSION_ENDED,
} from "@/lib/api";

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: string;
  department: string | null;
  year: string | null;
  collegeEmail: string | null;
  course: string | null;
  joinedOn: string | null;
};

export type PersonalDetails = {
  name: string;
  avatarUrl?: string | null;
  course?: string;
  year?: string;
  department?: string;
  joinedOn?: string;
};
export type Registration = PersonalDetails & {
  email: string;
  collegeEmail: string;
  academicDepartment?: string;
  batch?: string;
  password: string;
  confirmPassword: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (
    email: string,
    password: string,
    adminOnly?: boolean,
  ) => Promise<AuthUser>;
  signUp: (details: Registration) => Promise<void>;
  syncProfile: (profile: AuthUser) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const endSession = () => setUser(null);
    const syncTabs = () => {
      if (!getStoredToken()) endSession();
    };
    window.addEventListener(SESSION_ENDED, endSession);
    window.addEventListener("storage", syncTabs);
    return () => {
      window.removeEventListener(SESSION_ENDED, endSession);
      window.removeEventListener("storage", syncTabs);
    };
  }, []);

  // On mount, try to restore session from stored token
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    api
      .get<{ user: AuthUser }>("/api/auth/me")
      .then((data) => {
        setUser(data.user);
      })
      .catch(() => {
        // Token invalid / expired and refresh failed
        clearStoredToken();
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, adminOnly = false) => {
      const data = await api.post<{ accessToken: string; user: AuthUser }>(
        "/api/auth/signin",
        { email, password, adminOnly },
      );
      setStoredToken(data.accessToken);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const signUp = useCallback(async (details: Registration) => {
    const data = await api.post<{ accessToken: string; user: AuthUser }>(
      "/api/auth/signup",
      details,
    );
    setStoredToken(data.accessToken);
    setUser(data.user);
  }, []);

  const syncProfile = useCallback(
    (profile: AuthUser) =>
      setUser((current) => (current?.id === profile.id ? profile : current)),
    [],
  );
  const signOut = useCallback(async () => {
    try {
      await api.post("/api/auth/signout");
    } catch {
      // even if the request fails, clear locally
    }
    clearStoredToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      signIn,
      signUp,
      syncProfile,
      signOut,
    }),
    [user, isLoading, signIn, signUp, syncProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

/** Leaderboard requires login — send unauthenticated users to sign-in first. */
export const LEADERBOARD_PATH = "/leaderboard";
export const LOGIN_PATH = "/login";
export const SIGNUP_PATH = "/signup";

export function leaderboardHref(isAuthenticated: boolean) {
  return isAuthenticated ? LEADERBOARD_PATH : LOGIN_PATH;
}

/**
 * Synchronous auth check against localStorage (the source of truth).
 * Needed by navigation code that runs inside delayed animation callbacks,
 * where React context values may be stale.
 */
export function hasStoredUser(): boolean {
  return Boolean(getStoredToken());
}

export { ApiError };
