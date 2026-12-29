import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  getMyProfile,
  listUtilityAccounts,
  loadSession,
  logoutApi,
  saveSession,
  UserProfile,
  UtilityAccount,
} from "../services/apiClient";

interface AuthContextValue {
  loading: boolean;
  isAuthenticated: boolean;
  profile: UserProfile | null;
  accounts: UtilityAccount[];
  welcomePlayed: boolean;
  setWelcomePlayed: (played: boolean) => void;
  refreshUserData: () => Promise<void>;
  setAuthenticatedSession: (profile: UserProfile) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  loading: true,
  isAuthenticated: false,
  profile: null,
  accounts: [],
  welcomePlayed: false,
  setWelcomePlayed: () => {},
  refreshUserData: async () => {},
  setAuthenticatedSession: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [accounts, setAccounts] = useState<UtilityAccount[]>([]);
  const [welcomePlayed, setWelcomePlayed] = useState(false);

  const refreshUserData = useCallback(async () => {
    try {
      const [profRes, acctRes] = await Promise.all([
        getMyProfile(),
        listUtilityAccounts(),
      ]);
      setProfile(profRes.profile);
      setAccounts(acctRes.accounts || []);
    } catch {
      // Session may be expired or backend unreachable
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const session = await loadSession();
        if (session?.access_token && mounted) {
          if (session.profile) {
            setProfile(session.profile);
          }
          try {
            const [profRes, acctRes] = await Promise.all([
              getMyProfile(),
              listUtilityAccounts(),
            ]);
            if (mounted) {
              setProfile(profRes.profile);
              setAccounts(acctRes.accounts || []);
            }
          } catch {
            // If token is invalid, clear session cleanly
            await saveSession(null);
            if (mounted) {
              setProfile(null);
              setAccounts([]);
            }
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setAuthenticatedSession = useCallback(
    async (userProfile: UserProfile) => {
      setProfile(userProfile);
      setWelcomePlayed(false);
      await refreshUserData();
    },
    [refreshUserData]
  );

  const signOut = useCallback(async () => {
    await logoutApi();
    setProfile(null);
    setAccounts([]);
    setWelcomePlayed(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        loading,
        isAuthenticated: profile !== null,
        profile,
        accounts,
        welcomePlayed,
        setWelcomePlayed,
        refreshUserData,
        setAuthenticatedSession,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
