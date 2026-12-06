import React, { useState } from 'react';
import { Heart, Users, Book } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useSiteImage } from '../hooks/useSiteContent';
import BeliefsModal from './BeliefsModal';

/* Thin Latin cross, matching the other line icons. */
const LatinCross = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" {...props}>
    <path d="M12 2v20M6 8h12" />
  </svg>
);

/* Santuario: photo-led about section with a calm row of values. */
const About = () => {
  const { t, isSpanish } = useLanguage();
  const aboutImg = useSiteImage('about_image', '/nuestra-mision.jpg');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const values = [
    { Icon: Heart, title: t('about.love'), text: t('about.loveDesc') },
    { Icon: Users, title: t('about.community'), text: t('about.communityDesc') },
    { Icon: Book, title: t('about.word'), text: t('about.wordDesc') },
    { Icon: LatinCross, title: t('about.faith'), text: t('about.faithDesc') },
  ];

  return (
    <section id="about" className="sx-sec sx-about">
      <div className="sx-wrap">
        <div className="sx-about-grid">
          <img
            src={aboutImg}
            alt={isSpanish ? 'Adoración con banderas durante el servicio' : 'Worship with flags during the service'}
            className="sx-about-img"
          />
          <div>
            <h2 className="sx-h2">
              {isSpanish ? 'Una familia de fe en el corazón de Sanford' : 'A family of faith in the heart of Sanford'}
            </h2>
            <p className="sx-lead">{t('about.description')}</p>
            <h3 className="sx-h3">{t('about.mission')}</h3>
            <p className="sx-p">{t('about.missionText1')}</p>
            <p className="sx-p">{t('about.missionText2')}</p>
            <button type="button" className="sx-textlink" onClick={() => setIsModalOpen(true)}>
              {t('about.beliefs')}
            </button>
          </div>
        </div>

        <div className="sx-values">
          {values.map(({ Icon, title, text }) => (
            <div key={title} className="sx-value">
              <Icon aria-hidden="true" />
              <b>{title}</b>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </div>

      <BeliefsModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
};

export default About;
