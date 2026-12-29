import { colors } from "@/constants/colors";
import * as SecureStore from "expo-secure-store";
import { api, errorMessage, TOKEN_KEY, type Envelope } from "../../api/baseAPI";
import type { Account } from "../../data/api-types";
import { useAuth } from "../../context/AuthContext";
import { MaterialIcons } from "@react-native-vector-icons/material-icons/static";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Button, Field, Page } from "../../components/ui";

export default function LoginScreen() {
  const router = useRouter();
  const { startSession } = useAuth();

  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState({
    name: "",
    msg: "",
  });

  const submitting = useRef(false);

  // Verify the session before storing the token and opening protected screens.
  async function signIn() {
    if (submitting.current) return;
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError({
        name: "phone",
        msg: "Enter a valid 10-digit Indian mobile number.",
      });
      return;
    }
    if (!password) {
      setError({ name: "password", msg: "Enter your password." });
      return;
    }

    submitting.current = true;
    setBusy(true);
    setError({ name: "", msg: "" });
    try {
      const isNative = Platform.OS !== "web";
      const response = await api.post<Envelope<{ token?: string }>>("/login", {
        phone,
        password,
        ...(isNative && { session_transport: "bearer" }),
      });
      const token = response.data.data.token;
      if (isNative && !token) {
        throw new Error("The server did not return a mobile session token.");
      }

      const profile = await api.get<Envelope<Account>>("/profile", {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
      startSession(profile.data.data, token);
    } catch (error) {
      setError({ name: "api", msg: errorMessage(error) });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <Page walletBar={false}>
        <View
          accessibilityLabel="NPay mobile recharge and wallet illustration"
          className="relative h-43.5 items-center justify-center overflow-hidden rounded-[30px] bg-green-light"
        >
          <View className="absolute -right-7 -top-12 h-36 w-36 rounded-full bg-[#D8E5FF]" />
          <View className="absolute -bottom-16 -left-7 h-36 w-36 rounded-full bg-[#D8E5FF]" />
          <View className="absolute left-[22%] top-5 h-2.5 w-2.5 rounded-full bg-[#8CB1FF]" />
          <View className="absolute right-[23%] bottom-7 h-2 w-2 rounded-full bg-[#8CB1FF]" />

          <View className="h-33 w-22.5 items-center rounded-3xl border-4 border-white bg-green p-2.5 shadow-lg">
            <View className="mb-3 h-1 w-7 rounded-full bg-white/70" />
            <View className="h-10 w-10 items-center justify-center rounded-[14px] bg-white">
              <MaterialIcons
                name="phone-android"
                size={25}
                color={colors.primary}
              />
            </View>
            <View className="mt-2.5 h-1.5 w-12 rounded-full bg-white/80" />
            <View className="mt-1.5 h-1.5 w-8 rounded-full bg-white/50" />
            <View className="absolute -right-5 bottom-3 h-10 w-10 items-center justify-center rounded-full border-[3px] border-green-light bg-white">
              <MaterialIcons name="bolt" size={20} color="#E6A52E" />
            </View>
          </View>

          <View className="absolute left-[23%] top-9 h-10 w-10 items-center justify-center rounded-[14px] border-2 border-green-light bg-white shadow-sm">
            <MaterialIcons
              name="verified-user"
              size={21}
              color={colors.success}
            />
          </View>
          <View className="absolute right-[21%] top-9 h-9 w-9 items-center justify-center rounded-full bg-white/90">
            <MaterialIcons name="flash-on" size={19} color={colors.primary} />
          </View>
        </View>

        <View className="gap-2 relative">
          <Text className="text-sm text-center font-extrabold tracking-[1px] text-green">
            WELCOME BACK
          </Text>
          <Text className="text-center text-[30px] font-extrabold tracking-[-0.7px] text-ink">
            Good to see you again.
          </Text>
          <Text className="text-center text-[15px] leading-5.5 text-muted">
            Sign in to pick up right where you left off.
          </Text>
        </View>
        <View className="gap-4">
          <Field
            maxLength={10}
            value={phone}
            onChangeText={(value) => {
              setPhone(value.replace(/\D/g, "").slice(0, 10));
              if (error.name === "phone") setError({ name: "", msg: "" });
            }}
            placeholder="Mobile number"
            keyboardType="phone-pad"
            error={error.name === "phone" ? error.msg : undefined}
          />
          <Field
            maxLength={72}
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              if (error.name === "password") setError({ name: "", msg: "" });
            }}
            keyboardType="visible-password"
            placeholder="Password"
            error={error.name === "password" ? error.msg : undefined}
            secureTextEntry
          />
        </View>

        <View className="flex-row gap-2 items-center justify-center">
          <Text className="text-md text-muted">
            Don&apos;t remember your password?
          </Text>
          <Pressable onPress={() => router.push("/(auth)/resetPassword")}>
            <Text className="text-md font-medium text-green ">Reset it</Text>
          </Pressable>
        </View>

        {error.name === "api" ? (
          <Text className="text-sm text-danger">{error.msg}</Text>
        ) : null}
        <Button
          label={busy ? "Please wait…" : "Sign in"}
          disabled={busy}
          onPress={signIn}
        />
        <Text className="text-center text-[11px] leading-4.5 text-muted">
          By signing in, you agree to NPay&apos;s Terms &amp; Conditions and
          Privacy Policy.
        </Text>
      </Page>
    </>
  );
}
