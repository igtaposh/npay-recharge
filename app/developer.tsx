import { api, errorMessage, type Envelope } from "../api/baseAPI";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Linking, Text } from "react-native";
import { Button, Card, Page, PageHeading } from "../components/ui";

type Developer = { id: string; name: string; company: string; role: string; github: string | null; instagram: string | null };

function socialUrl(host: string, value: string) {
  const handle = value.trim().replace(new RegExp(`^https?://(?:www\\.)?${host.replace(".", "\\.")}/`, "i"), "").replace(/^@|\/$/g, "");
  return /^[a-z0-9_.-]+$/i.test(handle) ? `https://${host}/${handle}` : null;
}

export default function DeveloperScreen() {
  const router = useRouter();

  const [details, setDetails] = useState<{ data?: Developer[]; error?: string }>();

  // Load screen data and cancel requests when this view is no longer active.
  useEffect(() => {
    const controller = new AbortController();
    async function loadDetails() {
      try {
        const response = await api.get<Envelope<Developer[]>>("/developer-details", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setDetails({ data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setDetails({ error: errorMessage(error) });
      }
    }
    void loadDetails();
    return () => controller.abort();
  }, []);
  return (
    <Page>
      <Button label="Go back" onPress={() => router.back()} />
      <PageHeading eyebrow="ABOUT NPAY" title="Developer" />
      {details?.data?.map((developer) => {
        const github = developer.github && socialUrl("github.com", developer.github);
        const instagram = developer.instagram && socialUrl("instagram.com", developer.instagram);
        return (
          <Card key={developer.id} className="gap-3 p-4">
            <Text className="text-lg font-bold text-ink">{developer.name}</Text>
            <Text className="text-muted">{developer.role} · {developer.company}</Text>
            {github ? <Button label="GitHub" onPress={() => { void Linking.openURL(github); }} /> : null}
            {instagram ? <Button label="Instagram" onPress={() => { void Linking.openURL(instagram); }} /> : null}
          </Card>
        );
      })}
      {!details && <Text className="text-muted">Loading developer details…</Text>}
        {details?.error ? <Text className="text-muted">{details.error}</Text> : null}
        {details && !details.error && !details?.data?.length && (
          <Text className="text-muted">No developer details listed.</Text>
        )}
    </Page>
  );
}
