import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { setAccessTokenProvider, setDevAuthHeadersProvider } from "@/lib/apiClient";
import {
  confirmSignUpWithCognito,
  createDevDemoUser,
  getCognitoSession,
  signInWithCognito,
  signOutFromCognito,
  signUpWithCognito,
  type AuthUser,
} from "@/lib/auth";
import { envConfig } from "@/lib/env";
import type { UserRole } from "@/types/warmthlink";

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isCognitoConfigured: boolean;
  hasRole: (allowedRoles: readonly UserRole[]) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ userConfirmed: boolean }>;
  confirmSignUp: (email: string, code: string) => Promise<void>;
  signInDemoRole: (role: UserRole) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEV_DEMO_STORAGE_KEY = "warmthlink_dev_demo_role";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      try {
        if (envConfig.isCognitoConfigured) {
          const session = await getCognitoSession();
          if (active && session) {
            setUser(session.user);
            setAccessToken(session.accessToken);
          }
        } else if (envConfig.isDev && typeof window !== "undefined") {
          const savedRole = window.sessionStorage.getItem(DEV_DEMO_STORAGE_KEY) as UserRole | null;
          if (
            active &&
            savedRole &&
            ["requester", "donor", "volunteer", "admin"].includes(savedRole)
          ) {
            setUser(createDevDemoUser(savedRole));
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  // Wire live JWT retrieval (and dev-only fallback headers when Cognito is unset)
  useEffect(() => {
    setAccessTokenProvider(async () => {
      if (envConfig.isCognitoConfigured) {
        const fresh = await getCognitoSession();
        if (fresh) {
          setAccessToken(fresh.accessToken);
          return fresh.accessToken;
        }
        return null;
      }
      return accessToken;
    });

    if (envConfig.isDev && !envConfig.isCognitoConfigured && user?.authMode === "dev-demo") {
      setDevAuthHeadersProvider(() => ({
        "X-Dev-User-Id": user.sub,
        "X-Dev-User-Groups": user.roles.join(","),
      }));
    } else {
      setDevAuthHeadersProvider(null);
    }

    return () => {
      setAccessTokenProvider(null);
      setDevAuthHeadersProvider(null);
    };
  }, [accessToken, user]);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await signInWithCognito(email, password);
    setUser(result.user);
    setAccessToken(result.accessToken);
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    return signUpWithCognito(email, password, fullName);
  }, []);

  const confirmSignUp = useCallback(async (email: string, code: string) => {
    await confirmSignUpWithCognito(email, code);
  }, []);

  const signInDemoRole = useCallback((role: UserRole) => {
    if (!envConfig.isDev || envConfig.isCognitoConfigured) {
      throw new Error("Demo sign-in is disabled when Amazon Cognito is active or in production.");
    }
    const demoUser = createDevDemoUser(role);
    setUser(demoUser);
    setAccessToken(null);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(DEV_DEMO_STORAGE_KEY, role);
    }
  }, []);

  const signOut = useCallback(() => {
    void signOutFromCognito();
    setUser(null);
    setAccessToken(null);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(DEV_DEMO_STORAGE_KEY);
    }
  }, []);

  const hasRole = useCallback(
    (allowedRoles: readonly UserRole[]) => {
      if (!user) return false;
      return allowedRoles.some((role) => user.roles.includes(role));
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isCognitoConfigured: envConfig.isCognitoConfigured,
      hasRole,
      signIn,
      signUp,
      confirmSignUp,
      signInDemoRole,
      signOut,
    }),
    [user, isLoading, hasRole, signIn, signUp, confirmSignUp, signInDemoRole, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
