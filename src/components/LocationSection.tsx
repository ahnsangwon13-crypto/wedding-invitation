import React, { useState } from 'react';
import { Copy, Navigation, Phone, X, ZoomIn } from 'lucide-react';
import { WEDDING_DATA } from '../data/weddingData';
import { FadeInSection } from './FadeInSection';
import { ModalPortal } from './ModalPortal';

interface LocationSectionProps {
  onShowToast: (msg: string) => void;
}

export const LocationSection: React.FC<LocationSectionProps> = ({
  onShowToast,
}) => {
  const { venue } = WEDDING_DATA;
  const [mapZoomOpen, setMapZoomOpen] = useState(false);

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(venue.roadAddress);
      onShowToast('주소가 복사되었습니다.');
    } catch {
      onShowToast(venue.roadAddress);
    }
  };

  const naverMapUrl = `https://map.naver.com/p/search/${encodeURIComponent(
    '분당 더 바실리움'
  )}`;
  const kakaoMapUrl = `https://map.kakao.com/link/map/${encodeURIComponent(
    '분당 더 바실리움'
  )},${venue.lat},${venue.lng}`;
  const tmapUrl = `https://apis.openapi.sk.com/tmap/app/routes?appKey=&name=${encodeURIComponent(
    '분당 더 바실리움'
  )}&lon=${venue.lng}&lat=${venue.lat}`;

  return (
    <FadeInSection className="section location-section" id="location">
      <div className="section-header">
        <span className="section-eng">LOCATION</span>
        <h2 className="section-title">오시는 길</h2>
      </div>

      <div className="venue-headline">
        <h3 className="venue-name">{venue.name}</h3>
        <p className="venue-address">{venue.roadAddress}</p>
        <p className="venue-address-sub">{venue.jibunAddress}</p>

        <div className="venue-quick-actions">
          <button
            type="button"
            className="mini-chip-btn"
            onClick={copyAddress}
          >
            <Copy size={12} />
            <span>주소 복사</span>
          </button>
          <a
            href={`tel:${venue.tel.replace(/-/g, '')}`}
            className="mini-chip-btn"
          >
            <Phone size={12} />
            <span>{venue.tel}</span>
          </a>
        </div>
      </div>

      {/* Venue Sketch Map Photo */}
      <button
        type="button"
        className="location-map-photo-btn"
        onClick={() => setMapZoomOpen(true)}
        aria-label="분당 더 바실리움 약도 크게 보기"
      >
        <img
          src="./photos/location-map.png"
          alt="분당 더 바실리움 오시는 길 약도"
          className="location-map-photo"
        />
        <span className="location-map-zoom-bar">
          <ZoomIn size={12} />
          <span>이미지를 누르면 약도를 크게 볼 수 있어요</span>
        </span>
      </button>

      {/* Navigation App Bar */}
      <div className="nav-app-bar">
        <a
          href={naverMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="nav-app-btn"
        >
          <span className="nav-dot naver" />
          <span>네이버 지도</span>
        </a>
        <a
          href={kakaoMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="nav-app-btn"
        >
          <span className="nav-dot kakao" />
          <span>카카오맵</span>
        </a>
        <a
          href={tmapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="nav-app-btn"
        >
          <Navigation size={12} className="nav-tmap-icon" />
          <span>티맵</span>
        </a>
      </div>

      {/* Transportation Details */}
      <div className="transport-list">
        {venue.transport.map((block) => (
          <div key={block.category} className="transport-block">
            <h4 className="transport-category">{block.category}</h4>
            <div className="transport-items">
              {block.items.map((item, idx) => (
                <p
                  key={idx}
                  className={`transport-item ${item.sub ? 'is-sub' : ''}`}
                >
                  {item.dotColor && (
                    <span
                      className="transport-dot"
                      style={{ backgroundColor: item.dotColor }}
                    />
                  )}
                  <span>{item.text}</span>
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Full-size Map Zoom Lightbox */}
      {mapZoomOpen && (
        <ModalPortal>
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="약도 크게 보기"
          onClick={() => setMapZoomOpen(false)}
        >
          <div className="lightbox-top" onClick={(e) => e.stopPropagation()}>
            <span className="lightbox-counter">분당 더 바실리움 오시는 길</span>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setMapZoomOpen(false)}
              aria-label="닫기"
            >
              <X size={22} />
            </button>
          </div>
          <div className="lightbox-stage" onClick={(e) => e.stopPropagation()}>
            <img
              src="./photos/location-map.png"
              alt="분당 더 바실리움 오시는 길 약도"
              className="lightbox-img map-zoom-img"
            />
          </div>
        </div>
        </ModalPortal>
      )}
    </FadeInSection>
  );
};
