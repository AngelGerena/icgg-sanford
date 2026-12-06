import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Share2, Heart, Play, Youtube } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useYouTube, YTMessage, fmtDur, ytThumb } from '../hooks/useYouTube';

/* Galería: large player with a "now and next" side panel, then a sermon grid
   with the newest one featured. Live state comes from YouTube via /api/mensajes. */

/* ICGG streamed services, in Sanford (America/New_York) time.
   day: 0=Sun … 6=Sat ; min: minutes past midnight local. */
const SCHEDULE = [
  { day: 0, min: 10 * 60, es: 'Domingo', en: 'Sunday', t: '10:00 AM', whatEs: 'Servicio principal', whatEn: 'Main service' },
  { day: 4, min: 19 * 60 + 30, es: 'Jueves', en: 'Thursday', t: '7:30 PM', whatEs: 'Estudio de la Palabra', whatEn: 'Bible study' },
];
const SHARE_URL = 'https://icgg.us/en-vivo';
const CHANNEL_URL = 'https://www.youtube.com/@iglesiacristianagraciayglo1051';
const GRID_COUNT = 6;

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
  return { svc: best, secs: Math.max(0, bestS) };
}

function fmtDate(iso: string, isSpanish: boolean) {
  try {
    return new Intl.DateTimeFormat(isSpanish ? 'es-US' : 'en-US', { day: 'numeric', month: 'short', timeZone: 'America/New_York' }).format(new Date(iso));
  } catch { return ''; }
}

const pad = (v: number) => String(v).padStart(2, '0');

