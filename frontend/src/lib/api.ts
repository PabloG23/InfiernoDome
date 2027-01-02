export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8081";

export type UserRole = "ADMIN" | "COACH" | "MEMBER" | "PARENT";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phoneWhatsapp?: string | null;
  qrMemberCode: string;
  trialClassUsed: boolean;
  roles: UserRole[];
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface DisciplineDTO {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  active?: boolean;
}

export interface TemplateDTO {
  id: string;
  disciplineId: string;
  disciplineName: string;
  dayOfWeek: number;
  startTime: string;
  durationMinutes: number;
  zone: string;
  defaultCapacity: number;
  active: boolean;
}

export interface SessionDTO {
  id: string;
  seriesId: string | null;
  disciplineId: string;
  sessionDate: string;
  startAt: string;
  durationMinutes: number;
  zone: string;
  maxCapacity: number;
  bookedCount: number;
  spotsLeft: number;
  status: "SCHEDULED" | "CANCELLED" | "COMPLETED";
  disciplineName: string;
  disciplineSlug: string;
  coachName: string;
}

export interface BookingDTO {
  id: string;
  sessionId: string;
  status: "CONFIRMED" | "WAITLIST" | "CANCELLED" | "CHECKED_IN" | "NO_SHOW";
  waitlistPosition: number | null;
  checkedInAt: string | null;
  trial: boolean;
  session: SessionDTO;
}

export interface PlanDTO {
  id: string;
  vertical: "CLASSES" | "ACADEMY";
  disciplineId: string | null;
  name: string;
  description: string | null;
  billingType: string;
  priceMxn: number;
  includedCredits: number | null;
}

export interface SubscriptionDTO {
  id: string;
  planId: string;
  planName: string;
  disciplineId: string | null;
  status: string;
  billingAnchorDay: number;
  autoRenew: boolean;
  currentPeriodStart: string;
  currentPeriodEnd: string;
}

export interface InvoiceDTO {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  concept: string;
  amountMxn: number;
  dueDate: string;
  status: string;
  paymentMethod: string | null;
  paidAt: string | null;
}

export interface CheckoutResponse {
  checkoutUrl: string;
  invoiceId: string;
  mode: string;
}

export interface ExpiringSubscriptionDTO {
  subscriptionId: string;
  userId: string;
  fullName: string;
  email: string;
  phoneWhatsapp: string | null;
  planName: string;
  priceMxn: number;
  billingAnchorDay: number;
  currentPeriodEnd: string;
  daysUntilDue: number;
  autoRenew: boolean;
}

export interface RosterItemDTO {
  bookingId: string;
  userId: string;
  fullName: string;
  email: string;
  qrMemberCode: string;
  status: "CONFIRMED" | "WAITLIST" | "CANCELLED" | "CHECKED_IN" | "NO_SHOW";
  waitlistPosition: number | null;
  checkedInAt: string | null;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const authHeaders: Record<string, string> = {};
  if (token) {
    authHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
      ...(headers as Record<string, string> | undefined),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || "Ocurrió un problema al procesar tu solicitud. Intenta nuevamente.");
  }
  return data as T;
}
