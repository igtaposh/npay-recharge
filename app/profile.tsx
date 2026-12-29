import { colors } from "@/constants/colors";
import { api, errorMessage, type Envelope } from "../api/baseAPI";
import { useAuth } from "../context/AuthContext";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import MaterialIcons from "@react-native-vector-icons/material-icons/static";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import type { Account, Wallet } from "../data/api-types";
import { Alert, Pressable, Text, View } from "react-native";
import CustomBottomSheet from "../components/customBottomSheet";
import { Button, Card, Field, Page, PageHeading } from "../components/ui";

type ProfileRequest = {
  id: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
  requested_data: Record<string, string | null>;
  remark: string | null;
};

type EditableProfileField = "name" | "shopName" | "email";
type SheetMode = "name" | "shopName" | "email" | "password" | null;
type PasswordChangeStep = "oldPassword" | "newPassword";

export default function ProfileScreen() {
  const router = useRouter();
  const { account, updateAccount, updateWallet, clearSession } = useAuth();

  const [revision, setRevision] = useState(0);
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);
  const [requests, setRequests] = useState<{ data?: ProfileRequest[]; error?: string }>();
  const [requestDetailResult, setRequestDetail] = useState<{ id: string; data?: ProfileRequest; error?: string }>();
  const [busy, setBusy] = useState(false);
  const [verification, setVerification] = useState<"email" | "phone" | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [sheetMode, setSheetMode] = useState<SheetMode>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [passwordChangeStep, setPasswordChangeStep] =
    useState<PasswordChangeStep>("oldPassword");
  const [error, setError] = useState({
    name: "",
    msg: "",
  });
  const [passwordName, setPasswordName] = useState("");
  const [passwordShopName, setPasswordShopName] = useState("");
  const [passwordEmail, setPasswordEmail] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");

  const profile = {
    name: account?.name || "",
    shopName: account?.business_name || "",
    email: account?.email || "",
    mobile: account?.phone || "",
    pan: account?.pan || "",
    aadhaar: account?.adhar || "",
  };

  // Load screen data and cancel requests when this view is no longer active.
  useEffect(() => {
    const controller = new AbortController();
    async function loadProfile() {
      try {
        const response = await api.get<Envelope<Account>>("/profile", { signal: controller.signal });
        if (!controller.signal.aborted) updateAccount(response.data.data);
      } catch (error) {
        if (!controller.signal.aborted) Alert.alert("Profile", errorMessage(error));
      }
    }
    void loadProfile();
    return () => controller.abort();
  }, [updateAccount]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadRequests() {
      try {
        const response = await api.get<Envelope<ProfileRequest[]>>("/profile-update-requests", {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setRequests({ data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setRequests({ error: errorMessage(error) });
      }
    }
    void loadRequests();
    return () => controller.abort();
  }, [revision]);

  const requestDetail = requestDetailResult?.id === selectedRequest ? requestDetailResult : undefined;
  useEffect(() => {
    const controller = new AbortController();
    async function loadRequestDetail() {
      if (!selectedRequest) return;
      try {
        const response = await api.get<Envelope<ProfileRequest>>(`/profile-update-requests/${encodeURIComponent(selectedRequest)}`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setRequestDetail({ id: selectedRequest, data: response.data.data });
      } catch (error) {
        if (!controller.signal.aborted) setRequestDetail({ id: selectedRequest, error: errorMessage(error) });
      }
    }
    void loadRequestDetail();
    return () => controller.abort();
  }, [selectedRequest, revision]);

  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  function openEdit(field: EditableProfileField) {
    setSheetMode(field);
    setSheetVisible(true);
  }

  function resetSheetForm() {
    setName("");
    setPasswordName("");
    setShopName("");
    setPasswordShopName("");
    setEmail("");
    setPasswordEmail("");
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordChangeStep("oldPassword");
    setError({
      name: "",
      msg: "",
    });
  }

  function closeSheet() {
    setSheetVisible(false);
    setSheetMode(null);
    resetSheetForm();
  }

  async function submitProfileAction(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError({ name: "", msg: "" });
    try {
      await action();
    } catch (error) {
      setError({ name: "api", msg: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  function updateName() {
    return submitProfileAction(async () => {
      if (!name.trim()) throw new Error("Enter your name.");
      await api.post("/profile-update-requests", {
        requested_data: { name: name.trim() },
        password: passwordName,
      });
      closeSheet();
      setRevision((current) => current + 1);
      Alert.alert("Request submitted", "Your profile change is pending review.");
    });
  }

  function updateShopName() {
    return submitProfileAction(async () => {
      if (!shopName.trim()) throw new Error("Enter your shop name.");
      await api.post("/profile-update-requests", {
        requested_data: { business_name: shopName.trim() },
        password: passwordShopName,
      });
      closeSheet();
      setRevision((current) => current + 1);
      Alert.alert("Request submitted", "Your profile change is pending review.");
    });
  }

  function updateEmailAddress() {
    return submitProfileAction(async () => {
      await api.post("/change-email", { new_email: email.trim(), password: passwordEmail });
      closeSheet();
      setRevision((current) => current + 1);
      Alert.alert("Request submitted", "Your email change is pending review.");
    });
  }

  function changePassword() {
    return submitProfileAction(async () => {
      if (newPassword.length < 8) throw new Error("Use at least 8 characters.");
      if (newPassword !== confirmPassword) throw new Error("Passwords do not match.");
      await api.post("/password", { password: oldPassword, password_hash: newPassword });
      Alert.alert("Password updated", "Sign in with your new password.");
      await clearSession();
    });
  }
  async function sendVerificationCode(channel: "email" | "phone") {
    if (!account) return;
    await submitProfileAction(async () => {
      await api.post(`/send-${channel}-otp`, { [channel]: account[channel] });
      setVerificationCode("");
      setVerification(channel);
    });
  }

  async function verifyAccountCode() {
    if (!account || !verification) return;
    await submitProfileAction(async () => {
      await api.post(`/verify-${verification}-otp`, {
        [verification]: account[verification],
        otp: verificationCode,
      });
      setVerification(null);

      const response = await api.get<Envelope<Account>>("/profile");
      const verifiedAccount = response.data.data;
      updateAccount(verifiedAccount);

      if (verifiedAccount.is_phone_verified && verifiedAccount.is_email_verified) {
        const walletResponse = await api.get<Envelope<Wallet>>("/wallet");
        updateWallet(walletResponse.data.data);
      }
    });
  }

  let sheetTitle: string | undefined;
  if (sheetMode === "name") sheetTitle = "Edit Full name";
  if (sheetMode === "shopName") sheetTitle = "Edit shop name";
  if (sheetMode === "email") sheetTitle = "Update email address";
  if (sheetMode === "password") sheetTitle = "Change Password";

  return (
    <>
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
          eyebrow="YOUR ACCOUNT"
          title="My profile"
          subtitle="Manage your personal and business details."
        />

        <Card className="flex-row items-center gap-4 p-5">
          <View className="h-19 w-19 items-center justify-center rounded-[26px] border-4 border-green-light bg-[#DCE8FF]">
            <Text className="text-[25px] font-extrabold text-green">
              {initials}
            </Text>
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-xl font-extrabold text-ink">
              {profile.name}
            </Text>
            <Text className="text-sm text-muted">{profile.mobile}</Text>
            <View className="mt-1 flex-row items-center gap-1.5">
              <Ionicons name="shield-checkmark" size={14} color={colors.success} />
              <Text className="text-xs font-bold text-green">
                {account?.is_email_verified && account.is_phone_verified ? "Verified NPay partner" : "Verification required"}
              </Text>
            </View>
          </View>
        </Card>

        {account && (!account.is_email_verified || !account.is_phone_verified) ? (
          <Card className="gap-3 p-4">
            <Text className="font-bold text-ink">Verify your retailer account</Text>
            {(["email", "phone"] as const).map((channel) => {
              const verified = channel === "email" ? account.is_email_verified : account.is_phone_verified;
              return verified ? null : (
                <Button key={channel} label={`Send ${channel} code`} disabled={busy}
                  onPress={() => sendVerificationCode(channel)}
                />
              );
            })}
            {verification ? (
              <>
                <Field value={verificationCode} onChangeText={setVerificationCode} keyboardType="numeric"
                  maxLength={6} placeholder={`Enter ${verification} code`} />
                <Button label="Verify code" disabled={busy || !/^\d{6}$/.test(verificationCode)}
                  onPress={verifyAccountCode}
                />
              </>
            ) : null}
            {!sheetVisible && error.msg ? <Text className="text-danger">{error.msg}</Text> : null}
          </Card>
        ) : null}
        <View className="gap-3">
          <Text className="text-xl font-extrabold text-ink">
            Personal details
          </Text>
          <Card className="gap-0 px-4 py-1">
            {[
              { label: "Full name", value: profile.name, onEdit: () => openEdit("name") },
              { label: "Shop name", value: profile.shopName, onEdit: () => openEdit("shopName") },
              { label: "Email address", value: profile.email, onEdit: () => openEdit("email") },
              { label: "Mobile number", value: profile.mobile },
              { label: "PAN", value: profile.pan },
              { label: "Aadhaar", value: profile.aadhaar },
            ].map(({ label, value, onEdit }, index, fields) => (
              <View key={label} className={`gap-1.5 py-4 ${index === fields.length - 1 ? "" : "border-b border-gray-300"}`}>
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-xs font-semibold text-muted">{label}</Text>
                  {onEdit ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${label.toLowerCase()}`}
                      onPress={onEdit}
                      className="flex-row items-center gap-1.5 rounded-full bg-green-light px-3 py-1.5"
                    >
                      <Ionicons name="create-outline" size={15} color={colors.success} />
                      <Text className="text-xs font-bold text-green">Edit</Text>
                    </Pressable>
                  ) : (
                    <Ionicons name="lock-closed" size={13} color="#9AA8B8" />
                  )}
                </View>
                <Text className="text-[15px] font-semibold text-ink">{value}</Text>
              </View>
            ))}
          </Card>
        </View>

        <Card className="gap-3">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-[15px] bg-[#EEF4FF]">
              <Ionicons name="lock-closed" size={20} color={colors.primary} />
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-base font-extrabold text-ink">
                Password &amp; security
              </Text>
              <Text className="text-xs leading-5 text-muted">
                Update your password with phone verification.
              </Text>
            </View>
          </View>
          <Button
            disabled={busy}
            label="Change password"
            variant="ghost"
            onPress={() => {
              setError({
                name: "",
                msg: "",
              });
              setSheetMode("password");
              setSheetVisible(true);
            }}
          />
        </Card>
        <Card className="gap-3 p-4">
          <Text className="text-lg font-bold text-ink">Profile change requests</Text>
          {requests?.data?.map((row) => (
            <Pressable key={row.id} accessibilityRole="button"
              accessibilityState={{ expanded: selectedRequest === row.id }}
              onPress={() => setSelectedRequest(selectedRequest === row.id ? null : row.id)}
            >
              <Text className="font-bold text-ink">
                {Object.keys(row.requested_data).map((field) => field.replaceAll("_", " ")).join(", ")} · {row.status}
              </Text>
              <Text className="text-muted">{new Date(row.created_at).toLocaleDateString()}</Text>
              {selectedRequest === row.id ? (
                <View className="gap-1 py-2">
                  {requestDetail?.data
                    ? Object.entries(requestDetail.data.requested_data).map(([field, value]) => (
                        <Text key={field}>{field.replaceAll("_", " ")} · {value ?? "Removed"}</Text>
                      ))
                    : <Text className="text-muted">{requestDetail?.error || "Loading request…"}</Text>}
                  {requestDetail?.data?.remark ? <Text className="text-muted">{requestDetail.data.remark}</Text> : null}
                </View>
              ) : null}
            </Pressable>
          ))}
          {!requests && <Text className="text-muted">Loading requests…</Text>}
        {requests?.error ? <Text className="text-muted">{requests.error}</Text> : null}
        {requests && !requests.error && !requests?.data?.length && (
          <Text className="text-muted">No profile change requests.</Text>
        )}
        </Card>
      </Page>

      {sheetVisible && (
        <CustomBottomSheet
          visible
          onClose={closeSheet}
          title={sheetTitle}
          snapPoints={["72%", "90%"]}
        >
          {error.name === "api" ? <Text className="text-sm text-danger">{error.msg}</Text> : null}
          {busy ? <Text className="text-sm text-muted">Please wait…</Text> : null}
          {sheetMode === "name" && (
            <View className="gap-4">
              <Text className="text-sm mb-4 leading-5 text-muted">
                Update your full name. Your password is required to confirm this
                change.
              </Text>
              <Field
                maxLength={254}
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setError({ name: "", msg: "" });
                }}
                placeholder="Enter full name"
                keyboardType="default"
                error={error.name === "name" ? error.msg : undefined}
              />
              <Field
                maxLength={64}
                value={passwordName}
                onChangeText={(value) => {
                  setPasswordName(value);
                  setError({ name: "", msg: "" });
                }}
                placeholder="Current password"
                keyboardType="visible-password"
                secureTextEntry
                error={error.name === "passwordName" ? error.msg : undefined}
              />
              <Button disabled={busy} label="Save changes" onPress={updateName} />
              <Text className="text-center text-[11px] leading-4.5 text-muted">
                By using this, you agree to NPay&apos;s Terms &amp; Conditions
                and Privacy Policy.
              </Text>
            </View>
          )}
          {sheetMode === "shopName" && (
            <View className="gap-4">
              <Text className="text-sm leading-5 mb-4 text-muted">
                Update your shop name. Your password is required to confirm this
                change.
              </Text>
              <Field
                maxLength={100}
                value={shopName}
                onChangeText={(value) => {
                  setShopName(value);
                  setError({ name: "", msg: "" });
                }}
                placeholder="Enter shop name"
                keyboardType="default"
                error={error.name === "shopName" ? error.msg : undefined}
              />
              <Field
                maxLength={64}
                value={passwordShopName}
                onChangeText={(value) => {
                  setPasswordShopName(value);
                  setError({ name: "", msg: "" });
                }}
                placeholder="Current password"
                keyboardType="visible-password"
                secureTextEntry
                error={
                  error.name === "passwordShopName" ? error.msg : undefined
                }
              />
              <Button disabled={busy} label="Save changes" onPress={updateShopName} />
              <Text className="text-center text-[11px] leading-4.5 text-muted">
                By using this, you agree to NPay&apos;s Terms &amp; Conditions
                and Privacy Policy.
              </Text>
            </View>
          )}
          {sheetMode === "email" && (
            <View className="gap-4">
                  <Text className="text-sm leading-5 mb-4 text-muted">
                    Update your email address. Your password is required to
                    confirm this change.
                  </Text>
                  <Field
                    maxLength={254}
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value);
                      setError({ name: "", msg: "" });
                    }}
                    placeholder="Enter email address"
                    keyboardType="email-address"
                    error={error.name === "email" ? error.msg : undefined}
                  />
                  <Field
                    maxLength={64}
                    value={passwordEmail}
                    onChangeText={(value) => {
                      setPasswordEmail(value);
                      setError({ name: "", msg: "" });
                    }}
                    placeholder="Current password"
                    keyboardType="visible-password"
                    secureTextEntry
                    error={
                      error.name === "passwordEmail" ? error.msg : undefined
                    }
                  />
                  <Button disabled={busy} label="Request email change" onPress={updateEmailAddress} />
                  <Text className="text-center text-[11px] leading-4.5 text-muted">
                    By using this, you agree to NPay&apos;s Terms &amp;
                    Conditions and Privacy Policy.
                  </Text>
            </View>
          )}
          {sheetMode === "password" && (
            <View className="gap-4">
              {passwordChangeStep === "oldPassword" && (
                <>
                  <Text className="text-sm leading-5 mb-4 text-muted">
                    Enter your current password to continue.
                  </Text>
                  <Field
                    maxLength={64}
                    value={oldPassword}
                    onChangeText={(value) => {
                      setOldPassword(value);
                      setError({
                        name: "",
                        msg: "",
                      });
                    }}
                    placeholder="Current password"
                    keyboardType="visible-password"
                    secureTextEntry
                    error={error.name === "oldPassword" ? error.msg : undefined}
                  />
                  <Button disabled={busy} label="Submit" onPress={() => setPasswordChangeStep("newPassword")} />
                  <Text className="text-center text-[11px] leading-4.5 text-muted">
                    By using this, you agree to NPay&apos;s Terms &amp; Conditions and
                    Privacy Policy.
                  </Text>
                </>
              )}
              {passwordChangeStep === "newPassword" && (
                <>
                  <Text className="text-sm leading-5 mb-4 text-muted">
                    To update your current password. Please enter new strong password
                    twice.
                  </Text>
                  <Field
                    maxLength={100}
                    value={newPassword}
                    onChangeText={(value) => {
                      setNewPassword(value);
                      setError({
                        name: "",
                        msg: "",
                      });
                    }}
                    placeholder="New Password"
                    keyboardType="visible-password"
                    secureTextEntry
                    error={error.name === "newPassword" ? error.msg : undefined}
                  />
                  <Field
                    maxLength={100}
                    value={confirmPassword}
                    onChangeText={(value) => {
                      setConfirmPassword(value);
                      setError({
                        name: "",
                        msg: "",
                      });
                    }}
                    placeholder="Confirm Password"
                    keyboardType="visible-password"
                    secureTextEntry
                    error={error.name === "confirmPassword" ? error.msg : undefined}
                  />
                  <Button disabled={busy} label="Change Password" onPress={changePassword} />
                  <Text className="text-center text-[11px] leading-4.5 text-muted">
                    By using this, you agree to NPay&apos;s Terms &amp; Conditions and
                    Privacy Policy.
                  </Text>
                </>
              )}
            </View>
          )}
        </CustomBottomSheet>
      )}
    </>
  );
}
