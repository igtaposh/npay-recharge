import { useRouter } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { Button, Card, Page, PageHeading } from "../components/ui";
import { useRetailerData } from "../hooks/use-retailer-data";

type Commission = { id: string; name: string; rate: string; is_active: boolean };
type Entry = { id: string; type: string; amount: string; description: string; created_at: string };

export default function CommissionsScreen() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const commissions = useRetailerData<Commission[]>("commissions");
  const history = useRetailerData<Entry[]>(`commissions/history?page=${page}`);
  const active = commissions?.data?.filter((commission) => commission.is_active);
  return (
    <Page>
      <Button label="Go back" onPress={() => router.back()} />
      <PageHeading eyebrow="PARTNER EARNINGS" title="Commissions" />
      <Card className="gap-3 p-4">
        <Text className="font-bold text-ink">Active rates</Text>
        {active?.map((row) => <Text key={row.id}>{row.name} · {row.rate}%</Text>)}
        {!active?.length ? <Text className="text-muted">{commissions?.error || (commissions ? "No active commission rates." : "Loading rates…")}</Text> : null}
      </Card>
      <Card className="gap-3 p-4">
        <Text className="font-bold text-ink">Commission history</Text>
        {history?.data?.map((row) => (
          <Text key={row.id}>{row.description || row.type} · ₹{row.amount} · {new Date(row.created_at).toLocaleDateString()}</Text>
        ))}
        {!history?.data?.length ? <Text className="text-muted">{history?.error || (history ? "No entries on this page." : "Loading history…")}</Text> : null}
        {page > 1 ? <Button label="Previous page" onPress={() => setPage(page - 1)} /> : null}
        {history?.data?.length === 25 ? <Button label="Next page" onPress={() => setPage(page + 1)} /> : null}
      </Card>
    </Page>
  );
}
