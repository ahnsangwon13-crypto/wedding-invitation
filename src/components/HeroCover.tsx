import React from 'react';
import { Camera } from 'lucide-react';
import { WEDDING_DATA } from '../data/weddingData';
import { PhotoEditorTab } from '../utils/photoStorage';

interface HeroCoverProps {
  coverPhoto: string;
  coverPositionY: number;
  guestMode: boolean;
  onOpenPhotoEditor: (tab?: PhotoEditorTab) => void;
}

const PETALS = [
  { left: '8%', delay: '0s', duration: '11s', size: 6 },
  { left: '21%', delay: '2.4s', duration: '13s', size: 5 },
  { left: '36%', delay: '1.1s', duration: '10.5s', size: 7 },
  { left: '54%', delay: '3.8s', duration: '12.5s', size: 5 },
  { left: '72%', delay: '0.7s', duration: '11.5s', size: 6 },
  { left: '88%', delay: '2.9s', duration: '13.5s', size: 5 },
];

export const HeroCover: React.FC<HeroCoverProps> = ({
  coverPhoto,
  coverPositionY,
  guestMode,
  onOpenPhotoEditor,
}) => {
  const { couple, date, venue } = WEDDING_DATA;

  return (
    <header className="hero-cover">
      <div className="hero-petals" aria-hidden="true">
        {PETALS.map((petal, idx) => (
          <span
            key={idx}
            className="hero-petal"
            style={{
              left: petal.left,
              width: petal.size,
              height: petal.size,
              animationDelay: petal.delay,
              animationDuration: petal.duration,
            }}
          />
        ))}
      </div>

      <div className="hero-top-header">
        <p className="hero-eyebrow">THE WEDDING DAY</p>
        <div className="hero-date-hero">
          <span className="hero-date-num">2027</span>
          <span className="hero-date-sep">/</span>
          <span className="hero-date-num">05</span>
          <span className="hero-date-sep">/</span>
          <span className="hero-date-num">09</span>
        </div>
        <p className="hero-weekday">SUNDAY · 1:30 PM</p>
      </div>

      <div className="hero-photo-frame">
        <div className="hero-photo-inner">
          <img
            src={coverPhoto}
            alt="신랑 안상원, 신부 김화영 웨딩 표지 사진"
            className="hero-photo-img"
            style={{ objectPosition: `50% ${coverPositionY}%` }}
          />
          {!guestMode && (
            <button
              type="button"
              className="photo-quick-edit-btn"
              onClick={() => onOpenPhotoEditor('cover')}
            >
              <Camera size={14} />
              <span>표지 사진 변경</span>
            </button>
          )}
        </div>
      </div>

      <div className="hero-names-block">
        <div className="hero-names-row">
          <span className="hero-name">{couple.groom.fullName}</span>
          <span className="hero-amp">&amp;</span>
          <span className="hero-name">{couple.bride.fullName}</span>
        </div>

        <div className="hero-divider" />

        <p className="hero-meta-date">{date.formattedFull}</p>
        <p className="hero-meta-venue">{venue.name}</p>
      </div>
    </header>
  );
};
