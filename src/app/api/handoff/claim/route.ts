import { NextResponse } from "next/server";
import { z } from "zod";
import { sameRequestOrigin } from "@/lib/serverRequest";
import { privateHeaders, readPrivateJson, requestFailure } from "@/lib/readingRequest";
import { ReadingGenerationError } from "@/lib/readingGeneration";
import { claimHandoff } from "../../../../../server/handoff-store.mjs";
import { astrology, contextMetadata } from "../../../../../server/astrology.mjs";
import { requestIdentity } from "../../../../../server/astrology-quota.mjs";
import {
  authorizeReadingAudio,
  buildSpokenScriptFromReading,
} from "../../../../../server/reading-audio.mjs";
import { issueHumanPass } from "../../../../../server/human-check.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const InputSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
}).strict();

export async function POST(req: Request) {
  let cookie: string | null = null;
  if (!sameRequestOrigin(req)) {
    return NextResponse.json({ error: "Request not allowed." }, { status: 403, headers: privateHeaders() });
  }
  try {
    const { token } = InputSchema.parse(await readPrivateJson(req, 1024));
    const payload = claimHandoff(token);
    if (!payload) {
      throw new ReadingGenerationError("This handoff link has expired or has already been opened.", 410);
    }

    let profileId: string | undefined;
    let context = payload.context ?? null;
    let reading = payload.reading ? structuredClone(payload.reading) : undefined;

    if (reading && !reading.audioScript) {
      const script = buildSpokenScriptFromReading(reading);
      const auth = script.length >= 80 ? authorizeReadingAudio(script) : undefined;
      if (auth) {
        reading.audioScript = script;
        reading.audioAuthorization = auth;
      }
    }

    if (payload.birthProfile) {
      const user = requestIdentity(req);
      cookie = user.cookie;
      const imported = astrology.importHandoff(user.id, payload.birthProfile, context);
      profileId = imported.profileId;
      context = imported.context;
      if (reading) {
        reading.meta = {
          ...reading.meta,
          profileId,
          ...(context ? { astrology: contextMetadata(context) } : {}),
        };
      }
    }

    const reply = NextResponse.json(
      {
        view: payload.view,
        ...(payload.date ? { date: payload.date } : {}),
        ...(payload.planet ? { planet: payload.planet } : {}),
        ...(payload.flat !== undefined ? { flat: payload.flat } : {}),
        ...(payload.mode ? { mode: payload.mode } : {}),
        ...(payload.preferences ? { preferences: payload.preferences } : {}),
        ...(payload.name ? { name: payload.name } : {}),
        ...(profileId ? { profileId } : {}),
        ...(payload.birthProfile ? { birthProfile: payload.birthProfile } : {}),
        ...(context ? { context } : {}),
        ...(reading ? { reading } : {}),
      },
      { headers: privateHeaders(cookie) },
    );
    if (reading?.audioAuthorization) {
      reply.headers.append("Set-Cookie", issueHumanPass());
    }
    return reply;
  } catch (error) {
    const failure = requestFailure(error, "Could not open this myAeon link. Please request a fresh one.");
    return NextResponse.json({ error: failure.error }, { status: failure.status, headers: privateHeaders(cookie) });
  }
}
