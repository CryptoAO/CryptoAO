"use client";

import { useEffect, useState } from "react";
import { safeNextPath } from "./nextpath";

export { pesos, timeAgo } from "./format";

// Small client-side helpers shared by pages.

export class FetchError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function fetchJson<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new FetchError(res.status, data?.error ?? `Request failed (${res.status})`);
  return data;
}

/**
 * The validated `?next=` path of the current page, or null. Read after
 * mount from location rather than useSearchParams, so auth pages need no
 * Suspense boundary.
 */
export function useNextPath(): string | null {
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    setNext(safeNextPath(new URLSearchParams(window.location.search).get("next")));
  }, []);
  return next;
}

/** The current path and query, for sending someone to log in and back. */
export function currentPath(): string {
  return `${window.location.pathname}${window.location.search}`;
}

