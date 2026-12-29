import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import { fetch } from "expo/fetch";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://192.168.43.34:5000";

const SESSION_FILENAME = "mybillmate_session.json";

export interface UserProfile {
  user_id: string;
  name: string;
  phone: string;
  preferred_language: "en" | "ta";
  onboarding_completed: boolean;
  created_at?: string;
}

export interface UtilityAccount {
  id: string;
  user_id: string;
  utility_type: "Electricity" | "Water" | "Mobile";
  consumer_number: string;
  created_at?: string;
}

export interface BillRecord {
  id: string;
  account_id: string;
  period: string;
  previous_reading?: number | null;
  current_reading?: number | null;
  units?: number | null;
  amount: number;
  due_date: string;
  status: "Paid" | "Unpaid";
  utility_type?: string;
  consumer_number?: string;
  is_overdue?: boolean;
}

export interface ComplaintDraft {
  id: string;
  user_id: string;
  bill_id?: string | null;
  draft_text: string;
  created_at: string;
  status: string;
  is_draft: boolean;
  disclaimer?: string;
}

export interface MeterCheckRecord {
  id: string;
  account_id: string;
  photo_path: string;
  extracted_reading?: number | null;
  difference?: number | null;
  result: "OK" | "Mismatch" | "Pending";
  created_at: string;
}

export interface VoiceQueryResponse {
  status: string;
  transcription: string;
  detected_language?: string;
  language_confidence?: number;
  service: string;
  intent: string;
  answer: string;
  response_language: string;
  audio_base64: string;
}

export interface VoiceWelcomeResponse {
  text: string;
  language: "en" | "ta";
  audio_base64: string;
}

export interface StoredSession {
  access_token: string;
  refresh_token?: string;
  profile?: UserProfile;
}

let memoryToken: string | null = null;

export function getAccessToken(): string | null {
  return memoryToken;
}

export async function saveSession(session: StoredSession | null): Promise<void> {
  memoryToken = session?.access_token ?? null;
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      if (session) {
        localStorage.setItem(SESSION_FILENAME, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_FILENAME);
      }
      return;
    }
    const file = new File(Paths.document, SESSION_FILENAME);
    if (session) {
      file.write(JSON.stringify(session));
    } else if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore storage persistence errors
  }
}

export async function loadSession(): Promise<StoredSession | null> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(SESSION_FILENAME);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredSession;
      memoryToken = parsed.access_token || null;
      return parsed;
    }
    const file = new File(Paths.document, SESSION_FILENAME);
    if (!file.exists) return null;
    const raw = await file.text();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    memoryToken = parsed.access_token || null;
    return parsed;
  } catch {
    return null;
  }
}

async function requestJson<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    requireAuth?: boolean;
  } = {}
): Promise<T> {
  const { method = "GET", body, requireAuth = true } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  } else if (requireAuth) {
    throw new Error("Authentication required. Please log in.");
  }

  const res = await globalThis.fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && memoryToken) {
      await saveSession(null);
    }
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data as T;
}

// AUTH
export const sendOtp = (
  phone: string,
  name?: string,
  preferred_language: "en" | "ta" = "en"
) =>
  requestJson<{ status: string; phone: string; message: string }>(
    "/auth/send-otp",
    {
      method: "POST",
      body: { phone, name, preferred_language },
      requireAuth: false,
    }
  );

export const verifyOtp = async (
  phone: string,
  token: string,
  name?: string,
  preferred_language: "en" | "ta" = "en"
) => {
  const res = await requestJson<{
    access_token: string;
    refresh_token: string;
    profile: UserProfile;
  }>("/auth/verify-otp", {
    method: "POST",
    body: { phone, token, name, preferred_language },
    requireAuth: false,
  });
  await saveSession({
    access_token: res.access_token,
    refresh_token: res.refresh_token,
    profile: res.profile,
  });
  return res;
};

export const logoutApi = async () => {
  try {
    if (memoryToken) {
      await requestJson("/auth/logout", { method: "POST" });
    }
  } finally {
    await saveSession(null);
  }
};

// USERS
export const getMyProfile = () =>
  requestJson<{ profile: UserProfile }>("/users/me");

