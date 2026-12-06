import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useSiteImage } from '../hooks/useSiteContent';

/* Santuario: photo beside a short invitation to the events calendar. */
const HomeEvents = () => {
  const { isSpanish } = useLanguage();
  const img = useSiteImage('home_events_image', '/images/home/eventos.webp');
  return (
    <section className="sx-sec sx-events">
      <div className="sx-wrap sx-events-grid">
        <div className="sx-events-img">
          <img
            src={img}
            alt={isSpanish ? 'Alabanza con banderas en un servicio especial' : 'Worship with flags at a special service'}
            loading="lazy"
          />
        </div>
        <div>
          <h2 className="sx-h2">
            {isSpanish ? 'Hay algo para ti este mes' : 'There is something for you this month'}
          </h2>
          <p className="sx-lead">
            {isSpanish
              ? 'Servicios, conferencias, ayunos y encuentros especiales. Descubre todo lo que Dios está haciendo en nuestra familia de fe.'
              : 'Services, conferences, fasts and special gatherings. Discover all that God is doing in our family of faith.'}
          </p>
          <Link to="/eventos" className="sx-btn sx-btn-navy">
            {isSpanish ? 'Ver todos los eventos' : 'View all events'}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HomeEvents;
