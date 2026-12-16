import type { BirthProfile, ReadingPreferences } from "@/lib/astrologyTypes";
import type { PlanetId } from "@/lib/zodiac";
import type { ChartContext } from "@/components/ui/chartPresentation";
import type { ReadingPayload } from "@/components/ui/types";

export type LaunchView = "solar" | "chart" | "reading" | "zeus";

export type AppLaunchParams = {
  view?: LaunchView;
  date?: string;
  planet?: PlanetId;
  flat?: boolean;
  mode?: "today" | "full";
  focus?: ReadingPreferences["focus"];
  capacity?: ReadingPreferences["capacity"];
  handoff?: string;
};

export type ClaimedHandoffResponse = {
  view: LaunchView;
  date?: string;
  planet?: PlanetId;
  flat?: boolean;
  mode?: "today" | "full";
  preferences?: ReadingPreferences;
  name?: string;
  profileId?: string;
  birthProfile?: BirthProfile;
  context?: ChartContext | null;
  reading?: ReadingPayload;
};

const VALID_VIEWS = new Set<LaunchView>(["solar", "chart", "reading", "zeus"]);
const VALID_PLANETS = new Set<PlanetId>(["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"]);
const VALID_MODES = new Set<"today" | "full">(["today", "full"]);
const VALID_FOCUSES = new Set<NonNullable<ReadingPreferences["focus"]>>(["connection", "work", "rest", "inner"]);
const VALID_CAPACITIES = new Set<NonNullable<ReadingPreferences["capacity"]>>(["low", "steady", "full"]);

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function validDate(value: string | undefined): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const d = new Date(`${value}T12:00:00Z`);
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== value) return undefined;
  return value >= "1900-01-01" && value <= "2100-12-31" ? value : undefined;
}

/** Whitelist-only query parser; strips unrecognized or birth-PII parameters. */
export function parseAppLaunchParams(
  searchParams?: Record<string, string | string[] | undefined>,
  fallbackDate?: string,
): AppLaunchParams {
  if (!searchParams) return fallbackDate ? { date: validDate(fallbackDate) } : {};
  const rawView = firstParam(searchParams.view);
  const view = rawView && VALID_VIEWS.has(rawView as LaunchView) ? (rawView as LaunchView) : undefined;
  const date = validDate(firstParam(searchParams.date)) ?? validDate(fallbackDate);
  const rawPlanet = firstParam(searchParams.planet)?.toLowerCase();
  const planet = rawPlanet && VALID_PLANETS.has(rawPlanet as PlanetId) ? (rawPlanet as PlanetId) : undefined;
  const rawFlat = firstParam(searchParams.flat);
  const flat = rawFlat === "1" || rawFlat === "true" ? true : rawFlat === "0" || rawFlat === "false" ? false : undefined;
  const rawMode = firstParam(searchParams.mode);
  const mode = rawMode && VALID_MODES.has(rawMode as "today" | "full") ? (rawMode as "today" | "full") : undefined;
  const rawFocus = firstParam(searchParams.focus);
  const focus = rawFocus && VALID_FOCUSES.has(rawFocus as NonNullable<ReadingPreferences["focus"]>)
    ? (rawFocus as NonNullable<ReadingPreferences["focus"]>) : undefined;
  const rawCapacity = firstParam(searchParams.capacity);
  const capacity = rawCapacity && VALID_CAPACITIES.has(rawCapacity as NonNullable<ReadingPreferences["capacity"]>)
    ? (rawCapacity as NonNullable<ReadingPreferences["capacity"]>) : undefined;
  const rawHandoff = firstParam(searchParams.handoff);
  const handoff = rawHandoff && /^[a-f0-9]{64}$/.test(rawHandoff) ? rawHandoff : undefined;

  return {
    ...(view ? { view } : {}),
    ...(date ? { date } : {}),
    ...(planet ? { planet } : {}),
    ...(flat !== undefined ? { flat } : {}),
    ...(mode ? { mode } : {}),
    ...(focus ? { focus } : {}),
    ...(capacity ? { capacity } : {}),
    ...(handoff ? { handoff } : {}),
  };
}

const inFlightClaims = new Map<string, Promise<ClaimedHandoffResponse>>();

export function claimHandoffOnce(token: string): Promise<ClaimedHandoffResponse> {
  const existing = inFlightClaims.get(token);
  if (existing) return existing;
  const promise = fetch("/api/handoff/claim", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  }).then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(typeof data?.error === "string" ? data.error : "This handoff link has expired or has already been opened.");
    }
    return data as ClaimedHandoffResponse;
  });
  inFlightClaims.set(token, promise);
  return promise;
}

export function clearClaimCacheForTests() {
  inFlightClaims.clear();
}
