import { api, errorMessage, type Envelope } from "../api/baseAPI";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Text } from "react-native";
import { Button, Card, Page, PageHeading } from "../components/ui";

type Commission = { id: string; name: string; rate: string; is_active: boolean };
type Entry = { id: string; type: string; amount: string; description: string; created_at: string };

export default function CommissionsScreen() {
  const router = useRouter();

  const [page, setPage] = useState(1);
  const [commissions, setCommissions] = useState<{ data?: Commission[]; error?: string }>();
  const [historyResult, setHistory] = useState<{ page: number; data?: Entry[]; error?: string }>();

  // Load screen data and cancel requests when this view is no longer active.
  useEffect(() => {
    const controller = new AbortController();
    async function loadCommissions() {
      try {
        const response = await api.get<Envelope<Commission[]>>("/commissions", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setCommissions({ data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setCommissions({ error: errorMessage(error) });
      }
    }
    void loadCommissions();
    return () => controller.abort();
  }, []);

  const history = historyResult?.page === page ? historyResult : undefined;
  useEffect(() => {
    const controller = new AbortController();
    async function loadHistory() {
      try {
        const response = await api.get<Envelope<Entry[]>>(`/commissions/history?page=${page}`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setHistory({ page, data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setHistory({ page, error: errorMessage(error) });
      }
    }
    void loadHistory();
    return () => controller.abort();
  }, [page]);
  const active = commissions?.data?.filter((commission) => commission.is_active);
  return (
    <Page>
      <Button label="Go back" onPress={() => router.back()} />
      <PageHeading eyebrow="PARTNER EARNINGS" title="Commissions" />
      <Card className="gap-3 p-4">
        <Text className="font-bold text-ink">Active rates</Text>
        {active?.map((row) => <Text key={row.id}>{row.name} · {row.rate}%</Text>)}
        {!commissions && <Text className="text-muted">Loading rates…</Text>}
        {commissions?.error ? <Text className="text-muted">{commissions.error}</Text> : null}
        {commissions && !commissions.error && !active?.length && (
          <Text className="text-muted">No active commission rates.</Text>
        )}
      </Card>
      <Card className="gap-3 p-4">
        <Text className="font-bold text-ink">Commission history</Text>
        {history?.data?.map((row) => (
          <Text key={row.id}>{row.description || row.type} · ₹{row.amount} · {new Date(row.created_at).toLocaleDateString()}</Text>
        ))}
        {!history && <Text className="text-muted">Loading history…</Text>}
        {history?.error ? <Text className="text-muted">{history.error}</Text> : null}
        {history && !history.error && !history?.data?.length && (
          <Text className="text-muted">No entries on this page.</Text>
        )}
        {page > 1 ? <Button label="Previous page" onPress={() => setPage(page - 1)} /> : null}
        {history?.data?.length === 25 ? <Button label="Next page" onPress={() => setPage(page + 1)} /> : null}
      </Card>
    </Page>
  );
}
