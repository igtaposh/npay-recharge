import { useRouter } from "expo-router";
import { Text } from "react-native";
import { Button, Card, Page, PageHeading } from "../components/ui";
import { useRetailerData } from "../hooks/use-retailer-data";

type Policy = { id: string; title: string; text: string };

export default function PrivacyScreen() {
  const router = useRouter();
  const policies = useRetailerData<Policy[]>("privacy-policies");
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
      {!policies?.data?.length ? (
        <Text className="text-muted">
          {policies?.error || (policies ? "No privacy policy has been published." : "Loading privacy policy…")}
        </Text>
      ) : null}
    </Page>
  );
}
