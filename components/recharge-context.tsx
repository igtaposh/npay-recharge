import { ApiError } from "../data/api-client";
import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, errorMessage } from "../data/api";
import type { Account, ApiTransaction, RechargeRequest } from "../data/api-types";
export type TransactionStatus = "Successful" | "Pending" | "Failed";
export type Transaction = Omit<ApiTransaction, "amount" | "created_at"> & { amount: number; date: string };
const mapTransaction = (row: ApiTransaction): Transaction => ({ ...row, amount: Number(row.amount), date: new Date(row.created_at).toLocaleString() });
type RetailerTransaction = {
  id: string;
  service: "prepaid" | "dth" | "google_play";
  status: "initiated" | "pending" | "success" | "failed" | "refunded";
  amount: string;
  created_at: string;
  order_id: string;
  operator_name?: string;
  prepaid_mobile_number?: string;
  subscriber_id?: string;
  recipient_email?: string;
  google_play_mobile_number?: string;
  redemption_code?: string;
  failure_reason?: string;
};
function toReceipt(row: RetailerTransaction): ApiTransaction {
  const service = row.service === "google_play" ? "google-play" : row.service;
  const recipient = row.prepaid_mobile_number || row.subscriber_id || row.recipient_email || row.google_play_mobile_number;
  const status = row.status === "success" ? "Successful"
    : row.status === "failed" || row.status === "refunded" ? "Failed" : "Pending";
  return {
    ...row, service, status, recipient,
    category: service === "google-play" ? "google-play" : "recharge",
    title: row.operator_name || { prepaid: "Mobile recharge", dth: "DTH recharge", "google-play": "Google Play" }[service],
    subtitle: recipient || row.order_id,
    provider_message: row.failure_reason || (row.status === "refunded" ? "Refunded" : undefined),
  };
}
type ContextValue = {
  account: Account | null; ready: boolean; balance: number; transactions: Transaction[]; refreshedAt: string; connectionError: string;
  signIn: (phone: string, password: string) => Promise<void>; signOut: (notifyServer?: boolean) => Promise<void>;
  reloadProfile: () => Promise<void>; refreshBalance: () => Promise<void>;
  submitRecharge: (body: RechargeRequest, key: string) => Promise<ApiTransaction>;
  getTransaction: (id: string) => Promise<ApiTransaction>;
};
const RechargeContext = createContext<ContextValue | null>(null);
export function RechargeProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [ready, setReady] = useState(false);
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshedAt, setRefreshedAt] = useState("");
  const [connectionError, setConnectionError] = useState("");
  const epoch = useRef(0);
  const reset = useCallback(() => { epoch.current++; setAccount(null); setBalance(0); setTransactions([]); setRefreshedAt(""); setConnectionError(""); }, []);
  useEffect(() => api.onSignedOut(reset), [reset]);
  const refreshBalance = useCallback(async () => {
    const current = epoch.current;
    const [wallet, history] = await Promise.all([
      api.request<{balance: string; updated_at: string}>("wallet"), api.request<RetailerTransaction[]>("transactions?limit=100"),
    ]);
    if (current !== epoch.current) return;
    setBalance(Number(wallet.data.balance)); setTransactions(history.data.map(toReceipt).map(mapTransaction));
    setRefreshedAt(`Updated ${new Date(wallet.data.updated_at).toLocaleTimeString()}`); setConnectionError("");
  }, []);
  const reloadProfile = useCallback(async () => { const current = epoch.current; const result = await api.request<Account & { adhar?: string }>("profile"); if (current === epoch.current) setAccount({ ...result.data, aadhaar: result.data.adhar }); }, []);
  const signOut = useCallback(async (notifyServer = true) => {
    if (notifyServer) await api.request("logout", {});
    api.clear();
  }, []);
  const signIn = useCallback(async (phone: string, password: string) => {
    reset();
    await api.request("login", { phone, password }, { public: true });
    await reloadProfile();
    try { await refreshBalance(); }
    catch (error) { setConnectionError(errorMessage(error)); }
  }, [reset, reloadProfile, refreshBalance]);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await reloadProfile();
        if (active) await refreshBalance();
      } catch (error) {
        if (active && !(error instanceof ApiError && error.status === 401)) {
          setConnectionError(errorMessage(error));
        }
      } finally { if (active) setReady(true); }
    })();
    return () => { active = false; };
  }, [reloadProfile, refreshBalance]);
  const submitRecharge = useCallback(async (body: RechargeRequest, key: string) => {
    const service = body.service === "google-play" ? "google_play" : body.service;
    const result = await api.request<RetailerTransaction>("transactions", {
      service, amount: body.amount, idempotency_key: key,
      ...(service === "prepaid" && { operator_code: body.operator, circle_code: body.circle, mobile_number: body.recipient }),
      ...(service === "dth" && { operator_code: body.operator, subscriber_id: body.recipient }),
      ...(service === "google_play" && { mobile_number: body.recipient, recipient_email: body.email }),
    });
    try { await refreshBalance(); } catch (error) { setConnectionError(errorMessage(error)); }
    return toReceipt(result.data);
  }, [refreshBalance]);
  const getTransaction = useCallback(async (id: string) => {
    const { data } = await api.request<RetailerTransaction>(`transactions/${encodeURIComponent(id)}`);
    return toReceipt(data);
  }, []);
  const value = useMemo(() => ({ account, ready, balance, transactions, refreshedAt, connectionError, signIn, signOut, reloadProfile, refreshBalance, submitRecharge, getTransaction }), [account, ready, balance, transactions, refreshedAt, connectionError, signIn, signOut, reloadProfile, refreshBalance, submitRecharge, getTransaction]);
  return <RechargeContext.Provider value={value}>{children}</RechargeContext.Provider>;
}
export function useRecharge() { const value = useContext(RechargeContext); if (!value) throw new Error("RechargeProvider is missing"); return value; }
