export const MAX_AUDIO_SCRIPT_CHARS: number;

export interface AudioAuthorization {
  expiresAt: number;
  signature: string;
}

export function cleanSpeechText(text: string): string;
export function splitSpeechText(script: string, limit?: number): string[];
export function resolveVoiceModel(model?: string, voice?: string): string;
export function audioServiceConfigured(env?: NodeJS.ProcessEnv): boolean;
export function authorizeReadingAudio(script: string, env?: NodeJS.ProcessEnv): AudioAuthorization | undefined;
export function verifyReadingAudio(script: string, auth: AudioAuthorization, apiKey: string): boolean;
export function buildSpokenScriptFromReading(reading: {
  greeting: string;
  summary: string;
  affirmation?: string;
  sections?: Array<{ timeframe: string; title: string; body: string }>;
  planetInsights?: Array<{ title: string; body: string; reflection?: string }>;
}): string;
export function pcmToWav(pcm: Buffer, sampleRate?: number): Buffer;
