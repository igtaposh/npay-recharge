import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";

import { api, errorMessage, type Envelope } from "../../api/baseAPI";

import {
  toReceipt,
  toTransaction,
  type RetailerTransaction,
  type Transaction,
} from "../../data/api-types";

import { TransactionRow } from "../../components/transaction-row";
import { Card, Page, PageHeading } from "../../components/ui";

type HistoryFilter = "all" | "recharge" | "dth" | "google-play";

export default function HistoryScreen() {
  // Form and screen state
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<HistoryFilter>("all");

  // Get transactions from backend
  async function getTransactions(signal: AbortSignal) {
    setLoading(true);
    setLoadError("");

    try {
      const response = await api.get<Envelope<RetailerTransaction[]>>(
        "/transactions?limit=100",
        { signal },
      );

      if (signal.aborted) return;
      const data = response.data.data;

      const formattedTransactions = data.map((item) => {
        const receipt = toReceipt(item);
        return toTransaction(receipt);
      });

      setTransactions(formattedTransactions);
    } catch (error) {
      if (!signal.aborted) setLoadError(errorMessage(error));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }

  // Fetch transactions whenever this screen opens
  // Load screen data and cancel requests when this view is no longer active.
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      void getTransactions(controller.signal);
      return () => controller.abort();
    }, []),
  );

  // Filter transactions
  let filteredTransactions = transactions;

  if (filter !== "all") {
    filteredTransactions = transactions.filter(
      (transaction) => transaction.category === filter,
    );
  }

  // Calculate total recharge amount
  let rechargeSpend = 0;

  transactions.forEach((transaction) => {
    if (transaction.category === "recharge") {
      rechargeSpend += transaction.amount;
    }
  });

  // Filter buttons
  const filters: { value: HistoryFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "recharge", label: "Recharges" },
    { value: "dth", label: "DTH" },
    { value: "google-play", label: "Google Play" },
  ];

  return (
    <Page>
      <PageHeading
        eyebrow="YOUR ACTIVITY"
        title="Transaction history"
        subtitle="Tap any transaction to see its details."
      />

      {/* Transaction summary */}
      <View className="flex-row gap-3">
        <Card className="flex-1 gap-1.5 p-4">
          <Text className="text-[11px] font-extrabold tracking-[0.5px] text-muted">
            TRANSACTIONS
          </Text>

          <Text className="text-2xl font-extrabold text-ink">
            {transactions.length}
          </Text>

          <Text className="text-xs text-muted">all activity</Text>
        </Card>

        <Card className="flex-1 gap-1.5 p-4">
          <Text className="text-[11px] font-extrabold tracking-[0.5px] text-muted">
            RECHARGE SPEND
          </Text>

          <Text className="text-2xl font-extrabold text-ink">
            ₹{rechargeSpend.toLocaleString("en-IN")}
          </Text>

          <Text className="text-xs text-muted">wallet top-ups excluded</Text>
        </Card>
      </View>

      {/* Activity heading */}
      <Text className="text-xl font-extrabold text-ink">Activity</Text>

      {/* Filter buttons */}
      <View className="flex-row flex-wrap gap-2">
        {filters.map((item) => (
          <Pressable
            key={item.value}
            accessibilityRole="button"
            accessibilityState={{
              selected: filter === item.value,
            }}
            onPress={() => setFilter(item.value)}
            className={`rounded-full border px-4 py-2.5 ${
              filter === item.value
                ? "border-green bg-green"
                : "border-line bg-white"
            }`}
          >
            <Text
              className={`text-[13px] font-bold ${
                filter === item.value ? "text-white" : "text-ink"
              }`}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Transaction list */}
      <View className="rounded-xl border border-gray-300 bg-white px-4">
        {/* Loading message */}
        {loading && (
          <Text className="py-6 text-center text-sm text-muted">
            Loading transactions...
          </Text>
        )}

        {/* Error message */}
        {!loading && loadError !== "" && (
          <Text className="py-4 text-sm text-danger">{loadError}</Text>
        )}

        {/* Empty transaction message */}
        {!loading && loadError === "" && filteredTransactions.length === 0 && (
          <Text className="py-6 text-center text-sm text-muted">
            No transactions found.
          </Text>
        )}

        {/* Display transactions */}
        {!loading &&
          loadError === "" &&
          filteredTransactions.map((transaction) => (
            <TransactionRow key={transaction.id} transaction={transaction} />
          ))}
      </View>
    </Page>
  );
}
