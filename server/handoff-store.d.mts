import type { AstrologyContext, BirthProfile, ReadingPreferences } from '../src/lib/astrologyTypes';
import type { ReadingPayload } from '../src/components/ui/types';

export type HandoffPayload = {
  view: 'solar' | 'chart' | 'reading' | 'zeus';
  date?: string;
  planet?: string;
  flat?: boolean;
  mode?: 'today' | 'full';
  preferences?: ReadingPreferences;
  name?: string;
  birthProfile?: BirthProfile;
  context?: AstrologyContext | null;
  reading?: ReadingPayload;
};

export function createHandoff(payload: HandoffPayload, now?: number): { token: string; expiresAt: string };
export function claimHandoff(token: string, now?: number): HandoffPayload | null;
export function clearHandoffsForTests(): void;
