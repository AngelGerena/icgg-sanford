import React from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useSiteImage } from '../hooks/useSiteContent';
import { useYouTube, fmtDur, ytThumb } from '../hooks/useYouTube';

/* Santuario: four photo tiles, each photo showing what its page is about.
   The En Vivo tile shows the newest service from YouTube, framed as a player. */
const HomeTeasers = () => {
  const { isSpanish } = useLanguage();
  const { live, items } = useYouTube(120000);
  const imgNosotros = useSiteImage('teaser_nosotros', '/images/home/congregacion.webp');
  const imgMinisterios = useSiteImage('teaser_ministerios', '/images/home/alcance.webp');
  const imgConectate = useSiteImage('teaser_conectate', '/images/home/bienvenida.webp');
  const imgEnVivo = useSiteImage('teaser_envivo', '/images/home/en-vivo.webp');

  const latest = live || items[0] || null;
  const liveThumb = latest ? ytThumb(latest.id, true) : imgEnVivo;

  const cards = [
    {
      to: '/nosotros',
      img: imgNosotros,
      pos: '30% 50%',
      alt: isSpanish ? 'La congregación adorando junta' : 'The congregation worshipping together',
      title: isSpanish ? 'Nosotros' : 'About Us',
      text: isSpanish
        ? 'Conoce quiénes somos, lo que creemos y el corazón de nuestra iglesia.'
        : 'Discover who we are, what we believe and the heart of our church.',
    },
    {
      to: '/ministerios',
      img: imgMinisterios,
      pos: '50% 50%',
      alt: isSpanish ? 'Equipo de alcance sirviendo a la comunidad' : 'Outreach team serving the community',
      title: isSpanish ? 'Ministerios' : 'Ministries',
      text: isSpanish
        ? 'Encuentra tu lugar para crecer y servir, para toda la familia.'
        : 'Find your place to grow and serve, for the whole family.',
    },
    {
      to: '/conectate',
      img: imgConectate,
      pos: '45% 50%',
      alt: isSpanish ? 'Ujier dando la bienvenida en la entrada' : 'Greeter welcoming people at the door',
      title: isSpanish ? 'Conéctate' : 'Connect',
      text: isSpanish
        ? '¿Eres nuevo? ¿Necesitas oración? Da el primer paso con nosotros.'
        : 'New here? Need prayer? Take the first step with us.',
    },
  ];

  return (
    <section className="sx-sec sx-explore">
      <div className="sx-wrap">
        <h2 className="sx-h2">{isSpanish ? 'Hay un lugar para ti aquí' : 'There is a place for you here'}</h2>
        <div className="sx-tiles">
          {cards.map((c) => (
            <Link key={c.to} to={c.to} className="sx-tile">
              <div className="sx-tile-img">
                <img src={c.img} alt={c.alt} loading="lazy" style={{ objectPosition: c.pos }} />
              </div>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </Link>
          ))}

          <Link to="/en-vivo" className="sx-tile">
            <div className="sx-tile-img sx-live">
              <img
                src={liveThumb}
                alt={isSpanish ? 'Servicio transmitido en vivo' : 'Service streamed live'}
                loading="lazy"
                onError={(e) => {
                  const el = e.target as HTMLImageElement;
                  if (el.src.indexOf(imgEnVivo) === -1) el.src = imgEnVivo;
                }}
              />
              <span className={`sx-onair ${live ? 'is-live' : ''}`}>
                {live && <i aria-hidden="true" />}
                {live ? (isSpanish ? 'En vivo' : 'Live') : (isSpanish ? 'Último servicio' : 'Latest service')}
              </span>
              <span className="sx-play" aria-hidden="true"><Play /></span>
              <span className="sx-bar" aria-hidden="true">
                <Play />
                <span className="sx-track" />
                {latest && latest.dur ? <span>{fmtDur(latest.dur)}</span> : null}
              </span>
            </div>
            <h3>{isSpanish ? 'En Vivo' : 'Live'}</h3>
            <p>
              {isSpanish
                ? 'Únete a nuestros servicios en línea, dondequiera que estés.'
                : 'Join our services online, wherever you are.'}
            </p>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HomeTeasers;
