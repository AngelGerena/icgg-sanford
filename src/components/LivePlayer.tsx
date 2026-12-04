import { useEffect, useState } from 'react';
import { Play, Share2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useLive } from '../hooks/useLive';
import { minutesToNextService } from '../lib/liveSchedule';

const CHANNEL_LIVE = 'https://www.youtube.com/channel/UCwLSF-yHAJOWQQhYSoqUb8A/live';
const embed = (id: string, live: boolean) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0${live ? '&mute=1' : ''}`;

/** "Domingo, 10:00 AM" style label for the next service, in the church's time zone. */
function nextLabel(isSpanish: boolean, mins: number, day: number, start: number) {
  const days = isSpanish
    ? ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
    : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const h = Math.floor(start / 60);
  const m = String(start % 60).padStart(2, '0');
  const time = `${((h + 11) % 12) + 1}:${m} ${h < 12 ? 'AM' : 'PM'}`;
  const d = Math.floor(mins / 1440);
  const hrs = Math.floor((mins % 1440) / 60);
  const mm = mins % 60;
  const left = d ? `${d} d ${hrs} h` : hrs ? `${hrs} h ${mm} min` : `${mm} min`;
  return { when: `${days[day]}, ${time}`, left };
}

const LivePlayer = () => {
  const { isSpanish } = useLanguage();
  const { isLive, live, last, source } = useLive();
  // Never swap the video under someone who pressed play.
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (live && !playingId) setPlayingId(live.id);
  }, [live, playingId]);

  const next = minutesToNextService(now);
  const label = nextLabel(isSpanish, next.minutes, next.service.day, next.service.startMinutes);
  const showing = playingId;
  const showingLive = !!live && showing === live.id;

  const share = async () => {
    const url = `${window.location.origin}/en-vivo`;
    try {
      if (navigator.share) await navigator.share({ title: 'ICGG en vivo', url });
      else { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 2500); }
    } catch { /* closed the share sheet */ }
  };

  return (
    <section className="icgg-live" aria-labelledby="icgg-live-title">
      <div className="icgg-live-inner">
        <div className="icgg-live-head">
          <h2 id="icgg-live-title">
            {isLive
              ? (isSpanish ? 'Estamos en vivo' : "We're live")
              : (isSpanish ? 'Próximo servicio en vivo' : 'Next live service')}
          </h2>
          <p className="icgg-live-status" aria-live="polite">
            {isLive ? (
              <><span className="icgg-live-dot" aria-hidden="true" />{live?.title || (isSpanish ? 'Servicio en vivo' : 'Live service')}</>
            ) : (
              <>{label.when}, {isSpanish ? 'en' : 'in'} {label.left}</>
            )}
          </p>
        </div>

        <div className="icgg-live-stage">
          {showing ? (
            <iframe
              key={showing}
              src={embed(showing, showingLive)}
              title={showingLive ? (isSpanish ? 'Transmisión en vivo' : 'Live stream') : (last?.title || 'ICGG')}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : last ? (
            <button type="button" className="icgg-live-poster" onClick={() => setPlayingId(last.id)}>
              <img
                src={`https://i.ytimg.com/vi/${last.id}/maxres2.jpg`}
                onError={(e) => { e.currentTarget.src = `https://i.ytimg.com/vi/${last.id}/hqdefault.jpg`; }}
                alt=""
              />
              <span className="icgg-live-play"><Play aria-hidden="true" /></span>
              <span className="icgg-live-caption">
                <span className="icgg-live-captionk">{isSpanish ? 'Mira el último servicio' : 'Watch the last service'}</span>
                <span className="icgg-live-captiont">{last.title}</span>
              </span>
            </button>
          ) : (
            <div className="icgg-live-empty">
              <p>{isSpanish ? 'El servicio aparecerá aquí cuando empiece la transmisión.' : 'The service will appear here when the stream starts.'}</p>
            </div>
          )}
        </div>

        <div className="icgg-live-actions">
          <a className="icgg-live-yt" href={CHANNEL_LIVE} target="_blank" rel="noopener noreferrer">
            {isSpanish ? '¿No se reproduce? Ábrelo en YouTube' : "Won't play? Open it on YouTube"}
          </a>
          <button type="button" className="icgg-live-share" onClick={share}>
            <Share2 aria-hidden="true" />
            {shared ? (isSpanish ? 'Enlace copiado' : 'Link copied') : (isSpanish ? 'Compartir' : 'Share')}
          </button>
        </div>
        {source === 'schedule' && (
          <p className="icgg-live-note">
            {isSpanish
              ? 'No pudimos confirmar con YouTube; el estado se basa en el horario.'
              : "Couldn't reach YouTube; status is based on the schedule."}
          </p>
        )}
      </div>
    </section>
  );
};

export default LivePlayer;
