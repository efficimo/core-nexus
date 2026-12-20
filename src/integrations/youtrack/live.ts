import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { youtrackSubscribe } from "./client";
import { youtrackUrl } from "./store";

/**
 * A board's live events, the way YouTrack's own UI gets them:
 * 1. POST /api/agiles/{id}/sprints/current/sseSubscription gives a ticket
 *    (Bearer token; the only write Core Nexus makes, it changes no issue);
 * 2. an EventSource on /api/eventSourceBus?ticket=…: an EventSource cannot
 *    send an Authorization header, the short-lived ticket stands for it.
 * Any sprint event (a card moved, added, removed, reordered, a swimlane
 * changed) calls `onChange`; the board is then fetched again, rather than
 * patched event by event. The ticket is renewed when the stream drops or the
 * pings stop.
 */

export type LiveStatus = "off" | "connecting" | "live";

const ticketSchema = z.object({ ticket: z.string() });

/** No message (YouTrack pings about every 30 s) for this long: the stream is dead. */
export const PING_OVERDUE_MS = 90_000;
const RETRY_MIN_MS = 5_000;
const RETRY_MAX_MS = 60_000;
/** Events come in bursts (a move is a hide and an update): one reload per burst. */
const DEBOUNCE_MS = 400;

/** The board events that change what the board shows. */
export function isBoardEvent(eventType: string | undefined): boolean {
  return !!eventType && eventType.startsWith("sprint");
}

/** The eventType of one stream message, or undefined. */
export function eventTypeOf(data: string): string | undefined {
  try {
    const v: unknown = JSON.parse(data);
    return v && typeof v === "object" && "eventType" in v && typeof v.eventType === "string"
      ? v.eventType
      : undefined;
  } catch {
    return undefined;
  }
}

export function eventSourceUrl(base: string, ticket: string): string {
  const q = new URLSearchParams({ ticket, fields: "eventType", omitEventNames: "true" });
  return `${base}/api/eventSourceBus?${q}`;
}

/** Live events of `agileId` while `enabled`; the status for the page. */
export function useBoardLive(
  agileId: string | undefined,
  enabled: boolean,
  onChange: () => void,
): LiveStatus {
  const [status, setStatus] = useState<LiveStatus>("off");
  const changed = useRef(onChange);
  changed.current = onChange;

  useEffect(() => {
    if (!agileId || !enabled || typeof EventSource === "undefined") {
      setStatus("off");
      return;
    }
    let stopped = false;
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let watchdog: ReturnType<typeof setInterval> | undefined;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let lastMessage = Date.now();
    let delay = RETRY_MIN_MS;

    const close = () => {
      source?.close();
      source = null;
      clearInterval(watchdog);
    };
    const reconnect = () => {
      close();
      if (stopped) return;
      setStatus("connecting");
      retry = setTimeout(connect, delay);
      delay = Math.min(delay * 2, RETRY_MAX_MS);
    };
    const connect = async () => {
      setStatus("connecting");
      try {
        const { ticket } = await youtrackSubscribe(
          `agiles/${encodeURIComponent(agileId)}/sprints/current/sseSubscription`,
          ticketSchema,
          {},
        );
        if (stopped) return;
        source = new EventSource(eventSourceUrl(youtrackUrl(), ticket));
        lastMessage = Date.now();
        source.onopen = () => {
          delay = RETRY_MIN_MS;
          lastMessage = Date.now();
          setStatus("live");
        };
        source.onmessage = (e: MessageEvent<string>) => {
          lastMessage = Date.now();
          if (!isBoardEvent(eventTypeOf(e.data))) return;
          clearTimeout(debounce);
          debounce = setTimeout(() => changed.current(), DEBOUNCE_MS);
        };
        // The ticket may have expired: a new subscription, not the browser's retry.
        source.onerror = reconnect;
        watchdog = setInterval(() => {
          if (Date.now() - lastMessage > PING_OVERDUE_MS) reconnect();
        }, 15_000);
      } catch {
        reconnect();
      }
    };

    void connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearTimeout(debounce);
      close();
      setStatus("off");
    };
  }, [agileId, enabled]);

  return status;
}
