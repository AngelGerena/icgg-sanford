import React from 'react';
import LiveStream from '../components/LiveStream';
import { usePageMeta } from '../hooks/usePageMeta';

/* Galería: the page opens straight into the player, no banner. */
const EnVivo = () => {
  usePageMeta('En Vivo - Iglesia Cristiana Gracia y Gloria', 'Únete a nuestros servicios en vivo. Adora con nosotros dondequiera que estés.');
  return (
    <div className="icgg-page">
      <LiveStream />
    </div>
  );
};
export default EnVivo;
