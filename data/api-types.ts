export type Account = {
  id: string;
  name: string;
  business_name: string;
  phone: string;
  email: string;
  pan?: string;
  aadhaar?: string;
  is_phone_verified: boolean;
  is_email_verified: boolean;
};
export type ApiTransaction = {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  created_at: string;
  status: "Successful" | "Pending" | "Failed";
  category: "recharge" | "wallet" | "google-play";
  service: "prepaid" | "dth" | "google-play" | "wallet";
  redemption_code?: string | null;
  provider_message?: string;
  recipient?: string | null;
  plan_snapshot?: { data_allowance?: string; validity?: string; name?: string };
};
export type RechargeRequest = {
  service: "prepaid" | "dth" | "google-play";
  amount: string;
  operator: string;
  circle?: string;
  recipient?: string;
  email?: string;
};

export type ApiOperator = { id:string; code:string; name:string; service:string; account_digits:number; min_amount:string; max_amount:string };
export type ApiCircle = { id:string; code:string; name:string };
export type ApiPlan = { id:string; code:string; name:string; amount:string; category:string; data_allowance:string | null; validity:string | null; description:string | null; tag:string | null };
