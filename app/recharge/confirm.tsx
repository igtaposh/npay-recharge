import { colors } from "@/constants/colors";
import { ReceiptDetailRow } from "../../components/receipt-detail-row";
import { api, ApiError, errorMessage, type Envelope } from "../../api/baseAPI";
import type { RetailerTransaction, Wallet } from "../../data/api-types";
import { WalletBalanceBar } from "@/components/wallet-balance-bar";
import { MaterialIcons } from "@react-native-vector-icons/material-icons/static";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  type ImageSourcePropType,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { Button, Card, Page, PageHeading } from "../../components/ui";
import { providerInitials } from "../../data/dth";
import { prepaidPlans } from "../../data/prepaid-plans";

const operatorLogos: Record<string, ImageSourcePropType> = {
  jio: require("../../assets/company-logos/jio.png"),
  airtel: require("../../assets/company-logos/airtel.png"),
  vi: require("../../assets/company-logos/vi.png"),
  bsnl: require("../../assets/company-logos/bsnl.png"),
};

const dthLogos: Record<string, ImageSourcePropType> = {
  "airtel-dth": require("../../assets/company-logos/airtel-digital-tv.png"),
  dishtv: require("../../assets/company-logos/dishtv.png"),
};

export default function ConfirmRechargeScreen() {
  const router = useRouter();
  const { balance, updateWallet } = useAuth();
  const params = useLocalSearchParams<{
    service?: string;
    phone?: string;
    operator?: string;
    operatorName?: string;
    circle?: string;
    circleCode?: string;
    amount?: string;
    planId?: string;
    planData?: string;
    planValidity?: string;
    subscriber?: string;
    email?: string;
    customerName?: string;
    planName?: string;
  }>();

  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [requestKey] = useState(
    () => `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`,
  );
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const submitting = useRef(false);

  // Load screen data and cancel requests when this view is no longer active.
  useEffect(() => {
    const controller = new AbortController();
    async function loadWallet() {
      try {
        const response = await api.get<Envelope<Wallet>>("/wallet", { signal: controller.signal });
        if (!controller.signal.aborted) updateWallet(response.data.data);
      } catch (error) {
        if (!controller.signal.aborted) setWalletError(errorMessage(error));
      } finally {
        if (!controller.signal.aborted) setWalletLoading(false);
      }
    }
    void loadWallet();
    return () => controller.abort();
  }, [updateWallet]);

  const service =
    params.service === "dth" || params.service === "google-play"
      ? params.service
      : "prepaid";
  const phone = typeof params.phone === "string" ? params.phone : "";
  const subscriber =
    typeof params.subscriber === "string" ? params.subscriber : "";
  let operatorId = "jio";
  if (service === "google-play") {
    operatorId = "google-play";
  } else if (typeof params.operator === "string") {
    operatorId = params.operator.toLowerCase();
  }
  let operatorName = service === "dth" ? "DTH" : "Jio";
  if (typeof params.operatorName === "string") operatorName = params.operatorName;
  const circle =
    typeof params.circle === "string" ? params.circle : "West Bengal";
  const amount = Number(
    typeof params.amount === "string" ? params.amount : "0",
  );
  const planId = typeof params.planId === "string" ? params.planId : "";
  const customerName =
    typeof params.customerName === "string" ? params.customerName : "";
  const planName = typeof params.planName === "string" ? params.planName : "";

  const plan = prepaidPlans.find((item) => item.id === planId);
  const planSummary = plan ?? (params.planData
    ? { data: params.planData, validity: params.planValidity || "" }
    : undefined);

  const operatorLogo = operatorLogos[operatorId] ?? operatorLogos.jio;
  let serviceTitle = `${operatorName} prepaid`;
  let serviceSubtitle = phone;
  let serviceIcon: ImageSourcePropType | null = operatorLogo;
  if (service === "dth") {
    serviceTitle = operatorName;
    serviceSubtitle = subscriber;
    serviceIcon = dthLogos[operatorId] ?? null;
  } else if (service === "google-play") {
    serviceTitle = "Recharge code";
    serviceSubtitle = "Google Play Redeem";
    serviceIcon = require("../../assets/company-logos/google-play.png");
  }

  // Build the request for the selected service before submitting it once.
  async function submitRecharge() {
    const payment = { amount: amount.toFixed(2), idempotency_key: requestKey };
    if (service === "prepaid") {
      return api.post<Envelope<RetailerTransaction>>("/transactions", {
        ...payment,
        service,
        operator_code: operatorId,
        circle_code: params.circleCode || circle,
        mobile_number: phone,
      });
    }
    if (service === "dth") {
      return api.post<Envelope<RetailerTransaction>>("/transactions", {
        ...payment,
        service,
        operator_code: operatorId,
        subscriber_id: subscriber,
      });
    }
    return api.post<Envelope<RetailerTransaction>>("/transactions", {
      ...payment,
      service: "google_play",
      mobile_number: phone || undefined,
      recipient_email: params.email,
    });
  }

  async function completeRecharge() {
    if (submitting.current || uncertain || walletLoading) return;

    if (!Number.isFinite(amount) || amount < 1) {
      setSubmitError("Invalid recharge amount.");
      return;
    }

    if (!walletError && amount > balance) {
      setSubmitError("Wallet balance is too low for this recharge.");
      return;
    }

    submitting.current = true;
    setBusy(true);
    setSubmitError("");
    try {
      const response = await submitRecharge();
      const transaction = response.data.data;
      if (!transaction?.id) throw new Error("The server did not return a transaction ID.");
      router.replace({
        pathname: "/recharge/status",
        params: { transactionId: transaction.id, service, phone, operator: operatorId,
          operatorName, circle, amount: String(amount), planId, subscriber, customerName, planName },
      });
    } catch (error) {
      // A lost response can occur after the server has accepted the recharge.
      if (!(error instanceof ApiError) || error.status === 0 || error.status >= 500 ||
        (error.status >= 200 && error.status < 300) ||
        (error.status === 409 && error.message !== "Insufficient wallet balance.")) {
        setUncertain(true);
        setSubmitError("Could not confirm the recharge. Check your transaction history before trying again.");
      } else {
        setSubmitError(errorMessage(error));
      }
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <Page scroll={false}>
      <View className="flex-1">
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 16, paddingBottom: 12 }}
        >
          <View className="flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              disabled={busy}
              onPress={() => router.back()}
              className="h-11 w-11 items-center justify-center rounded-[15px] border border-line bg-white"
            >
              <MaterialIcons name="arrow-back" size={22} color={colors.primaryText} />
            </Pressable>
            <WalletBalanceBar />
          </View>

          <PageHeading
            eyebrow={serviceTitle}
            title={serviceSubtitle}
            subtitle="Review the details before submitting your recharge."
          />

          <Card className="gap-0 p-4">
            <View className="mb-2 flex-row items-center gap-3.5">
              <View className="h-12 w-12 items-center justify-center rounded-2xl border border-line bg-white">
                {serviceIcon ? (
                  <Image
                    accessibilityLabel={`${serviceTitle} logo`}
                    source={serviceIcon}
                    style={{ width: 34, height: 34, resizeMode: "contain" }}
                  />
                ) : (
                  <Text className="text-sm font-extrabold text-green">
                    {providerInitials(operatorName)}
                  </Text>
                )}
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1px] text-muted">
                  Paying
                </Text>
                <Text className="text-[28px] font-extrabold tracking-[-0.7px] text-ink">
                  ₹{amount.toLocaleString("en-IN")}
                </Text>
              </View>
              <View className="rounded-full bg-green-light px-3 py-1.5">
                <Text className="text-[10px] font-extrabold uppercase tracking-[0.6px] text-green">
                  {service === "google-play"
                    ? "Gift code"
                    : service.toUpperCase()}
                </Text>
              </View>
            </View>
            {service !== "google-play" && (
              <ReceiptDetailRow
                label={
                  service === "prepaid" ? "Mobile number" : "Consumer number"
                }
                value={serviceSubtitle}
              />
            )}

            {service === "prepaid" ? (
              <>
                <ReceiptDetailRow label="Operator" value={operatorName} />
                <ReceiptDetailRow label="Circle" value={circle} />
                <ReceiptDetailRow
                  label="Plan"
                  value={
                    planSummary
                      ? `${planSummary.data} · ${planSummary.validity}`
                      : `₹${amount.toLocaleString("en-IN")}`
                  }
                  last
                />
              </>
            ) : null}
            {service === "dth" ? (
              <>
                <ReceiptDetailRow label="Provider" value={operatorName} />
                {customerName ? (
                  <ReceiptDetailRow label="Customer" value={customerName} />
                ) : null}
                <ReceiptDetailRow
                  label="Monthly plan"
                  value={planName || `₹${amount.toLocaleString("en-IN")}`}
                  last
                />
              </>
            ) : null}
          </Card>
        </ScrollView>

        <View className="gap-3 pt-2">
          {submitError || walletError ? <Text className="text-center text-sm text-danger">{submitError || walletError}</Text> : null}
          {uncertain ? (
            <Button label="View transaction history" onPress={() => router.replace("/(tabs)/history")} />
          ) : (
            <Button label={busy ? "Submitting…" : "Confirm recharge"} disabled={busy || walletLoading} onPress={completeRecharge} />
          )}
          <Text className="text-center text-[11px] leading-4.5 text-muted">
            By using this, you agree to NPay&apos;s Terms &amp; Conditions and
            Privacy Policy.
          </Text>
        </View>
      </View>
    </Page>
  );
}
