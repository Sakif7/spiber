"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatApiError } from "@/lib/http/form-error";
import type { Locale } from "@/i18n/routing";
import type { MarkedText, Selection, ToFrame } from "./protocol";

export const WEBSITE_API = "/api/admin/company/website";

export type EditorContextValue = {
  /** The language the preview is showing. */
  locale: Locale;
  post: (message: ToFrame) => void;
  /** A draft landed: recount the changes and redraw the preview. */
  changed: () => void;
  /** Drafts changed from outside a form: every form reloads what it shows. */
  reload: () => void;
  revision: number;
  noteSaving: (delta: 1 | -1) => void;
  /** Select something and show it in the Selected tab. */
  select: (selection: Selection | null) => void;
  /** Marked text the frame last reported. */
  texts: MarkedText[];
};

const EditorContext = createContext<EditorContextValue | null>(null);

export const EditorProvider = EditorContext.Provider;

export function useEditor(): EditorContextValue {
  const value = useContext(EditorContext);
  if (!value) throw new Error("useEditor outside the website editor");
  return value;
}

export type CallResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export async function call<T>(
  url: string,
  init?: RequestInit,
): Promise<CallResult<T>> {
  try {
    const res = await fetch(url, init);
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        message: formatApiError(json, "That did not work. Try again."),
      };
    }
    return { ok: true, data: json.data as T };
  } catch {
    return { ok: false, message: "Network error." };
  }
}

function putJson(url: string, body: unknown) {
  return call(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Load something for a panel; reloads when drafts change from elsewhere. */
export function useLoad<T>(url: string | null) {
  const { revision } = useEditor();
  const [state, setState] = useState<{
    url: string | null;
    revision: number;
    data: T | null;
    error: string | null;
  }>({ url: null, revision: -1, data: null, error: null });

  useEffect(() => {
    if (!url) return;
    let live = true;
    call<T>(url).then((r) => {
      if (!live) return;
      setState({
        url,
        revision,
        data: r.ok ? r.data : null,
        error: r.ok ? null : r.message,
      });
    });
    return () => {
      live = false;
    };
  }, [url, revision]);

  const current = state.url === url && state.revision === revision;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: Boolean(url) && !current,
  };
}

/**
 * Save a form as a draft a moment after typing stops. The last value wins, and
 * moving on to something else mid-word still saves it.
 */
export function useDraftSave(url: string) {
  const { changed, noteSaving } = useEditor();
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<unknown>(null);
  const latest = useRef(0);

  const save = useCallback(
    (body: unknown) => {
      pending.current = body;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        timer.current = null;
        const mine = ++latest.current;
        noteSaving(1);
        const result = await putJson(url, pending.current);
        noteSaving(-1);
        if (mine !== latest.current) return;
        setError(result.ok ? null : result.message);
        if (result.ok) changed();
      }, 500);
    },
    [url, changed, noteSaving],
  );

  useEffect(
    () => () => {
      if (!timer.current) return;
      clearTimeout(timer.current);
      void putJson(url, pending.current).then((r) => {
        if (r.ok) changed();
      });
    },
    [url, changed],
  );

  return { save, error };
}
