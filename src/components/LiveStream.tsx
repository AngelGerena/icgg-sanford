import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Share2, Heart, Play, Youtube, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useYouTube, YTMessage, fmtDur, ytThumb } from '../hooks/useYouTube';

/* Cine: a wide, edge-to-edge player, an info band (last service, schedule,
   actions), then past sermons in a sideways rail. Live state comes from YouTube via /api/mensajes. */

/* ICGG streamed services, in Sanford (America/New_York) time.
   day: 0=Sun … 6=Sat ; min: minutes past midnight local. */
const SCHEDULE = [
  { day: 0, min: 10 * 60, es: 'Domingo', en: 'Sunday', t: '10:00 AM', whatEs: 'Servicio principal', whatEn: 'Main service' },
  { day: 4, min: 19 * 60 + 30, es: 'Jueves', en: 'Thursday', t: '7:30 PM', whatEs: 'Estudio de la Palabra', whatEn: 'Bible study' },
];
const SHARE_URL = 'https://icgg.us/en-vivo';
const CHANNEL_URL = 'https://www.youtube.com/@iglesiacristianagraciayglo1051';
const RAIL_COUNT = 12;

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
    join: isSpanish ? 'Acompáñanos' : 'Join us',
    prev: isSpanish ? 'Anteriores' : 'Previous',
    nextBtn: isSpanish ? 'Siguientes' : 'Next',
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
  const rail = items.slice(0, RAIL_COUNT);
  const offAir = !playing && !live;
  const railRef = useRef<HTMLDivElement | null>(null);

  function slide(dir: number) {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 280), behavior: 'smooth' });
  }

  const featured = playing || live || last;
  const featLabel = playing ? T.onScreen : live ? T.streaming : T.lastSvc;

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

      {/* ============ SCREEN ============ */}
      <div className={`gx-screen ${offAir ? 'is-off' : 'is-on'}`} ref={playerRef}>
        <div className="gx-player">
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
              <div className="gx-off-in">
                <div className="gx-off-txt">
                  <p className="gx-cd-k">{T.nextSvc}</p>
                  <p className="gx-big">{when}</p>
                  <p className="gx-cd-when">{(isSpanish ? nx.svc.whatEs : nx.svc.whatEn)} {T.from}</p>
                </div>
                <div className="gx-off-cd">
                  {startingNow ? (
                    <p className="gx-soon">{T.soon}</p>
                  ) : (
                    <div className="gx-cd" aria-label={T.startsIn}>
                      {cells.map(([v, l]) => (
                        <div key={l}><b>{pad(v)}</b><small>{l}</small></div>
                      ))}
                    </div>
                  )}
                  {last && (
                    <button type="button" className="gx-btn gx-btn-gold" onClick={() => play(last)}>
                      <Play aria-hidden="true" /> {T.meanwhile}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============ INFO BAND ============ */}
      <div className="gx-info">
        <div className="gx-info-in">
          <div className="gx-cell">
            <h2>{featLabel}</h2>
            {featured ? (
              <>
                {featured.ref && <span className="gx-ref">{featured.ref}</span>}
                <b>{featured.title || T.msg}</b>
                <span>{[featured === live ? '' : fmtDate(featured.date, isSpanish), featured.by || T.by].filter(Boolean).join(' · ')}</span>
                {playing && (
                  <a className="gx-backup" href={`https://www.youtube.com/watch?v=${playing.id}`} target="_blank" rel="noopener noreferrer">{T.backup}</a>
                )}
              </>
            ) : (
              <span>{T.by}</span>
            )}
          </div>
          <div className="gx-cell">
            <h2>{T.schedule}</h2>
            <ul className="gx-sched">
              {SCHEDULE.map((s) => (
                <li key={s.day} className={s === nx.svc ? 'on' : ''}>
                  <span>{isSpanish ? s.es : s.en} <small>{isSpanish ? s.whatEs : s.whatEn}</small></span>
                  <b>{s.t}</b>
                </li>
              ))}
            </ul>
          </div>
          <div className="gx-cell">
            <h2>{T.join}</h2>
            <div className="gx-acts">
              <button type="button" className="gx-btn gx-btn-navy" onClick={doShare}><Share2 aria-hidden="true" /> {shareLabel}</button>
              <Link className="gx-btn gx-btn-line" to="/conectate#prayer"><Heart aria-hidden="true" /> {T.pray}</Link>
              <a className="gx-btn gx-btn-line" href={ytLink} target="_blank" rel="noopener noreferrer"><Youtube aria-hidden="true" /> YouTube</a>
            </div>
          </div>
        </div>
      </div>

      {/* ============ PAST SERMONS ============ */}
      {rail.length > 0 && (
        <div className="gx-archive">
          <div className="gx-wrap gx-ah">
            <h2 className="gx-h2">{T.past}</h2>
            <div className="gx-arrows">
              <button type="button" onClick={() => slide(-1)} aria-label={T.prev}><ChevronLeft aria-hidden="true" /></button>
              <button type="button" onClick={() => slide(1)} aria-label={T.nextBtn}><ChevronRight aria-hidden="true" /></button>
            </div>
          </div>
          <div
            className="gx-rail"
            ref={railRef}
            tabIndex={0}
            aria-label={T.past}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') { e.preventDefault(); slide(1); }
              if (e.key === 'ArrowLeft') { e.preventDefault(); slide(-1); }
            }}
          >
            {rail.map((m) => {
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
          <div className="gx-wrap">
            <Link className="gx-btn gx-btn-line gx-all" to="/predicaciones">{T.all}</Link>
          </div>
        </div>
      )}
    </section>
  );
};

export default LiveStream;
