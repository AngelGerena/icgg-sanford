import { useEffect, useState } from 'react';
import { isLiveNow } from '../lib/liveSchedule';

export interface LiveVideo { id: string; title: string; startedAt?: string | null }
export interface LastService { id: string; title: string; date: string; seconds: number }
export interface LiveState {
  /** True while ICGG is live on YouTube. Falls back to the service schedule if /api/live can't be reached. */
  isLive: boolean;
  live: LiveVideo | null;
  last: LastService | null;
  /** 'api' when YouTube answered, 'schedule' when only the timetable is known. */
  source: 'api' | 'schedule';
}

const POLL_MS = 60_000;
let shared: LiveState = { isLive: isLiveNow(), live: null, last: null, source: 'schedule' };
const listeners = new Set<(s: LiveState) => void>();
let timer: ReturnType<typeof setInterval> | null = null;

async function refresh() {
  try {
    const r = await fetch('/api/live', { headers: { accept: 'application/json' } });
    const d = await r.json();
    shared = d && d.ok
      ? { isLive: !!d.live, live: d.live, last: d.last, source: 'api' }
      : { isLive: isLiveNow(), live: null, last: null, source: 'schedule' };
  } catch {
    shared = { ...shared, isLive: isLiveNow(), source: 'schedule' };
  }
  listeners.forEach((fn) => fn(shared));
}

/** One shared poll for the whole page: the header dot and the live player read the same answer. */
export function useLive(): LiveState {
  const [state, setState] = useState(shared);
  useEffect(() => {
    listeners.add(setState);
    if (!timer) {
      refresh();
      timer = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, POLL_MS);
    }
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      listeners.delete(setState);
      window.removeEventListener('focus', onFocus);
      if (!listeners.size && timer) { clearInterval(timer); timer = null; }
    };
  }, []);
  return state;
}
