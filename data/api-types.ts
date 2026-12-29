export type Account = {
  id: string;
  name: string;
  business_name: string;
  phone: string;
  email: string;
  pan?: string;
  adhar?: string;
  is_phone_verified: boolean;
  is_email_verified: boolean;
};
export type ApiTransaction = {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  created_at: string;
  status: TransactionStatus;
  category: "recharge" | "wallet" | "google-play";
  service: "prepaid" | "dth" | "google-play" | "wallet";
  redemption_code?: string | null;
  provider_message?: string;
  recipient?: string | null;
  plan_snapshot?: { data_allowance?: string; validity?: string; name?: string };
};
export type ApiOperator = {
  id: string;
  code: string;
  name: string;
  service: string;
  account_digits: number;
  min_amount: string;
  max_amount: string;
};

export type ApiCircle = {
  id: string;
  code: string;
  name: string;
};

export type ApiPlan = {
  id: string;
  code: string;
  name: string;
  amount: string;
  category: string;
  data_allowance: string | null;
  validity: string | null;
  description: string | null;
  tag: string | null;
};

export type Wallet = {
  balance: string;
  updated_at: string;
};

export type TransactionStatus = "Successful" | "Pending" | "Failed";
export type Transaction = Omit<ApiTransaction, "amount" | "created_at"> & {
  amount: number;
  date: string;
};

export type RetailerTransaction = {
  id: string;
  service: "prepaid" | "dth" | "google_play";
  status: "initiated" | "pending" | "success" | "failed" | "refunded";
  amount: string;
  created_at: string;
  order_id: string;
  operator_name?: string;
  prepaid_mobile_number?: string;
  subscriber_id?: string;
  recipient_email?: string;
  google_play_mobile_number?: string;
  redemption_code?: string;
  failure_reason?: string;
};

export function toReceipt(row: RetailerTransaction): ApiTransaction {
  const service = row.service === "google_play" ? "google-play" : row.service;
  const recipient =
    row.prepaid_mobile_number ||
    row.subscriber_id ||
    row.recipient_email ||
    row.google_play_mobile_number;
  let status: TransactionStatus = "Pending";
  if (row.status === "success") status = "Successful";
  if (row.status === "failed" || row.status === "refunded") status = "Failed";
  return {
    ...row,
    service,
    status,
    recipient,
    category: service === "google-play" ? "google-play" : "recharge",
    title:
      row.operator_name ||
      {
        prepaid: "Mobile recharge",
        dth: "DTH recharge",
        "google-play": "Google Play",
      }[service],
    subtitle: recipient || row.order_id,
    provider_message:
      row.failure_reason ||
      (row.status === "refunded" ? "Refunded" : undefined),
  };
}

export function toTransaction(row: ApiTransaction): Transaction {
  return {
    ...row,
    amount: Number(row.amount),
    date: new Date(row.created_at).toLocaleString(),
  };
}
