import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Share2, Heart, Play, ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useYouTube, YTMessage, fmtDur, ytThumb } from '../hooks/useYouTube';

const RAIL_VISIBLE = 6; // past sermons shown beside the window before "Ver más"

/* ICGG service schedule, in Sanford (America/New_York) time.
   day: 0=Sun … 6=Sat ; min: minutes past midnight local. */
const SCHEDULE = [
  { day: 0, min: 10 * 60, es: 'Domingo', en: 'Sunday', t: '10:00 AM' },   // Sun 10:00 AM
  { day: 4, min: 19 * 60 + 30, es: 'Jueves', en: 'Thursday', t: '7:30 PM' }, // Thu 7:30 PM
];
const SHARE_URL = 'https://icgg.us/en-vivo';

function nowInSanford() {
  try {
    const p = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
    }).formatToParts(new Date());
    const m: Record<string, string> = {};
    p.forEach((x) => { m[x.type] = x.value; });
    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: dayMap[m.weekday], sec: (+m.hour % 24) * 3600 + +m.minute * 60 + +m.second };
  } catch {
    const d = new Date();
    return { day: d.getDay(), sec: d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() };
  }
}

function nextService() {
  const n = nowInSanford();
  let best = SCHEDULE[0], bestS = 1e12;
  for (const s of SCHEDULE) {
    let secs = ((s.day - n.day + 7) % 7) * 86400 + s.min * 60 - n.sec;
    if (secs <= -5400) secs += 7 * 86400; // a service stays "current" for 90 min
    if (secs < bestS) { bestS = secs; best = s; }
  }
  return { svc: best, secs: bestS };
}

