import type { InternalAxiosRequestConfig } from "axios";
import * as SecureStore from "expo-secure-store";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import {
  api,
  errorMessage,
  isExpiredSession,
  TOKEN_KEY,
  type Envelope,
} from "../api/baseAPI";
import type { Account, Wallet } from "../data/api-types";

type AuthContextValue = {
  account: Account | null;
  checkingSession: boolean;
  sessionError: string;
  retrySession: () => void;
  startSession: (account: Account, token?: string) => void;
  clearSession: () => Promise<void>;
  updateAccount: (account: Account) => void;
  balance: number;
  refreshedAt: string;
  updateWallet: (wallet: Wallet) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const browserSignedOutKey = "npay.retailer.signed-out";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  // Responses from an older login must not update the current account or wallet.
  const sessionVersion = useRef(0);

  const clearSession = useCallback(async () => {
    sessionVersion.current++;
    delete api.defaults.headers.common.Authorization;
    setCheckingSession(true);
    setAccount(null);
    setWallet(null);
    setSessionError("");
    try {
      if (Platform.OS === "web") {
        // An offline browser cannot clear an HTTP-only cookie.
        localStorage.setItem(browserSignedOutKey, "true");
      } else {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
      }
    } finally {
      setCheckingSession(false);
    }
  }, []);

  function startSession(nextAccount: Account, token?: string) {
    if (Platform.OS === "web") {
      localStorage.removeItem(browserSignedOutKey);
    } else if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    }
    sessionVersion.current++;
    setWallet(null);
    setAccount(nextAccount);
  }

  useEffect(() => {
    // Tag each request with the session that sent it.
    const requestSessions = new WeakMap<InternalAxiosRequestConfig, number>();
    function rememberSession(request: InternalAxiosRequestConfig) {
      requestSessions.set(request, sessionVersion.current);
      return request;
    }

    async function handleRequestError(error: unknown) {
      if (!isExpiredSession(error) || !error.requestConfig) throw error;

      const requestVersion = requestSessions.get(error.requestConfig);
      if (requestVersion === sessionVersion.current) {
        try {
          await clearSession();
        } catch (storageError) {
          setSessionError(errorMessage(storageError));
        }
      }
      throw error;
    }

    const requestInterceptor = api.interceptors.request.use(
      rememberSession,
      undefined,
      { synchronous: true },
    );
    const responseInterceptor = api.interceptors.response.use(
      undefined,
      handleRequestError,
    );
    return () => {
      api.interceptors.request.eject(requestInterceptor);
      api.interceptors.response.eject(responseInterceptor);
    };
  }, [clearSession]);

  // Restore the cookie or saved bearer session on startup and on retry.
  useEffect(() => {
    const controller = new AbortController();
    async function restoreSession() {
      try {
        if (Platform.OS === "web") {
          if (localStorage.getItem(browserSignedOutKey)) return;
        } else {
          const token = await SecureStore.getItemAsync(TOKEN_KEY);
          if (controller.signal.aborted || !token) return;
          api.defaults.headers.common.Authorization = `Bearer ${token}`;
        }

        const response = await api.get<Envelope<Account>>("/profile", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setAccount(response.data.data);
      } catch (error) {
        if (!controller.signal.aborted && !isExpiredSession(error)) {
          setSessionError(errorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) setCheckingSession(false);
      }
    }
    void restoreSession();
    return () => controller.abort();
  }, [restoreAttempt]);

  function retrySession() {
    setSessionError("");
    setCheckingSession(true);
    setRestoreAttempt((attempt) => attempt + 1);
  }

  // Keep these setters stable so wallet and profile effects do not refetch on every render.
  const currentVersion = sessionVersion.current;
  const updateAccount = useCallback(
    (nextAccount: Account) => {
      if (currentVersion === sessionVersion.current) setAccount(nextAccount);
    },
    [currentVersion],
  );
  const updateWallet = useCallback(
    (nextWallet: Wallet) => {
      if (currentVersion === sessionVersion.current) setWallet(nextWallet);
    },
    [currentVersion],
  );

  return (
    <AuthContext.Provider
      value={{
        account,
        checkingSession,
        sessionError,
        retrySession,
        startSession,
        clearSession,
        updateAccount,
        updateWallet,
        balance: wallet ? Number(wallet.balance) : 0,
        refreshedAt: wallet
          ? `Updated ${new Date(wallet.updated_at).toLocaleTimeString()}`
          : "",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider is missing.");
  return value;
}
