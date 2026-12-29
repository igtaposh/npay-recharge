import { colors } from "@/constants/colors";
import { api, errorMessage, type Envelope } from "../../api/baseAPI";
import { MaterialIcons } from "@react-native-vector-icons/material-icons/static";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { SuccessDialog } from "../../components/success-dialog";
import { Button, Field, Page } from "../../components/ui";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [busy, setBusy] = useState(false);
  const [proof, setProof] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"sent-otp" | "verify-otp" | "new-password">("sent-otp");
  const [popup, setPopup] = useState({
    visible: false,
    title: "",
    message: "",
    buttonLabel: "Continue",
  });
  const [error, setError] = useState({
    name: "",
    msg: "",
  });

  // The server returns a reset proof after verifying the one-time code.
  async function sendResetCode() {
    if (busy) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError({ name: "email", msg: "Enter a valid email address." });
      return;
    }
    setBusy(true);
    setError({ name: "", msg: "" });
    try {
      await api.post("/forgot-password", { email: email.trim() });
      setStep("verify-otp");
    } catch (error) {
      setError({ name: "api", msg: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  async function verifyResetCode() {
    if (busy) return;
    if (!/^[0-9]{6}$/.test(otp)) {
      setError({ name: "otp", msg: "Enter 6 digits." });
      return;
    }
    setBusy(true);
    setError({ name: "", msg: "" });
    try {
      const response = await api.post<Envelope>("/verify-reset-otp", { email: email.trim(), otp });
      const resetProof = response.data.encrypted_email;
      if (!resetProof) throw new Error("The server did not return password reset confirmation.");
      setProof(resetProof);
      setStep("new-password");
    } catch (error) {
      setError({ name: "api", msg: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (busy) return;
    if (password.length < 8) {
      setError({ name: "password", msg: "Use at least 8 characters." });
      return;
    }
    if (password !== confirmPassword) {
      setError({ name: "confirmPassword", msg: "Passwords do not match." });
      return;
    }
    setBusy(true);
    setError({ name: "", msg: "" });
    try {
      await api.post("/reset-password", { encrypted_email: proof, password_hash: password });
      setPopup({
        visible: true,
        title: "Password updated",
        message: "Please sign in with your new password.",
        buttonLabel: "Sign in",
      });
    } catch (error) {
      setError({ name: "api", msg: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page walletBar={false}>
      <View
        accessibilityLabel="NPay password security illustration"
        className="relative h-43.5 items-center justify-center overflow-hidden rounded-[30px] bg-[#EEF5FF]"
      >
        <View className="absolute -right-7 -top-12 h-36 w-36 rounded-full bg-[#DCEBFF]" />
        <View className="absolute -bottom-16 -left-7 h-36 w-36 rounded-full bg-[#DCEBFF]" />
        <View className="absolute left-[20%] top-5 h-2.5 w-2.5 rounded-full bg-[#9CC0FF]" />
        <View className="absolute right-[18%] bottom-8 h-2 w-2 rounded-full bg-[#9CC0FF]" />

        <View className="relative h-[136px] w-[100px] items-center rounded-[26px] border-[4px] border-white bg-[#0550DD] p-2.5 shadow-lg">
          <View className="mb-3 h-1 w-7 rounded-full bg-white/70" />
          <View className="h-11 w-11 items-center justify-center rounded-[16px] bg-white">
            <MaterialIcons name="lock" size={26} color={colors.primary} />
          </View>
          <View className="mt-3 h-1.5 w-12 rounded-full bg-white/80" />
          <View className="mt-1.5 h-1.5 w-9 rounded-full bg-white/50" />
          <View className="absolute -right-5 bottom-3 h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#EEF5FF] bg-white">
            <MaterialIcons name="check" size={18} color={colors.success} />
          </View>
        </View>

        <View className="absolute left-[18%] top-9 h-10 w-10 items-center justify-center rounded-[14px] border-2 border-[#EEF5FF] bg-white shadow-sm">
          <MaterialIcons name="security" size={20} color={colors.success} />
        </View>
        <View className="absolute right-[19%] top-9 h-9 w-9 items-center justify-center rounded-full bg-white/90">
          <MaterialIcons name="vpn-key" size={18} color={colors.primary} />
        </View>
      </View>

      <View className="gap-2">
        <Text className="text-sm text-center font-extrabold tracking-[1px] text-green">
          SECURE ACCESS
        </Text>
        <Text className="text-center text-[30px] font-extrabold tracking-[-0.7px] text-ink">
          Reset your password
        </Text>
        <Text className="text-center text-[15px] leading-5.5 text-muted">
          Create a new secure password to continue your NPay account.
        </Text>
      </View>

      <View className="gap-4">
        {error.name === "api" ? <Text className="text-sm text-danger">{error.msg}</Text> : null}
        {busy ? <Text className="text-sm text-muted">Please wait…</Text> : null}
        {step === "sent-otp" && (
          <>
            <Field
              maxLength={255}
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (error.name === "email") setError({ name: "", msg: "" });
              }}
              placeholder="Email address"
              keyboardType="email-address"
              error={error.name === "email" ? error.msg : undefined}
            />
            <Button label="Send OTP" disabled={busy} onPress={sendResetCode} />
          </>
        )}
        {step === "verify-otp" && (
          <>
            <Field
              maxLength={6}
              value={otp}
              onChangeText={(value) => {
                setOtp(value.replace(/\D/g, "").slice(0, 6));
                if (error.name === "otp") setError({ name: "", msg: "" });
              }}
              keyboardType="numeric"
              placeholder="Enter OTP"
              error={error.name === "otp" ? error.msg : undefined}
            />
            <Button label="Verify OTP" disabled={busy} onPress={verifyResetCode} />
          </>
        )}
        {step === "new-password" && (
          <>
            <Field
              maxLength={72}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (error.name === "password" || error.name === "confirmPassword") {
                  setError({ name: "", msg: "" });
                }
              }}
              keyboardType="visible-password"
              placeholder="New password"
              error={error.name === "password" ? error.msg : undefined}
              secureTextEntry
            />
            <Field
              maxLength={72}
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                if (error.name === "confirmPassword" || error.name === "password") {
                  setError({ name: "", msg: "" });
                }
              }}
              keyboardType="visible-password"
              placeholder="Confirm password"
              error={error.name === "confirmPassword" ? error.msg : undefined}
              secureTextEntry
            />
            <Button label="Change Password" disabled={busy} onPress={resetPassword} />
          </>
        )}
      </View>

      <Text className="text-center text-[11px] leading-4.5 text-muted">
        By using this, you agree to NPay&apos;s Terms &amp; Conditions and
        Privacy Policy.
      </Text>

      <SuccessDialog
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        buttonLabel={popup.buttonLabel}
        onClose={() => {
          setPopup((current) => ({ ...current, visible: false }));
          if (popup.buttonLabel === "Sign in") {
            router.replace("/(auth)/login");
          }
        }}
      />
    </Page>
  );
}
