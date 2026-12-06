import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

/* Santuario: scripture on deep navy, entered through a wide curve. */
const GivingCTA = () => {
  const { isSpanish } = useLanguage();
  return (
    <section className="sx-give">
      <svg className="sx-curve" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 70C360 10 1080 10 1440 70Z" />
      </svg>
      <div className="sx-wrap sx-give-in">
        <p className="sx-verse">
          {isSpanish
            ? '"Cada uno dé como propuso en su corazón... porque Dios ama al dador alegre."'
            : '"Each one must give as he has decided in his heart... for God loves a cheerful giver."'}
        </p>
        <p className="sx-ref">{isSpanish ? '2 Corintios 9:7' : '2 Corinthians 9:7'}</p>
        <Link to="/dar" className="sx-btn sx-btn-gold">
          {isSpanish ? 'Diezmos y Ofrendas' : 'Tithes & Offerings'}
        </Link>
      </div>
    </section>
  );
};

export default GivingCTA;
