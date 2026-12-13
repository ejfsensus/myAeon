type HeaderSource = Headers | Record<string, string | string[] | undefined>;
export const HUMAN_CHECK_FAILED: string;
export function verifyTurnstile(token: unknown, expectedAction: string, remoteIp?: string): Promise<boolean>;
export function verifyRequestTurnstile(headers: HeaderSource, expectedAction: string): Promise<boolean>;
export function issueHumanPass(now?: number): string;
export function hasHumanPass(headers: HeaderSource, now?: number): boolean;
