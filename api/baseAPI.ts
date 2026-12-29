import { create, isAxiosError, type InternalAxiosRequestConfig } from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

const host = Constants.expoConfig?.hostUri?.split(":")[0];
const developmentHost =
  host || (Platform.OS === "android" ? "10.0.2.2" : "localhost");
const baseURL =
  process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__ ? `http://${developmentHost}:3000/api/retailer` : "");

export const TOKEN_KEY = "npay.retailer.jwt";

export type Envelope<T = unknown> = {
  success: boolean;
  message?: string;
  msg?: string;
  data: T;
  encrypted_email?: string;
};

export const api = create({
  baseURL,
  timeout: 20000,
  withCredentials: Platform.OS === "web",
  allowAbsoluteUrls: false,
});

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public requestConfig?: InternalAxiosRequestConfig,
  ) {
    super(message);
  }
}

export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export function isExpiredSession(error: unknown): error is ApiError {
  return (
    error instanceof ApiError &&
    error.status === 401 &&
    (error.message === "Authentication required." ||
      error.message === "Invalid or expired token." ||
      error.message === "Your session has expired. Please log in again.")
  );
}

api.interceptors.request.use(
  (request) => {
    if (!request.baseURL) {
      throw new ApiError(0, "The API address is not configured.");
    }
    return request;
  },
  (error: unknown) => {
    throw error;
  },
  { synchronous: true },
);

api.interceptors.response.use(
  (response) => {
    const body = response.data as Envelope | undefined;
    if (body?.success === true) return response;
    throw new ApiError(
      response.status,
      body?.message || body?.msg || "The server returned an invalid response.",
    );
  },
  (error: unknown) => {
    if (isAxiosError<Envelope>(error)) {
      if (!error.response) {
        throw new ApiError(
          0,
          "Cannot reach the server. Check your connection and API address.",
        );
      }
      const { data, status } = error.response;
      throw new ApiError(
        status,
        data?.message || data?.msg || "Request failed. Please try again.",
        error.config,
      );
    }
    throw error;
  },
);
