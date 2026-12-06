import React from 'react';
import { MapPin } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

const MAPS = 'https://www.google.com/maps/dir/?api=1&destination=2560+S.+Elm+Ave,+Sanford,+FL+32773';

/* Santuario: service times in a slanted navy band with large gold times. */
const Services = () => {
  const { t, isSpanish } = useLanguage();

  const days = [
    { day: t('services.sunday'), time: '10:00 AM', what: t('services.mainService') },
    {
      day: t('services.thursday'),
      time: '7:30 PM',
      what: isSpanish ? 'Estudio bíblico, oración y alabanza' : 'Bible study, prayer and praise',
    },
    {
      day: t('services.friday'),
      time: '7:30 PM',
      what: isSpanish ? 'Servicio de jóvenes, adoración y Palabra' : 'Youth service, worship and the Word',
    },
  ];

  return (
    <section id="services" className="sx-sec sx-times">
      <div className="sx-wrap">
        <h2 className="sx-h2">{isSpanish ? 'Te esperamos esta semana' : 'Join us this week'}</h2>
        <p className="sx-lead">{t('services.description')}</p>

        <div className="sx-days">
          {days.map((d) => (
            <div key={d.day} className="sx-day">
              <h3>{d.day}</h3>
              <div className="sx-time">{d.time}</div>
              <p>{d.what}</p>
            </div>
          ))}
        </div>

        <div className="sx-addr">
          <div className="sx-pin">
            <MapPin aria-hidden="true" />
            <div>
              <b>2560 S. Elm Ave., Sanford, FL 32773</b>
              <small>{t('services.locationDesc')}</small>
            </div>
          </div>
          <a className="sx-btn sx-btn-gold" href={MAPS} target="_blank" rel="noopener noreferrer">
            {isSpanish ? 'Cómo llegar' : 'Get directions'}
          </a>
        </div>
      </div>
    </section>
  );
};

export default Services;
