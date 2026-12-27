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

const BLOSSOM_PETALS = [
  { left: '6%', delay: '0s', duration: '11.5s', size: 13, sway: '22px', color: '#FFD8E2', alt: false },
  { left: '16%', delay: '3.2s', duration: '13.5s', size: 10, sway: '-18px', color: '#FFE9EF', alt: true },
  { left: '27%', delay: '1.1s', duration: '10.8s', size: 14, sway: '26px', color: '#FBC7D5', alt: false },
  { left: '38%', delay: '4.8s', duration: '14.2s', size: 11, sway: '-24px', color: '#FFF0F4', alt: true },
  { left: '49%', delay: '2.0s', duration: '12.0s', size: 13, sway: '20px', color: '#FFD5E0', alt: false },
  { left: '60%', delay: '6.1s', duration: '13.0s', size: 10, sway: '-20px', color: '#FCD0DC', alt: true },
  { left: '71%', delay: '0.6s', duration: '11.2s', size: 14, sway: '24px', color: '#FFE5EC', alt: false },
  { left: '81%', delay: '3.9s', duration: '13.8s', size: 11, sway: '-22px', color: '#FBC6D4', alt: true },
  { left: '91%', delay: '1.8s', duration: '12.6s', size: 12, sway: '-16px', color: '#FFEDF2', alt: false },
  { left: '21%', delay: '7.4s', duration: '12.4s', size: 12, sway: '18px', color: '#FFD9E3', alt: true },
  { left: '66%', delay: '8.5s', duration: '11.8s', size: 11, sway: '-25px', color: '#FFE4EB', alt: false },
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

        {/* Delicate fluttering cherry-blossom petals for a May spring wedding */}
        <div className="kc-v8-particles" aria-hidden="true">
          {BLOSSOM_PETALS.map((petal, idx) => (
            <span
              key={idx}
              className={`kc-v8-petal ${petal.alt ? 'is-alt' : ''}`}
              style={
                {
                  left: petal.left,
                  width: petal.size,
                  height: petal.size,
                  animationDelay: petal.delay,
                  animationDuration: petal.duration,
                  '--petal-sway': petal.sway,
                } as React.CSSProperties
              }
            >
              <svg viewBox="0 0 24 24" className="kc-v8-petal-svg">
                <path
                  d="M12 22 C8 19 4 14.5 4.5 9.5 C5 5.2 8.2 2.5 10.6 3.5 C11.3 3.8 11.8 4.8 12 5.7 C12.2 4.8 12.7 3.8 13.4 3.5 C15.8 2.5 19 5.2 19.5 9.5 C20 14.5 16 19 12 22 Z"
                  fill={petal.color}
                />
              </svg>
            </span>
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
