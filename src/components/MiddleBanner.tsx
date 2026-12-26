import React from 'react';
import { WEDDING_DATA } from '../data/weddingData';
import { FadeInSection } from './FadeInSection';

interface MiddleBannerProps {
  photo: string;
}

export const MiddleBanner: React.FC<MiddleBannerProps> = ({ photo }) => {
  return (
    <FadeInSection className="middle-banner-section">
      <div className="middle-banner-wrap">
        <svg
          className="middle-wave middle-wave-top"
          viewBox="0 0 430 34"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,0 L430,0 L430,18 Q322,36 215,18 T0,18 Z" />
        </svg>

        <img
          src={photo}
          alt="웨딩 감성 배너"
          className="middle-banner-img"
        />
        <div className="middle-banner-scrim" />
        <div className="middle-banner-text">
          {WEDDING_DATA.middleBanner.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>

        <svg
          className="middle-wave middle-wave-bottom"
          viewBox="0 0 430 34"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,34 L430,34 L430,16 Q322,-2 215,16 T0,16 Z" />
        </svg>
      </div>
    </FadeInSection>
  );
};
