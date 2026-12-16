import type { Metadata } from "next";
import Home from "../Home";
import { parseAppLaunchParams } from "@/lib/appLaunch";

export const metadata: Metadata = {
  title: { absolute: "Explore your sky · myAeon" },
  description:
    "Open your personal cosmic workspace: readings, birth charts, planetary exploration and conversations with Zeus.",
};
export const dynamic = "force-dynamic";
export default function Page({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const initialDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const initialLaunch = parseAppLaunchParams(searchParams, initialDate);
  return <Home initialDate={initialLaunch.date ?? initialDate} initialLaunch={initialLaunch} />;
}
