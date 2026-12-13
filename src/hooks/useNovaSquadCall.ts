import { useCallback, useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import type { CallStatus, NovaCallError, TranscriptEntry } from "@/hooks/useNovaCall";

/**
 * Call hook for Nova v1 (squad) demos such as /demo/novaestate. The squad is
 * built on the server (GET /api/nova/squad) so prompts, today's date and the
 * tool server URL stay current; this hook only starts it and listens.
 * useNovaCall (the NovaDent demo) is separate and unchanged.
 */

export type DemoLanguage = "auto" | "en" | "tr" | "ar";

export type CapturedRequest = {
  id: string;
  kind: "viewing" | "video_call" | "callback";
  name?: string;
  /** ISO start time for meetings. */
  start?: string;
  listingRefs: string[];
  urgent?: boolean;
};

function parseArgs(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  if (typeof raw === "object") return raw as Record<string, unknown>;
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function extractRequests(message: Record<string, unknown>): Omit<CapturedRequest, "id">[] {
  if (message.type !== "tool-calls") return [];
  const list = (message.toolCallList ?? message.toolCalls ?? []) as Record<string, unknown>[];
  const out: Omit<CapturedRequest, "id">[] = [];
  for (const tc of list) {
    const fn = (tc.function ?? tc) as Record<string, unknown>;
    const a = parseArgs(fn.arguments ?? fn.parameters);
    if (!a) continue;
    const refs = Array.isArray(a.listing_refs) ? a.listing_refs.map(String) : [];
    if (fn.name === "book_meeting" && (a.meeting_type === "viewing" || a.meeting_type === "video_call")) {
      out.push({ kind: a.meeting_type, name: a.caller_name ? String(a.caller_name) : undefined, start: String(a.start ?? ""), listingRefs: refs });
    } else if (fn.name === "request_callback") {
      out.push({ kind: "callback", name: a.caller_name ? String(a.caller_name) : undefined, listingRefs: refs, urgent: a.urgent === true });
    }
  }
  return out;
}

/** Same classification as useNovaCall (kept separate so that file stays untouched). */
function classifyError(e: unknown): NovaCallError {
  const err = (e ?? {}) as { type?: unknown; message?: unknown; error?: { message?: unknown } | null };
  const type = typeof err.type === "string" ? err.type : "";
  const msg = [err.message, err.error?.message].find((m): m is string => typeof m === "string" && m.length > 0) ?? "";
  const lower = `${type} ${msg}`.toLowerCase();
  if (type.startsWith("microphone-preflight") || lower.includes("microphone") || lower.includes("permission") || lower.includes("notallowed")) {
    return { kind: "mic" };
  }
  return { kind: "generic", message: msg };
}

export function useNovaSquadCall(business: string) {
  const vapiRef = useRef<Vapi | null>(null);
  const [status, setStatus] = useState<CallStatus>("idle");
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [requests, setRequests] = useState<CapturedRequest[]>([]);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<NovaCallError | null>(null);

  const getVapi = useCallback((): Vapi | null => {
    if (vapiRef.current) return vapiRef.current;
    const key = import.meta.env.VITE_VAPI_PUBLIC_KEY as string | undefined;
    if (!key) {
      setError({ kind: "missingKey" });
      return null;
    }
    const instance = new Vapi(key);
    instance.on("call-start", () => setStatus("active"));
    instance.on("call-end", () => setStatus("ended"));
    instance.on("error", (e: unknown) => {
      const classified = classifyError(e);
      setError(classified);
      setStatus(classified.kind === "mic" ? "idle" : "ended");
    });
    instance.on("message", (message: Record<string, unknown>) => {
      if (message.type === "transcript" && message.transcriptType === "final") {
        const text = String(message.transcript ?? "").trim();
        if (!text) return;
        const role = message.role === "user" ? "user" : "assistant";
        setTranscript((prev) => [...prev, { id: `${Date.now()}-${prev.length}`, role, text }]);
      }
      const found = extractRequests(message);
      if (found.length) {
        setRequests((prev) => [...prev, ...found.map((r, i) => ({ ...r, id: `${Date.now()}-${prev.length + i}` }))]);
      }
    });
    vapiRef.current = instance;
    return instance;
  }, []);

  useEffect(() => {
    if (status !== "active") return;
    const tick = setInterval(() => setDuration((d) => d + 1), 1000);
    return () => clearInterval(tick);
  }, [status]);

  useEffect(
    () => () => {
      const instance = vapiRef.current;
      if (!instance) return;
      try {
        instance.stop();
      } catch {
        // ignore cleanup errors
      }
      instance.removeAllListeners();
    },
    [],
  );

  const startCall = useCallback(
    async (language: DemoLanguage) => {
      setError(null);
      setTranscript([]);
      setRequests([]);
      setDuration(0);
      setStatus("connecting");
      const instance = getVapi();
      if (!instance) {
        setStatus("idle");
        return;
      }
      try {
        const q = new URLSearchParams({ business });
        if (language !== "auto") q.set("lang", language);
        const res = await fetch(`/api/nova/squad?${q}`);
        if (!res.ok) throw new Error(`squad ${res.status}`);
        const squad = await res.json();
        await instance.start(undefined, undefined, squad);
      } catch (e) {
        setError(classifyError(e));
        setStatus("idle");
      }
    },
    [business, getVapi],
  );

  const endCall = useCallback(() => {
    const instance = vapiRef.current;
    if (!instance) return;
    try {
      instance.stop();
    } catch {
      // ignore
    }
    setStatus("ended");
  }, []);

  return { status, transcript, requests, duration, error, startCall, endCall };
}
