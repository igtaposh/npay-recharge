import { useRouter } from "expo-router";
import { Linking, Text } from "react-native";
import { Button, Card, Page, PageHeading } from "../components/ui";
import { useRetailerData } from "../hooks/use-retailer-data";

type Developer = { id: string; name: string; company: string; role: string; github: string | null; instagram: string | null };

function socialUrl(host: string, value: string) {
  const handle = value.trim().replace(new RegExp(`^https?://(?:www\\.)?${host.replace(".", "\\.")}/`, "i"), "").replace(/^@|\/$/g, "");
  return /^[a-z0-9_.-]+$/i.test(handle) ? `https://${host}/${handle}` : null;
}

export default function DeveloperScreen() {
  const router = useRouter();
  const details = useRetailerData<Developer[]>("developer-details");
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
      {!details?.data?.length ? <Text className="text-muted">{details?.error || (details ? "No developer details listed." : "Loading developer details…")}</Text> : null}
    </Page>
  );
}
