"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type TurnstileApi = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId?: string): void;
  remove(widgetId?: string): void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "0x4AAAAAAGtJpC1yNTMPm0eq";
export const HUMAN_CHECK_FAILED =
  "We couldn’t confirm you’re human. Please try again.";
export const HUMAN_CHECK_PENDING = "Please complete the human check first.";

let loader: Promise<void> | null = null;

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!loader) {
    loader = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        loader = null;
        script.remove();
        reject(new Error("Human check unavailable"));
      };
      document.head.appendChild(script);
    });
  }
  return loader;
}

/**
 * Explicitly rendered, single-use human check. Call reset() after every
 * request so the next attempt receives a fresh token. Change `slot` when the
 * container moves to a different view so the widget is rendered again.
 */
export function useTurnstile(action: string, active = true, slot = "") {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);
  const [token, setToken] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    loadTurnstile()
      .then(() => {
        if (
          cancelled ||
          !containerRef.current ||
          !window.turnstile ||
          widgetId.current
        )
          return;
        widgetId.current = window.turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          theme: "dark",
          "response-field": false,
          callback: (value: string) => {
            setToken(value);
            setFailed(false);
          },
          "expired-callback": () => setToken(""),
          "error-callback": () => {
            setToken("");
            setFailed(true);
          },
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile)
        window.turnstile.remove(widgetId.current);
      widgetId.current = null;
      setToken("");
    };
  }, [action, active, slot]);

  const reset = useCallback(() => {
    setToken("");
    if (widgetId.current && window.turnstile)
      window.turnstile.reset(widgetId.current);
  }, []);

  return { containerRef, token, failed, reset };
}
