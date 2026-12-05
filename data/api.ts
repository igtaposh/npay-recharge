import Constants from "expo-constants";
import { Platform } from "react-native";
import { createApiClient } from "./api-client";

const host = Constants.expoConfig?.hostUri?.split(":")[0];
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__
    ? `http://${host || (Platform.OS === "android" ? "10.0.2.2" : "localhost")}:3000/api/retailer`
    : "");
export const api = createApiClient(API_URL);
export const newRequestKey = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
export const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
