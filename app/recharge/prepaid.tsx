import { colors } from "@/constants/colors";
import { api, errorMessage, type Envelope } from "../../api/baseAPI";
import CustomBottomSheet from "@/components/customBottomSheet";
import { MaterialIcons } from "@react-native-vector-icons/material-icons/static";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
} from "react-native";
import ContactPicker from "../../components/contactPicker";
import { Button, Card, Page, PageHeading } from "../../components/ui";

import type { ApiCircle, ApiOperator } from "../../data/api-types";

const operatorLogos: Record<string, ImageSourcePropType | undefined> = {
  jio: require("../../assets/company-logos/jio.png"),
  airtel: require("../../assets/company-logos/airtel.png"),
  vi: require("../../assets/company-logos/vi.png"),
  bsnl: require("../../assets/company-logos/bsnl.png"),
};

export default function PrepaidScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    phone?: string;
    operator?: string;
    operatorName?: string;
    circle?: string;
    amount?: string;
    planId?: string;
  }>();

  const paramPhone = typeof params.phone === "string" ? params.phone : "";
  const paramAmount = typeof params.amount === "string" ? params.amount : "";
  const paramCircle =
    typeof params.circle === "string" ? params.circle : "West Bengal";
  const paramOperatorId = params.operator || "jio";
  // Use these route values to recognize when the plan screen returns a selection.
  const appliedReturnKey = `${paramPhone}|${paramAmount}|${paramCircle}|${paramOperatorId}|${params.planId ?? ""}`;

  const [operatorList, setOperatorList] = useState<{ data?: ApiOperator[]; error?: string }>();
  const [circleList, setCircleList] = useState<{ data?: ApiCircle[]; error?: string }>();
  const [phone, setPhone] = useState(paramPhone);
  const [operatorCode, setOperatorCode] = useState(paramOperatorId);
  const [circleName, setCircleName] = useState(paramCircle);
  const [circleSelectorOpen, setCircleSelectorOpen] = useState(false);
  const [circleQuery, setCircleQuery] = useState("");
  const [error, setError] = useState({
    name: "",
    msg: "",
  });
  const [sheetVisible, setSheetVisible] = useState(false);
  const [lastAppliedReturnKey, setLastAppliedReturnKey] =
    useState(appliedReturnKey);

  // Load screen data and cancel requests when this view is no longer active.
  useEffect(() => {
    const controller = new AbortController();
    async function loadOperatorList() {
      try {
        const response = await api.get<Envelope<ApiOperator[]>>("/operators?service=prepaid", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setOperatorList({ data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setOperatorList({ error: errorMessage(error) });
      }
    }
    void loadOperatorList();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadCircleList() {
      try {
        const response = await api.get<Envelope<ApiCircle[]>>("/circles", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setCircleList({ data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setCircleList({ error: errorMessage(error) });
      }
    }
    void loadCircleList();
    return () => controller.abort();
  }, []);
  const operators = operatorList?.data || [];
  const circles = circleList?.data || [];

  const selectedOperator = operators.find((operator) => operator.code === operatorCode) || operators[0];
  const selectedCircle = circles.find((circle) => circle.name === circleName || circle.code === circleName) || circles[0];
  const operatorName = selectedOperator?.name || "Select operator";
  const circleLabel = selectedCircle?.name || "Select circle";

  // Apply returned route values once while keeping typed input on ordinary renders.
  if (appliedReturnKey !== lastAppliedReturnKey) {
    setLastAppliedReturnKey(appliedReturnKey);
    if (paramPhone) setPhone(paramPhone);
    setCircleName(paramCircle);
    setOperatorCode(paramOperatorId);
  }
  function selectContactPhone(value: string) {
    const digits = value.replace(/\D/g, "");
    let nationalNumber = digits;
    if (digits.length === 12 && digits.startsWith("91")) {
      nationalNumber = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith("0")) {
      nationalNumber = digits.slice(1);
    }

    if (!/^\d{10}$/.test(nationalNumber)) {
      Alert.alert(
        "Invalid mobile number",
        "Choose a contact with a 10-digit Indian mobile number.",
      );
      return;
    }

    setPhone(nationalNumber);
    setError({
      name: "",
      msg: "",
    });
  }

  function validatePhone() {
    if (!phone) {
      setError({
        name: "phone",
        msg: "Enter a valid phone number.",
      });
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setError({
        name: "phone",
        msg: "Enter a valid 10-digit mobile number.",
      });
      return;
    }
    setError({
      name: "",
      msg: "",
    });
  }

  function openPlans() {
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setError({
        name: "phone",
        msg: "Enter a valid 10-digit mobile number.",
      });
      return;
    }

    if (!selectedOperator || !selectedCircle) {
      setError({ name: "catalog", msg: "Choose an available operator and circle." });
      return;
    }

    setError({ name: "", msg: "" });
    router.push({
      pathname: "/recharge/plans",
      params: {
        phone: phone.trim(),
        operator: selectedOperator.code,
        operatorName: operatorName,
        circle: selectedCircle.name,
      },
    });
  }

  return (
    <Page>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => router.back()}
        className="h-11 w-11 items-center justify-center rounded-[15px] border border-line bg-white"
      >
        <MaterialIcons name="arrow-back" size={22} color={colors.primaryText} />
      </Pressable>
      <PageHeading
        eyebrow="MOBILE RECHARGE"
        title="Prepaid"
        subtitle="Top up your number in just a few taps."
      />
      {operatorList?.error || circleList?.error || error.name === "catalog" ? (
        <Text className="text-danger">{operatorList?.error || circleList?.error || error.msg}</Text>
      ) : null}


      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Selected operator: ${operatorName} Prepaid, ${circleLabel} circle. Tap to change.`}
        onPress={() => {
          setCircleSelectorOpen(false);
          setCircleQuery("");
          setSheetVisible(true);
        }}
      >
        <Card className="flex-row items-center gap-3.5 p-4">
          <View className="h-12 w-12 items-center justify-center rounded-2xl border border-line bg-white">
            <Image
              accessibilityLabel={`${operatorName} logo`}
              source={selectedOperator && operatorLogos[selectedOperator.code]}
              style={{ width: 34, height: 34, resizeMode: "contain" }}
            />
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-[10px] font-bold uppercase tracking-[1px] text-muted">
              Selected operator
            </Text>
            <Text className="text-base font-extrabold text-ink">
              {operatorName} Prepaid
            </Text>
            <Text className="text-xs font-medium text-muted">
              {circleLabel} circle
            </Text>
          </View>
          <MaterialIcons name="keyboard-arrow-down" size={22} color={colors.secondaryText} />
        </Card>
      </Pressable>

      <View className="gap-2.5">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-bold text-ink">Mobile number</Text>
          <Text className="text-xs font-medium text-muted">10 digits</Text>
        </View>
        <View className="min-h-17 flex-row items-center gap-3 rounded-xl border border-gray-300 bg-white px-2">
          <View className="p-2">
            <Text className="text-xl font-bold ml-1">+91</Text>
          </View>
          <View className="h-12 w-px bg-gray-300" />
          <TextInput
            accessibilityLabel="10-digit mobile number"
            className="min-h-17 flex-1 p-0 pl-2 text-xl tracking-[1px] text-ink"
            value={phone}
            onChangeText={(value) => {
              setPhone(value.replace(/\D/g, "").slice(0, 10));
            }}
            placeholder="Enter mobile number"
            placeholderTextColor={colors.placeholder}
            keyboardType="phone-pad"
            maxLength={10}
            returnKeyType="next"
            onBlur={validatePhone}
          />
          <ContactPicker onSelect={selectContactPhone} />
        </View>
      </View>
      {error.name === "phone" ? (
        <Text className="text-[13px] leading-5 text-danger">{error.msg}</Text>
      ) : null}

      <Button
        disabled={phone === ""}
        label={"View Plans"}
        onPress={openPlans}
      />
      <Text className="text-center text-[11px] leading-4.5 text-muted">
        By using this, you agree to NPay&apos;s Terms &amp; Conditions and
        Privacy Policy.
      </Text>
      {sheetVisible && (
        <CustomBottomSheet
          visible
          onClose={() => {
            setSheetVisible(false);
            setCircleSelectorOpen(false);
            setCircleQuery("");
          }}
          title="Select your operator"
          snapPoints={["72%", "90%"]}
        >
          <View className="gap-4 px-1 pb-2">
            <View className="gap-1">
              <Text className="text-sm leading-5 text-muted">
                Choose your circle and mobile operator.
              </Text>
            </View>

            <View className="gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Recharge circle: ${circleLabel}`}
                accessibilityState={{ expanded: circleSelectorOpen }}
                onPress={() => setCircleSelectorOpen((open) => !open)}
                className="min-h-17 flex-row items-center gap-5 rounded-xl border border-gray-300 bg-white px-3.5 py-3"
              >
                <View className="h-14 w-14 items-center justify-center rounded-xl bg-green-light">
                  <MaterialIcons name="place" size={30} color={colors.success} />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-xs font-semibold uppercase tracking-[0.6px] text-muted">
                    Selected circle
                  </Text>
                  <Text className="text-md font-bold text-ink">
                    {circleLabel}
                  </Text>
                </View>
                <View className="rounded-full bg-[#F1F5FB] px-3 py-1.5">
                  <Text className="text-sm font-bold text-green">Change</Text>
                </View>
                <MaterialIcons
                  name={
                    circleSelectorOpen
                      ? "keyboard-arrow-up"
                      : "keyboard-arrow-down"
                  }
                  size={22}
                  color={colors.secondaryText}
                />
              </Pressable>

              {circleSelectorOpen ? (
                <View className="gap-3 rounded-xl border border-gray-300 bg-white p-3">
                  <View className="min-h-16 flex-row items-center gap-2 rounded-xl border border-gray-300 px-3">
                    <MaterialIcons name="search" size={25} color={colors.secondaryText} />
                    <TextInput
                      accessibilityLabel="Search recharge circles"
                      value={circleQuery}
                      onChangeText={setCircleQuery}
                      placeholder="Search circles"
                      placeholderTextColor={colors.placeholder}
                      className="min-h-16 flex-1 p-0 text-sm text-ink"
                      autoCapitalize="words"
                      returnKeyType="search"
                    />
                  </View>

                  <View className="gap-2">
                    {circles
                      .filter((circle) =>
                        circle.name
                          .toLowerCase()
                          .includes(circleQuery.trim().toLowerCase()),
                      )
                      .map((circle) => {
                        const isSelected = selectedCircle?.id === circle.id;

                        return (
                          <Pressable
                            key={circle.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            onPress={() => {
                              setCircleName(circle.name);
                              setCircleSelectorOpen(false);
                              setCircleQuery("");
                            }}
                            className={`min-h-12.5 flex-row items-center justify-between rounded-xl border px-3.5 ${
                              isSelected
                                ? "border-green bg-green-light"
                                : "border-gray-300 bg-white"
                            }`}
                          >
                            <Text
                              className={`flex-1 text-sm font-semibold ${
                                isSelected ? "text-green" : "text-ink"
                              }`}
                            >
                              {circle.name}
                            </Text>
                            <View
                              className={`h-5.5 w-5.5 items-center justify-center rounded-full border-[1.5px] ${
                                isSelected ? "border-green" : "border-[#CBD6D3]"
                              }`}
                            >
                              {isSelected ? (
                                <View className="h-3 w-3 rounded-full bg-green" />
                              ) : null}
                            </View>
                          </Pressable>
                        );
                      })}
                  </View>

                  {circles.every(
                    (circle) =>
                      !circle.name
                        .toLowerCase()
                        .includes(circleQuery.trim().toLowerCase()),
                  ) ? (
                    <Text className="px-1 py-2 text-md text-muted">
                      No circles match &quot;{circleQuery.trim()}&quot;.
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>

            <View className="gap-2.5">
              {operators.map((operator) => {
                const isSelected = selectedOperator?.id === operator.id;

                return (
                  <Pressable
                    key={operator.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${operator.name} prepaid operator`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => {
                      setOperatorCode(operator.code);
                      setSheetVisible(false);
                      setCircleSelectorOpen(false);
                      setCircleQuery("");
                    }}
                    className={`min-h-19 flex-row items-center gap-3 rounded-xl border px-3.5 py-3 ${
                      isSelected
                        ? "border-green bg-green-light"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    <View className="h-12 w-12 items-center justify-center rounded-xl border border-gray-300 bg-white">
                      <Image
                        accessibilityLabel={`${operator.name} logo`}
                        source={operatorLogos[operator.code]}
                        style={{ width: 34, height: 34, resizeMode: "contain" }}
                      />
                    </View>
                    <View className="flex-1 gap-1">
                      <Text className="text-[15px] font-extrabold text-ink">
                        {operator.name}
                      </Text>
                      <Text className="text-xs text-muted">
                        {operator.name} Prepaid
                      </Text>
                    </View>
                    <View
                      className={`h-5.5 w-5.5 items-center justify-center rounded-full border-[1.5px] ${
                        isSelected ? "border-green" : "border-[#CBD6D3]"
                      }`}
                    >
                      {isSelected ? (
                        <View className="h-3 w-3 rounded-full bg-green" />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View className="rounded-xl border border-line bg-white px-3.5 py-3">
              <Text className="text-xs leading-5 text-muted">
                Your selected operator will be used to find available recharge
                plans.
              </Text>
            </View>
          </View>
        </CustomBottomSheet>
      )}
    </Page>
  );
}
