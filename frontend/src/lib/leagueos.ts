/**
 * Cliente REST para consumir el motor productivo LeagueOS (Eje 3: Torneos)
 * enviando el header X-Tenant-ID correspondiente al tenant de Infierno Dome.
 */

const LEAGUEOS_API_URL = process.env.NEXT_PUBLIC_LEAGUEOS_API_URL ?? "";
const LEAGUEOS_TENANT_ID = process.env.NEXT_PUBLIC_LEAGUEOS_TENANT_ID ?? "";

export interface LeagueStanding {
  teamId: string;
  teamName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalDifference: number;
  points: number;
}

export async function fetchLeaguePublic<T>(path: string): Promise<T | null> {
  if (!LEAGUEOS_API_URL || !LEAGUEOS_TENANT_ID) {
    return null;
  }

  const res = await fetch(`${LEAGUEOS_API_URL}${path}`, {
    headers: {
      "X-Tenant-ID": LEAGUEOS_TENANT_ID,
    },
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    return null;
  }

  return (await res.json()) as T;
}
