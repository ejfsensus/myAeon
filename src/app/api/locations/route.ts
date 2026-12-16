import { NextResponse } from "next/server";
import { searchLocations } from "../../../../server/locations.mjs";

export async function GET(req: Request) {
  const query = new URL(req.url).searchParams.get("q") ?? "";
  try {
    const locations = await searchLocations(query);
    return NextResponse.json({ locations });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Place search is unavailable. Try again, or open manual location details below.",
      },
      { status: 503 },
    );
  }
}
