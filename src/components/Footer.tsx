import React from 'react';
import { Facebook, Youtube, Music } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

const MAPS = 'https://www.google.com/maps/dir/?api=1&destination=2560+S.+Elm+Ave,+Sanford,+FL+32773';

/* Bienvenida footer: a closing invitation, then a slim navy bar with links. */
const Footer = () => {
  const { t, isSpanish } = useLanguage();
  const year = new Date().getFullYear();

  const links = [
    { to: '/nosotros', label: isSpanish ? 'Nosotros' : 'About Us' },
    { to: '/predicaciones', label: isSpanish ? 'Predicaciones' : 'Sermons' },
    { to: '/ministerios', label: t('nav.ministries') },
    { to: '/eventos', label: t('nav.events') },
    { to: '/conectate', label: isSpanish ? 'Conéctate' : 'Connect' },
    { to: '/dar', label: t('nav.giving') },
  ];

  return (
    <footer className="sx-foot">
      <div className="sx-foot-top">
        <div className="sx-wrap sx-foot-grid">
          <div>
            <h2 className="sx-h2">{isSpanish ? 'Te esperamos el domingo' : 'We hope to see you Sunday'}</h2>
            <p className="sx-lead">
              {isSpanish
                ? 'Servicio principal a las 10:00 AM. Jueves y viernes a las 7:30 PM.'
                : 'Main service at 10:00 AM. Thursday and Friday at 7:30 PM.'}
            </p>
          </div>
          <div className="sx-foot-acts">
            <a className="sx-btn sx-btn-navy" href={MAPS} target="_blank" rel="noopener noreferrer">
              {isSpanish ? 'Cómo llegar' : 'Get directions'}
            </a>
            <Link className="sx-btn sx-btn-line" to="/en-vivo">
              {isSpanish ? 'Ver en vivo' : 'Watch live'}
            </Link>
          </div>
        </div>
      </div>

      <div className="sx-foot-bot">
        <div className="sx-wrap">
          <div className="sx-foot-row">
            <Link className="sx-foot-brand" to="/">
              <img src="/icgg-footer-logo.png" alt="" />
              <b>I.C.G.G.</b>
            </Link>
            <nav className="sx-foot-nav" aria-label={isSpanish ? 'Enlaces del pie de página' : 'Footer links'}>
              {links.map((l) => (
                <Link key={l.to} to={l.to}>{l.label}</Link>
              ))}
            </nav>
            <div className="sx-soc">
              <a href="https://www.facebook.com/irenegraciaygloria" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <Facebook />
              </a>
              <a href="https://www.youtube.com/@iglesiacristianagraciayglo1051" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                <Youtube />
              </a>
              <a href="https://adorahub.bolt.host" target="_blank" rel="noopener noreferrer" aria-label="Adora Hub" title="Adora Hub">
                <Music />
              </a>
            </div>
          </div>
          <div className="sx-foot-meta">
            <a href={MAPS} target="_blank" rel="noopener noreferrer">2560 S. Elm Ave., Sanford, FL 32773</a>
            <a href="mailto:info@icgg.us">info@icgg.us</a>
            <span className="sx-cr">© {year} I.C.G.G. Iglesia Cristiana Gracia y Gloria</span>
            <a href="https://finessemedia.pro" target="_blank" rel="noopener noreferrer">Crafted by Finesse Media</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
