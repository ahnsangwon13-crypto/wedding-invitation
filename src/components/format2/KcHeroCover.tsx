import React, { useEffect, useRef } from 'react';
import { Camera } from 'lucide-react';
import { WEDDING_DATA } from '../../data/weddingData';
import { PhotoEditorTab } from '../../utils/photoStorage';

interface KcHeroCoverProps {
  coverPhoto: string;
  coverPositionY: number;
  photosReady?: boolean;
  guestMode: boolean;
  onOpenPhotoEditor: (tab?: PhotoEditorTab) => void;
}

const SNOW_SPECKS = [
  { left: '10%', delay: '0s', duration: '12s', size: 4 },
  { left: '24%', delay: '2.1s', duration: '14s', size: 3 },
  { left: '41%', delay: '0.9s', duration: '11.5s', size: 5 },
  { left: '58%', delay: '3.4s', duration: '13s', size: 3.5 },
  { left: '74%', delay: '1.6s', duration: '12.5s', size: 4.5 },
  { left: '89%', delay: '2.8s', duration: '15s', size: 3 },
];

export const KcHeroCover: React.FC<KcHeroCoverProps> = ({
  coverPhoto,
  coverPositionY,
  photosReady = true,
  guestMode,
  onOpenPhotoEditor,
}) => {
  const { couple, date, venue } = WEDDING_DATA;
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      if (window.scrollY <= 1) {
        stageEl.style.setProperty('--kc-photo-y', '0px');
        stageEl.style.setProperty('--kc-text-y', '0px');
        stageEl.style.setProperty('--kc-text-opacity', '1');
        return;
      }

      const rect = stageEl.getBoundingClientRect();
      const stageHeight = rect.height || 600;
      // How far the hero has scrolled past the top of the viewport (0 .. stageHeight)
      const scrolled = Math.min(Math.max(-rect.top, 0), stageHeight);
      const progress = scrolled / stageHeight;

      // Photo layer drifts DOWN as user scrolls down (curtain/depth parallax)
      const photoShiftY = scrolled * 0.48;
      // Foreground script & date layer glides UP independently on its own layer
      const textShiftY = -scrolled * 0.3;
      const textOpacity = Math.max(0.2, 1 - progress * 0.65);

      stageEl.style.setProperty('--kc-photo-y', `${photoShiftY.toFixed(1)}px`);
      stageEl.style.setProperty('--kc-text-y', `${textShiftY.toFixed(1)}px`);
      stageEl.style.setProperty('--kc-text-opacity', textOpacity.toFixed(3));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <header className="kc-hero-cover">
      {/* Authentic v8 Full-bleed Layered Parallax Stage */}
      <div className="kc-v8-stage" ref={stageRef}>
        {/* Layer 1: Background Photo Layer (glides downward on scroll) */}
        <div className="kc-v8-photo-layer">
          <img
            src={coverPhoto}
            alt="신랑 안상원, 신부 김화영 웨딩 표지 사진"
            className={`kc-v8-photo ${photosReady ? '' : 'is-loading'}`}
            style={{ objectPosition: `50% ${coverPositionY}%` }}
          />
        </div>

        {/* Delicate floating snow particles */}
        <div className="kc-v8-particles" aria-hidden="true">
          {SNOW_SPECKS.map((spec, idx) => (
            <span
              key={idx}
              className="kc-v8-particle"
              style={{
                left: spec.left,
                width: spec.size,
                height: spec.size,
                animationDelay: spec.delay,
                animationDuration: spec.duration,
              }}
            />
          ))}
        </div>

        {/* Soft bottom gradient for crisp white typography readability */}
        <div className="kc-v8-scrim" aria-hidden="true" />

        {!guestMode && (
          <button
            type="button"
            className="kc-cover-edit-btn"
            onClick={() => onOpenPhotoEditor('cover')}
          >
            <Camera size={13} />
            <span>표지 사진 변경</span>
          </button>
        )}

        {/* Layer 2: Foreground Typography Layer (glides upward on scroll) */}
        <div className="kc-v8-txt-inner">
          <div className="kc-v8-txt-top" aria-label="Getting Married">
            <span className="kc-v8-script kc-v8-script-line1">Getting</span>
            <span className="kc-v8-script kc-v8-script-line2">Married</span>
          </div>
          <div className="kc-v8-txt-bottom">
            <span>9TH</span>
            <span>MAY</span>
            <span>2027</span>
          </div>
        </div>
      </div>

      {/* Crisp Monochrome Editorial Meta Strip (glides over cover photo) */}
      <div className="kc-hero-footer">
        <div className="kc-hero-names">
          <span className="kc-hero-name">{couple.groom.fullName}</span>
          <span className="kc-hero-sep" aria-hidden="true" />
          <span className="kc-hero-name">{couple.bride.fullName}</span>
        </div>
        <p className="kc-hero-datetime">{date.formattedFull}</p>
        <p className="kc-hero-venue">{venue.name}</p>
      </div>
    </header>
  );
};
