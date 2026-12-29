import { api, errorMessage, type Envelope } from "../../api/baseAPI";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import type { Wallet } from "../../data/api-types";
import { Text, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { Button, Card, Page, PageHeading } from "../../components/ui";


type LedgerEntry = { id: string; type: string; purpose: string; description: string; amount: string; closing_balance: string; created_at: string };

export default function WalletScreen() {
  const { balance, refreshedAt, updateWallet } = useAuth();

  const [connectionError, setConnectionError] = useState("");
  const [page, setPage] = useState(1);
  const [ledgerResult, setLedger] = useState<{ page: number; data?: LedgerEntry[]; error?: string }>();

  // Load screen data and cancel requests when this view is no longer active.
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    async function loadBalance() {
      try {
        const response = await api.get<Envelope<Wallet>>("/wallet", { signal: controller.signal });
        if (!controller.signal.aborted) {
          updateWallet(response.data.data);
          setConnectionError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) setConnectionError(errorMessage(error));
      }
    }
    void loadBalance();
    return () => controller.abort();
  }, [updateWallet]));

  const ledger = ledgerResult?.page === page ? ledgerResult : undefined;
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    async function loadLedger() {
      try {
        const response = await api.get<Envelope<LedgerEntry[]>>(`/wallet/ledger?page=${page}`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setLedger({ page, data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setLedger({ page, error: errorMessage(error) });
      }
    }
    void loadLedger();
    return () => controller.abort();
  }, [page]));

  return (
    <Page>
      <PageHeading
        eyebrow="YOUR MONEY"
        title="Wallet"
        subtitle="Your balance and recent activity."
      />

      <View className="relative gap-2 justify-between overflow-hidden rounded-xl bg-[#0550DD] p-6">
        <View className="flex-row items-start justify-between">
          <View className="gap-1">
            <Text className="text-xs font-bold tracking-[1px] text-white/75">
              AVAILABLE BALANCE
            </Text>
            <Text className="mt-1 text-[34px] font-extrabold tracking-[-0.7px] text-white">
              ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </Text>
            <Text className="text-xs text-white/75">{refreshedAt}</Text>
          </View>
          <View className="h-11 w-11 items-center justify-center rounded-[15px] bg-white/15">
            <Text className="text-[22px] font-bold text-white">₹</Text>
          </View>
        </View>
        <View className="absolute -bottom-16 -right-12 h-44 w-44 rounded-full border-[26px] border-white/10" />
      </View>

      {connectionError ? <Text className="text-danger">{connectionError}</Text> : null}
      <Card className="gap-4 p-4">
        <Text className="text-xl font-extrabold text-ink">Wallet activity</Text>
        {ledger?.data?.map((row) => (
          <View key={row.id} className="gap-1 border-b border-line pb-3">
            <Text className="font-bold text-ink">{row.description || row.purpose.replaceAll("_", " ")}</Text>
            <Text className="text-muted">{row.type} · ₹{row.amount} · {new Date(row.created_at).toLocaleDateString()}</Text>
            <Text className="text-muted">Closing balance ₹{row.closing_balance}</Text>
          </View>
        ))}
        {!ledger && <Text className="text-muted">Loading wallet activity…</Text>}
        {ledger?.error ? <Text className="text-muted">{ledger.error}</Text> : null}
        {ledger && !ledger.error && !ledger?.data?.length && (
          <Text className="text-muted">No wallet activity on this page.</Text>
        )}
        {page > 1 ? <Button label="Previous page" onPress={() => setPage(page - 1)} /> : null}
        {ledger?.data?.length === 25 ? <Button label="Next page" onPress={() => setPage(page + 1)} /> : null}
      </Card>
    </Page>
  );
}
