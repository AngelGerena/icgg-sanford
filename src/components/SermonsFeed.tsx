import { useEffect, useRef, useState } from 'react';
import { Play, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useYouTube, YTMessage, fmtDur, ytThumb } from '../hooks/useYouTube';

/* Resume position, stored per video in the viewer's browser only */
function getProg(id: string): number {
  try { return +(localStorage.getItem('icgg-prog-' + id) || 0) || 0; } catch { return 0; }
}
function setProg(id: string, sec: number, dur: number) {
  try {
    if (sec < 20 || (dur && sec > dur - 90)) localStorage.removeItem('icgg-prog-' + id);
    else localStorage.setItem('icgg-prog-' + id, String(Math.floor(sec)));
  } catch { /* private mode */ }
}

const SermonsFeed = () => {
  const { isSpanish } = useLanguage();
  const { live, items, loading } = useYouTube(60000);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const saveTimer = useRef<number | null>(null);

  const VISIBLE = 10; // sermons shown before the "Ver más" expander

  const T = {
    all: isSpanish ? 'Todas las predicaciones' : 'All sermons',
    now: isSpanish ? 'En pantalla' : 'Now playing',
    live: isSpanish ? 'En vivo ahora' : 'Live now',
    liveShort: isSpanish ? 'En vivo' : 'Live',
    resume: isSpanish ? 'Continúa en' : 'Resume at',
    play: isSpanish ? 'Reproducir' : 'Play',
    empty: isSpanish ? 'Predicaciones en camino' : 'Sermons coming soon',
    emptyBody: isSpanish
      ? 'Pronto aparecerán aquí los servicios de nuestro canal. Vuelve pronto.'
      : 'Services from our channel will appear here soon. Check back shortly.',
    backup: isSpanish ? '¿No se reproduce? Ábrelo en YouTube' : 'Not playing? Open it on YouTube',
    by: 'Pastora Irene Familia',
    more: isSpanish ? 'Ver más' : 'See more',
    less: isSpanish ? 'Ver menos' : 'See less',
  };

  // The live stream, if any, shows first in the list
  const list: YTMessage[] = live ? [live, ...items] : items;
  const active = list[index] || null;
  const activeIsLive = !!live && index === 0;

  // stop autoplay when switching
  useEffect(() => { setPlaying(false); }, [index]);

  // periodically save resume position via postMessage isn't available on a plain iframe,
  // so we approximate: save on unmount/visibility using elapsed wall time since play.
  const playedAt = useRef<number>(0);
  useEffect(() => {
    if (playing && active && !activeIsLive) {
      playedAt.current = Date.now() - getProg(active.id) * 1000;
      saveTimer.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - playedAt.current) / 1000);
        if (active.dur) setProg(active.id, Math.min(sec, active.dur), active.dur);
      }, 5000);
    }
    return () => { if (saveTimer.current) window.clearInterval(saveTimer.current); };
  }, [playing, active, activeIsLive]);

  if (loading && !list.length) {
    return (
      <div className="icgg-sermons-loading"><div className="icgg-sermons-spinner" /></div>
    );
  }
  if (!list.length) {
    return (
      <div className="icgg-sermons-empty">
        <BookOpen />
        <h3>{T.empty}</h3>
        <p>{T.emptyBody}</p>
      </div>
    );
  }

  const titleOf = (m: YTMessage) =>
    m.title || (isSpanish ? 'Mensaje' : 'Message');

  function embed(id: string, start: number) {
    const params = `autoplay=1&rel=0&playsinline=1&modestbranding=1${start ? `&start=${start}` : ''}`;
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${params}`;
  }

  return (
    <div className="icgg-altar">
      {/* ===== Featured player ===== */}
      <div className="icgg-altar-screen">
        {playing && active ? (
          <div className="icgg-altar-frame">
            <iframe
              src={embed(active.id, activeIsLive ? 0 : getProg(active.id))}
              title={titleOf(active)}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        ) : active ? (
          <button className="icgg-altar-cover" onClick={() => setPlaying(true)} aria-label={`${T.play}: ${titleOf(active)}`}>
            <img
              src={ytThumb(active.id, true)}
              alt=""
              onError={(e) => { (e.target as HTMLImageElement).src = ytThumb(active.id, false); }}
            />
            <span className="icgg-altar-shade" />
            <span className="icgg-altar-big"><Play /></span>
            {activeIsLive ? (
              <span className="icgg-altar-live"><span className="icgg-live-dot" />{T.live}</span>
            ) : (
              getProg(active.id) > 0 && <span className="icgg-altar-resume">{T.resume} {fmtDur(getProg(active.id))}</span>
            )}
          </button>
        ) : null}
      </div>

      {/* ===== Meta of the one on screen ===== */}
      {active && (
        <div className="icgg-altar-meta">
          {active.ref && <p className="icgg-m-ref">{active.ref}</p>}
          <h3 className="icgg-altar-title">{titleOf(active)}</h3>
          <p className="icgg-altar-by">
            {active.by || T.by}
            {active.dur ? <span className="icgg-len">{fmtDur(active.dur)}</span> : null}
          </p>
          <a className="icgg-altar-backup" href={`https://www.youtube.com/watch?v=${active.id}`} target="_blank" rel="noopener noreferrer">
            {T.backup}
          </a>
        </div>
      )}

      {/* ===== Queue ===== */}
      <div className="icgg-q-col">
      <h4 className="icgg-q-head">{T.all}</h4>
      <ul className="icgg-queue">
        {(expanded ? list : list.slice(0, VISIBLE)).map((m, i) => {
          const rowLive = !!live && i === 0;
          const on = i === index;
          const prog = getProg(m.id);
          return (
            <li key={m.id}>
              <button
                className={`icgg-q ${on ? 'on' : ''} ${rowLive ? 'is-live' : ''}`}
                onClick={() => { setIndex(i); setPlaying(true); }}
                aria-current={on ? 'true' : undefined}
              >
                <span className="icgg-q-thumb">
                  <img
                    src={ytThumb(m.id, false)}
                    alt=""
                    loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).src = `https://i.ytimg.com/vi/${m.id}/default.jpg`; }}
                  />
                  {rowLive ? (
                    <span className="icgg-dur live"><span className="icgg-live-dot" />{T.liveShort}</span>
                  ) : prog > 0 ? (
                    <span className="icgg-dur resume">{T.resume} {fmtDur(prog)}</span>
                  ) : m.dur ? (
                    <span className="icgg-dur">{fmtDur(m.dur)}</span>
                  ) : null}
                </span>
                <span className="icgg-q-text">
                  {m.ref && <span className="icgg-m-ref">{m.ref}</span>}
                  <span className="icgg-q-title">{titleOf(m)}</span>
                  <span className="icgg-m-by">{m.by || ''}</span>
                  {on && <span className="icgg-q-now">{T.now}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {list.length > VISIBLE && (
        <button
          type="button"
          className="icgg-q-more"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          {expanded ? (
            <>{T.less} <ChevronUp /></>
          ) : (
            <>{T.more} ({list.length - VISIBLE}) <ChevronDown /></>
          )}
        </button>
      )}
      </div>
    </div>
  );
};

export default SermonsFeed;
