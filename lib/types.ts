export type EstimateStatus = "draft" | "sent" | "accepted" | "rejected";

export interface Profile {
  id: string;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  created_at: string;
}

export interface Estimate {
  id: string;
  user_id: string;
  project_name: string;
  client_name: string | null;
  client_email: string | null;
  client_phone: string | null;
  client_address: string | null;
  status: EstimateStatus;
  plan_urls: string[];
  terms: string | null;
  share_token: string;
  created_at: string;
  updated_at: string;
}

export interface LineItem {
  id: string;
  estimate_id: string;
  trade: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  sort_order: number;
}
