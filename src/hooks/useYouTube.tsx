import { useEffect, useRef, useState } from 'react';

export interface YTMessage {
  id: string;
  title: string;
  ref: string;
  by: string;
  date: string;
  dur: number;
  thumb: string;
}
export interface YTData {
  ok: boolean;
  live: YTMessage | null;
  items: YTMessage[];
  source?: string;
}

/**
 * Polls /api/mensajes (the Netlify function reading ICGG's YouTube channel).
 * Returns the current live stream (if any) and the recent full services.
 * Re-polls every `intervalMs` so "LIVE" appears and clears on its own, no reload.
 */
export function useYouTube(intervalMs = 60000) {
  const [data, setData] = useState<YTData | null>(null);
  const [loading, setLoading] = useState(true);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    async function poll() {
      try {
        const r = await fetch('/api/mensajes', { headers: { accept: 'application/json' } });
        if (!r.ok) return;
        const d = (await r.json()) as YTData;
        if (alive && d) setData(d);
      } catch {
        /* keep last good data on a transient error */
      } finally {
        if (alive) setLoading(false);
      }
    }
    poll();
    timer.current = window.setInterval(poll, intervalMs);
    return () => {
      alive = false;
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [intervalMs]);

  return { data, loading, live: data?.live ?? null, items: data?.items ?? [] };
}

/** Format seconds as 1:12:30 / 58:14 */
export function fmtDur(s: number): string {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0');
}

/** A real frame from inside the service, falling back to the uploaded thumbnail */
export function ytThumb(id: string, hi: boolean): string {
  return `https://i.ytimg.com/vi/${id}/${hi ? 'maxresdefault' : 'mqdefault'}.jpg`;
}