const LiveStream = () => {
  const { isSpanish } = useLanguage();
  const { live, items } = useYouTube(60000);
  const [playing, setPlaying] = useState<YTMessage | null>(null);
  const [tick, setTick] = useState(0);
  const playerRef = useRef<HTMLDivElement | null>(null);

  // 1-second tick for the countdown
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // When a live stream ends, stop forcing the live player
  const lastLiveId = useMemo(() => ({ current: '' }), []);
  useEffect(() => { if (live) lastLiveId.current = live.id; }, [live, lastLiveId]);
  useEffect(() => {
    if (!live && playing && playing.id === lastLiveId.current) setPlaying(null);
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps

  function play(m: YTMessage) {
    setPlaying(m);
    const el = playerRef.current;
    if (el && (el.getBoundingClientRect().top < 0 || window.innerWidth < 760)) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const last = items[0] || null;
  const nx = nextService();
  void tick;
  const secs = nx.secs;
  const dd = Math.floor(secs / 86400), hh = Math.floor((secs % 86400) / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60;
  const cells: [number, string][] = [
    ...(dd > 0 ? [[dd, isSpanish ? 'días' : 'days'] as [number, string]] : []),
    [hh, isSpanish ? 'horas' : 'hours'],
    [mm, 'min'],
    [ss, isSpanish ? 'seg' : 'sec'],
  ];
  const startingNow = secs === 0;
  const when = `${isSpanish ? nx.svc.es : nx.svc.en}, ${nx.svc.t}`;

  const T = {
    title: isSpanish ? 'En Vivo' : 'Live',
    sub: isSpanish
      ? 'Adora con nosotros cada domingo y jueves, dondequiera que estés.'
      : 'Worship with us every Sunday and Thursday, wherever you are.',
    next: isSpanish ? 'Próximo' : 'Next',
    liveNow: isSpanish ? 'En vivo ahora' : 'Live now',
    live: isSpanish ? 'En vivo' : 'Live',
    startsIn: isSpanish ? 'Comenzamos en' : 'We start in',
    soon: isSpanish ? 'El servicio comienza en breve' : 'The service is about to begin',
    lastSvc: isSpanish ? 'Último servicio' : 'Last service',
    meanwhile: isSpanish ? 'Ver el último servicio' : 'Watch the last service',
    watch: isSpanish ? 'Ver la transmisión' : 'Watch the stream',
    nextSvc: isSpanish ? 'Próximo servicio' : 'Next service',
    now: isSpanish ? 'Ahora' : 'Now',
    onScreen: isSpanish ? 'En pantalla' : 'Now playing',
    from: isSpanish ? 'desde Sanford, FL' : 'from Sanford, FL',
    streaming: isSpanish ? 'Transmitiendo ahora' : 'Streaming now',
    schedule: isSpanish ? 'Horario' : 'Schedule',
    share: isSpanish ? 'Compartir' : 'Share',
    copied: isSpanish ? 'Enlace copiado' : 'Link copied',
    pray: isSpanish ? 'Pedir oración' : 'Ask for prayer',
    openYt: isSpanish ? 'Abrir en YouTube' : 'Open on YouTube',
    backup: isSpanish ? '¿No se reproduce? Ábrelo en YouTube' : 'Not playing? Open it on YouTube',
    past: isSpanish ? 'Predicaciones anteriores' : 'Past sermons',
    all: isSpanish ? 'Ver todas las predicaciones' : 'See all sermons',
    by: 'Pastora Irene Familia',
    msg: isSpanish ? 'Mensaje' : 'Message',
    serviceLive: isSpanish ? 'Servicio en vivo' : 'Live service',
  };

  const [shareLabel, setShareLabel] = useState(T.share);
  useEffect(() => { setShareLabel(T.share); }, [isSpanish]); // eslint-disable-line react-hooks/exhaustive-deps
  function doShare() {
    const text = (live ? T.liveNow : T.title) + ' | Iglesia Cristiana Gracia y Gloria';
    if (navigator.share) { navigator.share({ title: text, text, url: SHARE_URL }).catch(() => {}); return; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(SHARE_URL).then(() => {
        setShareLabel(T.copied);
        window.setTimeout(() => setShareLabel(T.share), 2200);
      }).catch(() => {});
    }
  }

  function embed(id: string) {
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1&modestbranding=1`;
  }

  const ytLink = playing ? `https://www.youtube.com/watch?v=${playing.id}` : live ? `https://www.youtube.com/watch?v=${live.id}` : CHANNEL_URL;
  const grid = items.slice(0, GRID_COUNT);
  const offAir = !playing && !live;

  return (
    <section className="gx">
      {/* ============ HEAD ============ */}
      <div className="gx-wrap gx-head">
        <div className="gx-grow">
          <h1 className="gx-title">{T.title}</h1>
          <p>{T.sub}</p>
        </div>
        {live ? (
          <span className="gx-pill gx-pill-live"><i aria-hidden="true" />{T.liveNow}</span>
        ) : (
          <span className="gx-pill gx-pill-next">{T.next}: {when.charAt(0).toLowerCase() + when.slice(1)}</span>
        )}
      </div>

      {/* ============ PLAYER + SIDE PANEL ============ */}
      <div className="gx-wrap gx-main">
        <div className="gx-player-col" ref={playerRef}>
          <div className={`gx-player ${offAir ? 'is-off' : ''}`}>
            {playing ? (
              <iframe
                src={embed(playing.id)}
                title={playing.title || T.serviceLive}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : live ? (
              <button type="button" className="gx-cover" onClick={() => setPlaying(live)} aria-label={T.watch}>
                <img
                  src={`https://i.ytimg.com/vi/${live.id}/maxresdefault_live.jpg`}
                  alt=""
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://i.ytimg.com/vi/${live.id}/hqdefault_live.jpg`; }}
                />
                <span className="gx-shade" />
                <span className="gx-ptop"><span className="gx-pill gx-pill-live"><i aria-hidden="true" />{T.live}</span></span>
                <span className="gx-play" aria-hidden="true"><Play /></span>
                <span className="gx-pbot"><b>{live.title || T.serviceLive}</b><span>{live.by || T.by}</span></span>
              </button>
            ) : (
              <div className="gx-off">
                {last ? <img className="gx-off-bg" src={ytThumb(last.id, true)} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} /> : null}
                <span className="gx-veil" />
                <div className="gx-cd-wrap">
                  <p className="gx-cd-k">{startingNow ? T.soon : T.startsIn}</p>
                  {!startingNow && (
                    <div className="gx-cd">
                      {cells.map(([v, l]) => (
                        <div key={l}><b>{pad(v)}</b><small>{l}</small></div>
                      ))}
                    </div>
                  )}
                  <p className="gx-cd-when">{when}</p>
                  {last && (
                    <button type="button" className="gx-btn gx-btn-gold" onClick={() => play(last)}>
                      <Play aria-hidden="true" /> {T.meanwhile}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
          {offAir && last && (
            <div className="gx-under">
              <div>
                <span className="gx-ref">{T.lastSvc}</span>
                <b>{last.title || T.msg}</b>
                <span>{[fmtDate(last.date, isSpanish), last.by || T.by].filter(Boolean).join(' · ')}</span>
              </div>
            </div>
          )}
          {playing && (
            <div className="gx-under">
              <div>
                {playing.ref && <span className="gx-ref">{playing.ref}</span>}
                <b>{playing.title || T.msg}</b>
                <span>{playing.by || T.by}</span>
              </div>
              <a href={`https://www.youtube.com/watch?v=${playing.id}`} target="_blank" rel="noopener noreferrer">{T.backup}</a>
            </div>
          )}
        </div>

        <aside className="gx-side">
          <div className="gx-now">
            {live ? (
              <>
                <span className="gx-pill gx-pill-live gx-pill-sm"><i aria-hidden="true" />{T.now}</span>
                <h2>{live.title || T.serviceLive}</h2>
                <span>{T.streaming}</span>
              </>
            ) : (
              <>
                <span className="gx-pill gx-pill-next gx-pill-sm">{T.nextSvc}</span>
                <h2>{when}</h2>
                <span>{(isSpanish ? nx.svc.whatEs : nx.svc.whatEn)} {T.from}</span>
                {!startingNow && <div className="gx-mini">
                  {cells.slice(-3).map(([v, l]) => (
                    <div key={l}><b>{pad(v)}</b><small>{l}</small></div>
                  ))}
                </div>}
              </>
            )}
          </div>

          <h3>{T.schedule}</h3>
          <ul className="gx-sched">
            {SCHEDULE.map((s) => {
              const on = s === nx.svc;
              return (
                <li key={s.day} className={on ? 'on' : ''}>
                  <span className="gx-tm">{s.t}</span>
                  <b>{isSpanish ? s.es : s.en}</b>
                  <span>{isSpanish ? s.whatEs : s.whatEn}</span>
                </li>
              );
            })}
          </ul>

          <div className="gx-acts">
            <button type="button" className="gx-btn gx-btn-navy" onClick={doShare}><Share2 aria-hidden="true" /> {shareLabel}</button>
            <Link className="gx-btn gx-btn-line" to="/conectate#prayer"><Heart aria-hidden="true" /> {T.pray}</Link>
            <a className="gx-btn gx-btn-line" href={ytLink} target="_blank" rel="noopener noreferrer"><Youtube aria-hidden="true" /> {T.openYt}</a>
          </div>
        </aside>
      </div>

      {/* ============ PAST SERMONS ============ */}
      {grid.length > 0 && (
        <div className="gx-archive">
          <div className="gx-wrap">
            <h2 className="gx-h2">{T.past}</h2>
            <div className="gx-grid">
              {grid.map((m) => {
                const on = !!playing && playing.id === m.id;
                return (
                  <button key={m.id} type="button" className={`gx-card ${on ? 'on' : ''}`} onClick={() => play(m)} aria-current={on ? 'true' : undefined}>
                    <span className="gx-th">
                      <img
                        src={ytThumb(m.id, true)}
                        alt=""
                        loading="lazy"
                        onError={(e) => { (e.target as HTMLImageElement).src = ytThumb(m.id, false); }}
                      />
                      {m.dur ? <span className="gx-dur">{fmtDur(m.dur)}</span> : null}
                      {on ? <span className="gx-on">{T.onScreen}</span> : null}
                    </span>
                    <b>{m.title || T.msg}</b>
                    <span className="gx-meta">{[fmtDate(m.date, isSpanish), m.by || T.by].filter(Boolean).join(' · ')}</span>
                  </button>
                );
              })}
            </div>
            <Link className="gx-btn gx-btn-line gx-all" to="/predicaciones">{T.all}</Link>
          </div>
        </div>
      )}
    </section>
  );
};

export default LiveStream;
