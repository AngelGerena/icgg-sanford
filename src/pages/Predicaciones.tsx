import SermonsFeed from '../components/SermonsFeed';
import PageHeader from '../components/PageHeader';
import { Link } from 'react-router-dom';
import { Radio } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { useYouTube } from '../hooks/useYouTube';

const Predicaciones = () => {
  usePageMeta(
    'Predicaciones - Iglesia Cristiana Gracia y Gloria',
    'Mira y escucha las predicaciones de Iglesia Cristiana Gracia y Gloria en Sanford, FL. Mensajes que edifican tu fe.'
  );
  const { isSpanish } = useLanguage();
  const { live } = useYouTube(60000);

  return (
    <div className="icgg-page">
      <PageHeader
        title={isSpanish ? 'Predicaciones' : 'Sermons'}
        subtitle={isSpanish ? 'Mensajes que edifican tu fe' : 'Messages that build your faith'}
      />
      <section className="icgg-sermons-section">
        <div className="icgg-sermons-inner">
          {live && (
            <Link to="/en-vivo" className="icgg-livebar">
              <span className="icgg-pill-live"><span className="icgg-live-dot" />{isSpanish ? 'En vivo' : 'Live'}</span>
              <span className="icgg-livebar-txt">
                <Radio size={15} />
                {isSpanish ? 'Estamos transmitiendo ahora' : 'We are streaming now'}
              </span>
              <span className="icgg-livebar-cta">{isSpanish ? 'Ver ahora' : 'Watch now'}</span>
            </Link>
          )}
          <SermonsFeed />
        </div>
      </section>
    </div>
  );
};

export default Predicaciones;
