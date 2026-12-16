/**
 * Site icons for the browser, one per host. The page's own icon comes from the WebView (no extra request is made),
 * is kept in memory and, outside private browsing, saved in the kv store so a bookmark or a sleeping tab still shows it
 * after a restart. Read through `useFavicon`.
 */
import { useSyncExternalStore } from 'react';
import { kvGet, kvSet } from '../prefs/kv.ts';

export const FAVICONS_KEY = 'maglev.browser.favicons.v1';
const CAP = 300;
const MAX_URI = 20000;

const normHost = (host: string): string => (host ?? '').trim().toLowerCase().replace(/^www\./, '');

let icons: Map<string, string> | null = null;
let version = 0;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
/** Hosts seen in private tabs: shown while the app runs, never saved. */
const privateHosts = new Set<string>();

function load(): Map<string, string> {
  if (icons) return icons;
  icons = new Map();
  try {
    const raw = kvGet(FAVICONS_KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (Array.isArray(data)) {
      for (const row of data) {
        if (Array.isArray(row) && typeof row[0] === 'string' && typeof row[1] === 'string') icons.set(row[0], row[1]);
      }
    }
  } catch {
    // a damaged copy is the same as none
  }
  return icons;
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const m = load();
    const rows = [...m.entries()].filter(([h]) => !privateHosts.has(h)).slice(-CAP);
    try {
      kvSet(FAVICONS_KEY, JSON.stringify(rows));
    } catch {
      // memory copy still works
    }
  }, 1500);
}

/** Remembers the icon of a host. `isPrivate`: keep it for this run only. */
export function setFavicon(host: string, uri: string, isPrivate = false): void {
  const h = normHost(host);
  if (!h || !uri.startsWith('data:image/') || uri.length > MAX_URI) return;
  const m = load();
  if (m.get(h) === uri) return;
  // Re-insert so the newest are last and the cap drops the oldest.
  m.delete(h);
  m.set(h, uri);
  if (isPrivate) privateHosts.add(h);
  else {
    privateHosts.delete(h);
    scheduleSave();
  }
  version++;
  listeners.forEach((l) => l());
}

export function getFavicon(host: string): string | null {
  return load().get(normHost(host)) ?? null;
}

/** The saved icon of a host, or null. Re-renders when one arrives. */
export function useFavicon(host: string): string | null {
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => version,
  );
  return getFavicon(host);
}
