export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8081";

export type UserRole = "ADMIN" | "COACH" | "MEMBER" | "PARENT";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phoneWhatsapp?: string | null;
  qrMemberCode: string;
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
  intensityLevel: string;
}

export interface SessionDTO {
  id: string;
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
  intensityLevel: string;
  coachName: string;
}

export interface BookingDTO {
  id: string;
  sessionId: string;
  status: "CONFIRMED" | "WAITLIST" | "CANCELLED" | "CHECKED_IN" | "NO_SHOW";
  waitlistPosition: number | null;
  checkedInAt: string | null;
  session: SessionDTO;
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
    throw new Error(data?.error || `Error de servidor (${res.status})`);
  }
  return data as T;
}