export const updateMyProfile = (updates: Partial<UserProfile>) =>
  requestJson<{ profile: UserProfile }>("/users/me", {
    method: "PUT",
    body: updates,
  });

// UTILITY ACCOUNTS
export const listUtilityAccounts = () =>
  requestJson<{ accounts: UtilityAccount[] }>("/accounts");

export const createUtilityAccount = (
  utility_type: "Electricity" | "Water" | "Mobile",
  consumer_number: string
) =>
  requestJson<{ account: UtilityAccount }>("/accounts", {
    method: "POST",
    body: { utility_type, consumer_number },
  });

export const deleteUtilityAccount = (accountId: string) =>
  requestJson<{ status: string }>(`/accounts/${accountId}`, {
    method: "DELETE",
  });

// BILLS
export const createBill = (payload: {
  account_id: string;
  period: string;
  previous_reading?: number | null;
  current_reading?: number | null;
  units?: number | null;
  amount: number;
  due_date: string;
  status?: "Paid" | "Unpaid";
}) =>
  requestJson<{ bill: BillRecord }>("/bills", {
    method: "POST",
    body: payload,
  });

export const getCurrentBill = (utility_type?: string) =>
  requestJson<{ bill: BillRecord | null; has_accounts: boolean }>(
    `/bills/current${utility_type ? `?utility_type=${encodeURIComponent(utility_type)}` : ""}`
  );

export const getOutstandingBills = (utility_type?: string) =>
  requestJson<{
    bills: BillRecord[];
    total_outstanding: number;
    overdue_count: number;
  }>(
    `/bills/outstanding${utility_type ? `?utility_type=${encodeURIComponent(utility_type)}` : ""}`
  );

export const getBillHistory = (utility_type?: string) =>
  requestJson<{ bills: BillRecord[] }>(
    `/bills/history${utility_type ? `?utility_type=${encodeURIComponent(utility_type)}` : ""}`
  );

// COMPLAINTS
export const listComplaints = () =>
  requestJson<{ complaints: ComplaintDraft[] }>("/complaints");

export const createComplaint = (draft_text: string, bill_id?: string | null) =>
  requestJson<{ complaint: ComplaintDraft }>("/complaints", {
    method: "POST",
    body: { draft_text, bill_id: bill_id || null },
  });

export const deleteComplaint = (id: string) =>
  requestJson<{ status: string }>(`/complaints/${id}`, {
    method: "DELETE",
  });

// INSIGHTS
export const getInsightsOverview = () =>
  requestJson<{
    has_data: boolean;
    accounts_count: number;
    bills_count: number;
    unpaid_count: number;
    overdue_count: number;
    total_outstanding: number;
    meter_checks_count: number;
    complaint_drafts_count: number;
  }>("/insights/overview");

export const getElectricityInsights = () =>
  requestJson<{
    has_data: boolean;
    series: Array<{
      period: string;
      units: number;
      amount: number;
      status: string;
    }>;
    latest_bill: BillRecord | null;
    previous_bill: BillRecord | null;
    amount_difference: number | null;
    units_difference: number | null;
    total_outstanding: number;
  }>("/insights/electricity");

export const getWaterTaxInsights = () =>
  requestJson<{
    has_data: boolean;
    bills: BillRecord[];
    latest_bill: BillRecord | null;
    total_outstanding: number;
  }>("/insights/water-tax");

// METER CHECKS
export const getMeterHistory = () =>
  requestJson<{ meter_checks: MeterCheckRecord[] }>("/meter/history");

// VOICE
export const getVoiceWelcome = () =>
  requestJson<VoiceWelcomeResponse>("/voice/welcome", {
    requireAuth: false,
  });

export const askVoiceText = (text: string, language?: "en" | "ta") =>
  requestJson<VoiceQueryResponse>("/voice/query", {
    method: "POST",
    body: { text, language },
    requireAuth: false,
  });

export const askVoiceAudio = async (
  audioUri: string
): Promise<VoiceQueryResponse> => {
  const audioFile = new File(audioUri);
  const headers: Record<string, string> = {
    "Content-Type": "audio/mp4",
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/voice/query`, {
    method: "POST",
    headers,
    body: audioFile,
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.detail || "Voice request failed");
  }
  return result as VoiceQueryResponse;
};