const LiveStream = () => {
  const { isSpanish } = useLanguage();
  const { live, items } = useYouTube(60000);
  const [playing, setPlaying] = useState<YTMessage | null>(null);
  const [tick, setTick] = useState(0);
  const [railOpen, setRailOpen] = useState(false);
  const windowRef = useRef<HTMLDivElement | null>(null);

  // Play a past sermon in the main window; on small screens bring the window into view
  function playSermon(m: YTMessage) {
    setPlaying(m);
    const el = windowRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (el && window.innerWidth < 900) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // 1-second tick for the countdown
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // When a live stream ends, stop forcing the live player
  useEffect(() => {
    if (!live && playing && playing.id === lastLiveId.current) setPlaying(null);
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastLiveId = useMemo(() => ({ current: '' }), []);
  useEffect(() => { if (live) lastLiveId.current = live.id; }, [live, lastLiveId]);

  const L = isSpanish ? 'es' : 'en';
  const last = items[0] || null;
  const nx = nextService();

  const T = {
    liveNow: isSpanish ? 'En Vivo Ahora' : 'Live Now',
    live: isSpanish ? 'En Vivo' : 'Live',
    watch: isSpanish ? 'Ver en vivo aquí' : 'Watch live here',
    startsIn: isSpanish ? 'El próximo servicio en vivo comienza en' : 'The next live service starts in',
    meanwhile: isSpanish ? 'Mientras tanto, ver el último servicio' : 'Meanwhile, watch the last service',
    share: isSpanish ? 'Compartir' : 'Share',
    copied: isSpanish ? 'Enlace copiado' : 'Link copied',
    pray: isSpanish ? 'Pedir oración' : 'Ask for prayer',
    schedule: isSpanish ? 'Horario de servicios' : 'Service schedule',
    tagLive: isSpanish ? 'En vivo' : 'Live',
    tagNext: isSpanish ? 'Próximo' : 'Next',
    soon: isSpanish ? 'Comenzamos en unos minutos' : 'Starting in a few minutes',
    d: isSpanish ? 'días' : 'days', h: isSpanish ? 'horas' : 'hours', m: 'min', s: isSpanish ? 'seg' : 'sec',
    by: 'Pastora Irene Familia',
    subtitle: isSpanish ? 'Cada domingo y jueves, desde Sanford, FL.' : 'Every Sunday and Thursday, from Sanford, FL.',
    backup: isSpanish ? '¿No se reproduce? Ábrelo en YouTube' : "Not playing? Open it on YouTube",
    past: isSpanish ? 'Predicaciones anteriores' : 'Past sermons',
    nowPlaying: isSpanish ? 'En pantalla' : 'Now playing',
    more: isSpanish ? 'Ver más' : 'See more',
    less: isSpanish ? 'Ver menos' : 'See less',
    all: isSpanish ? 'Ver todas las predicaciones' : 'See all sermons',
  };

  const [shareLabel, setShareLabel] = useState(T.share);
  function doShare() {
    const text = (live ? T.liveNow : T.live) + ' | Iglesia Cristiana Gracia y Gloria';
    if (navigator.share) { navigator.share({ title: text, text, url: SHARE_URL }).catch(() => {}); return; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(SHARE_URL).then(() => {
        setShareLabel(T.copied);
        window.setTimeout(() => setShareLabel(T.share), 2200);
      });
    }
  }

  function embed(id: string, autoplay: boolean, mute: boolean) {
    const params = `autoplay=${autoplay ? 1 : 0}&mute=${mute ? 1 : 0}&rel=0&playsinline=1&modestbranding=1`;
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${params}`;
  }

  // Countdown cells
  const secs = Math.max(0, nx.secs - 0); // tick keeps this re-rendering
  void tick;
  const dd = Math.floor(secs / 86400), hh = Math.floor((secs % 86400) / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60;
  const cell = (v: number, l: string) => (
    <div className="icgg-cd-cell" key={l}><b>{String(v).padStart(2, '0')}</b><small>{l}</small></div>
  );

  return (
    <section className="icgg-live-section">
      <div className="icgg-live-inner">
        {/* ============ THE SMART WINDOW ============ */}
        <div className={`icgg-live-window ${!playing && !live ? 'is-off' : ''}`} ref={windowRef}>
          {playing ? (
            <div className="icgg-live-frame">
              <iframe
                src={embed(playing.id, true, false)}
                title={T.liveNow}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
          ) : live ? (
            /* LIVE: click to play the stream */
            <button className="icgg-live-cover" onClick={() => setPlaying(live)} aria-label={T.watch}>
              <img
                src={`https://i.ytimg.com/vi/${live.id}/maxresdefault.jpg`}
                alt=""
                onError={(e) => { (e.target as HTMLImageElement).src = `https://i.ytimg.com/vi/${live.id}/hqdefault_live.jpg`; }}
              />
              <span className="icgg-live-shade" />
              <span className="icgg-pill-live"><span className="icgg-live-dot" />{T.live}</span>
              <span className="icgg-live-bigplay"><Play /></span>
              <span className="icgg-live-cta">{T.watch}</span>
            </button>
          ) : (
            /* OFF-AIR: clean countdown over a solid ICGG brand backdrop.
               The last service plays only when the visitor taps "Mientras tanto". */
            <div className="icgg-live-cover icgg-live-off">
              <div className="icgg-live-bg icgg-live-bg-fallback" />
              <div className="icgg-off-in">
                <p className="icgg-off-kicker">{T.startsIn}</p>
                <div className="icgg-cd">
                  {dd > 0 && cell(dd, T.d)}
                  {cell(hh, T.h)}
                  {cell(mm, T.m)}
                  {cell(ss, T.s)}
                </div>
                <p className="icgg-cd-when">
                  {(isSpanish ? nx.svc.es : nx.svc.en)} {nx.svc.t}
                  {secs <= 0 && <span className="icgg-cd-soon">{T.soon}</span>}
                </p>
                {last && (
                  <button className="icgg-off-btn" onClick={() => setPlaying(last)}>
                    <Play /> {T.meanwhile}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ============ TITLE + ACTIONS ============ */}
        <div className="icgg-live-meta">
          {live ? (
            <>
              <span className="icgg-live-eyebrow"><span className="icgg-live-dot" />{T.liveNow}</span>
              <h2>{live.title || (isSpanish ? 'Servicio en vivo' : 'Live service')}</h2>
              <p className="icgg-live-by">{live.by || T.by}</p>
            </>
          ) : playing ? (
            <>
              {playing.ref && <span className="icgg-live-ref">{playing.ref}</span>}
              <h2>{playing.title || (isSpanish ? 'Mensaje' : 'Message')}</h2>
              <p className="icgg-live-by">{playing.by || T.by}</p>
            </>
          ) : (
            <>
              <h2>{T.live}</h2>
              <p className="icgg-live-by">{T.subtitle}</p>
            </>
          )}
          <div className="icgg-live-actions">
            <button onClick={doShare}><Share2 /> {shareLabel}</button>
            <a className="icgg-live-pray" href="/conectate#oracion"><Heart /> {T.pray}</a>
          </div>
          {playing && (
            <a className="icgg-live-backup" href={`https://www.youtube.com/watch?v=${playing.id}`} target="_blank" rel="noopener noreferrer">
              {T.backup}
            </a>
          )}
        </div>

        {/* ============ PAST SERMONS (right side on laptop, under the title on phones) ============ */}
        {items.length > 0 && (
          <aside className="icgg-live-rail" aria-label={T.past}>
            <h3>{T.past}</h3>
            <ul>
              {(railOpen ? items : items.slice(0, RAIL_VISIBLE)).map((m) => {
                const on = !!playing && playing.id === m.id;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      className={`icgg-rail-item ${on ? 'on' : ''}`}
                      onClick={() => playSermon(m)}
                      aria-current={on ? 'true' : undefined}
                    >
                      <span className="icgg-rail-thumb">
                        <img
                          src={ytThumb(m.id, false)}
                          alt=""
                          loading="lazy"
                          onError={(e) => { (e.target as HTMLImageElement).src = `https://i.ytimg.com/vi/${m.id}/default.jpg`; }}
                        />
                        {m.dur ? <span className="icgg-rail-dur">{fmtDur(m.dur)}</span> : null}
                      </span>
                      <span className="icgg-rail-text">
                        <span className="icgg-rail-title">{m.title || (isSpanish ? 'Mensaje' : 'Message')}</span>
                        {on ? <span className="icgg-rail-now">{T.nowPlaying}</span> : m.by ? <span className="icgg-rail-by">{m.by}</span> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {items.length > RAIL_VISIBLE && (
              <button type="button" className="icgg-rail-more" onClick={() => setRailOpen((v) => !v)} aria-expanded={railOpen}>
                {railOpen ? <>{T.less} <ChevronUp /></> : <>{T.more} ({items.length - RAIL_VISIBLE}) <ChevronDown /></>}
              </button>
            )}
            <Link className="icgg-rail-all" to="/predicaciones">{T.all}</Link>
          </aside>
        )}

        {/* ============ SCHEDULE ============ */}
        <div className="icgg-live-sched">
          <h3>{T.schedule}</h3>
          <ul>
            {SCHEDULE.map((s) => {
              const on = s === nx.svc;
              const isLiveRow = on && !!live;
              return (
                <li key={s.day} className={`${on ? 'on' : ''} ${isLiveRow ? 'is-live' : ''}`}>
                  <span>{isSpanish ? s.es : s.en} <span className="icgg-sm-t">· {s.t}</span></span>
                  <span className={`icgg-sm-tag ${isLiveRow ? 'lv' : ''}`}>
                    {on ? (isLiveRow ? T.tagLive : T.tagNext) : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default LiveStream;
