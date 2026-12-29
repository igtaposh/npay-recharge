import { api, errorMessage, type Envelope } from "../api/baseAPI";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Text } from "react-native";
import { Button, Card, Page, PageHeading } from "../components/ui";

type Policy = { id: string; title: string; text: string };

export default function PrivacyScreen() {
  const router = useRouter();

  const [policies, setPolicies] = useState<{ data?: Policy[]; error?: string }>();

  // Load screen data and cancel requests when this view is no longer active.
  useEffect(() => {
    const controller = new AbortController();
    async function loadPolicies() {
      try {
        const response = await api.get<Envelope<Policy[]>>("/privacy-policies", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setPolicies({ data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setPolicies({ error: errorMessage(error) });
      }
    }
    void loadPolicies();
    return () => controller.abort();
  }, []);
  return (
    <Page>
      <Button label="Go back" onPress={() => router.back()} />
      <PageHeading eyebrow="YOUR DATA" title="Privacy policy" />
      {policies?.data?.map((policy) => (
        <Card key={policy.id} className="gap-3 p-4">
          <Text className="font-bold text-ink">{policy.title}</Text>
          <Text className="text-muted">{policy.text}</Text>
        </Card>
      ))}
      {!policies && <Text className="text-muted">Loading privacy policy…</Text>}
        {policies?.error ? <Text className="text-muted">{policies.error}</Text> : null}
        {policies && !policies.error && !policies?.data?.length && (
          <Text className="text-muted">No privacy policy has been published.</Text>
        )}
    </Page>
  );
}
