import React, { useEffect, useState } from 'react';
import { WEDDING_DATA } from '../../data/weddingData';

interface KcOpeningOverlayProps {
  visible: boolean;
  onFinish: () => void;
}

export const KcOpeningOverlay: React.FC<KcOpeningOverlayProps> = ({
  visible,
  onFinish,
}) => {
  const [fading, setFading] = useState(false);
  const { couple, date } = WEDDING_DATA;

  useEffect(() => {
    if (!visible) return;
    setFading(false);

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 1500);

    const endTimer = window.setTimeout(() => {
      onFinish();
    }, 2200);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
    };
  }, [visible, onFinish]);

  if (!visible) return null;

  return (
    <div
      className={`kc-opening-overlay ${fading ? 'is-fading' : ''}`}
      role="presentation"
      onClick={() => {
        setFading(true);
        window.setTimeout(onFinish, 320);
      }}
    >
      <div className="kc-opening-inner">
        <span className="kc-opening-eyebrow">INVITATION</span>
        <p className="kc-opening-script">The Wedding Day</p>
        <div className="kc-opening-line" />
        <p className="kc-opening-names">
          {couple.groom.fullName}
          <span className="kc-opening-heart">♥</span>
          {couple.bride.fullName}
        </p>
        <p className="kc-opening-date">{date.formattedDot}</p>
        <span className="kc-opening-skip">화면을 터치하면 바로 이동합니다</span>
      </div>
    </div>
  );
};
