export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export type Envelope<T> = {
  success: boolean;
  msg?: string;
  message?: string;
  encrypted_email?: string;
  data: T;
};
const routes = {
  GET: /^(?:profile|wallet(?:\/ledger)?|transactions(?:\/[a-f0-9-]+)?|commissions(?:\/history)?|operators|circles|plans|faqs|privacy-policies|company-details|team-contacts|developer-details|profile-update-requests(?:\/[a-f0-9-]+)?)$/i,
  POST: /^(?:login|logout|forgot-password|verify-reset-otp|reset-password|transactions|password|change-email|send-email-otp|verify-email-otp|send-phone-otp|verify-phone-otp|profile-update-requests)$/,
};

export function createApiClient(baseURL: string) {
  const listeners = new Set<() => void>();
  const clear = () => listeners.forEach((listener) => listener());

  const request = async <T>(
    path: string,
    body?: unknown,
    options: { method?: string; public?: boolean } = {},
  ): Promise<Envelope<T>> => {
    if (!baseURL) throw new ApiError(0, "The API address is not configured.");
    const method = options.method || (body === undefined ? "GET" : "POST");
    const [route] = path.split("?");
    if (
      (method !== "GET" && method !== "POST") ||
      !routes[method].test(route)
    ) {
      throw new ApiError(
        0,
        "This feature is currently unavailable through the retailer API.",
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    let response: Response;
    let json: Envelope<T>;
    try {
      response = await fetch(`${baseURL.replace(/\/$/, "")}/${path}`, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: controller.signal,
      });
      try {
        json = await response.json();
      } catch {
        throw new ApiError(
          response.status,
          "The server returned an invalid response.",
        );
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        0,
        "Cannot reach the server. Check your connection and API address.",
      );
    } finally {
      clearTimeout(timer);
    }
    if (!response.ok || !json.success) {
      if (response.status === 401 && !options.public) clear();
      throw new ApiError(
        response.status,
        json.message || json.msg || "Request failed. Please try again.",
      );
    }
    return json;
  };

  return {
    request,
    clear,
    onSignedOut: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
