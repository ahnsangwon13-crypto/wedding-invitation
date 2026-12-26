import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Images,
  X,
} from 'lucide-react';
import { GalleryPhotoItem, PhotoEditorTab } from '../utils/photoStorage';
import { FadeInSection } from './FadeInSection';
import { ModalPortal } from './ModalPortal';

interface GallerySectionProps {
  photos: GalleryPhotoItem[];
  guestMode: boolean;
  onOpenPhotoEditor: (tab?: PhotoEditorTab) => void;
  variant?: 'grid-3col' | 'album-2col';
}

export const GallerySection: React.FC<GallerySectionProps> = ({
  photos,
  guestMode,
  onOpenPhotoEditor,
  variant = 'grid-3col',
}) => {
  const [expanded, setExpanded] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const initialVisibleCount = variant === 'album-2col' ? 4 : 6;
  const hasMore = photos.length > initialVisibleCount;
  const visiblePhotos = expanded
    ? photos
    : photos.slice(0, initialVisibleCount);

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length
        );
      }
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % photos.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, photos.length]);

  const goPrev = () => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev - 1 + photos.length) % photos.length
    );
  };

  const goNext = () => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev + 1) % photos.length
    );
  };

  return (
    <FadeInSection className="section gallery-section" id="gallery">
      <div className="section-header">
        <span className="section-eng">GALLERY</span>
        <h2 className="section-title">웨딩 갤러리</h2>
      </div>

      {!guestMode && (
        <div className="gallery-edit-bar">
          <button
            type="button"
            className="mini-chip-btn accent"
            onClick={() => onOpenPhotoEditor('gallery')}
          >
            <Images size={13} />
            <span>갤러리 사진 추가 · 교체 ({photos.length}장)</span>
          </button>
        </div>
      )}

      <div
        className={`gallery-grid ${
          variant === 'album-2col' ? 'is-album-2col' : ''
        }`}
      >
        {visiblePhotos.map((photo, idx) => (
          <button
            key={photo.id}
            type="button"
            className="gallery-tile"
            onClick={() => setActiveIndex(idx)}
            aria-label={`웨딩 사진 ${idx + 1} 크게 보기`}
          >
            <img
              src={photo.src}
              alt={photo.caption || `웨딩 사진 ${idx + 1}`}
              loading="lazy"
            />
          </button>
        ))}
      </div>

      {hasMore && (
        <button
          type="button"
          className="gallery-more-btn"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? (
            <>
              <span>접기</span>
              <ChevronUp size={15} />
            </>
          ) : (
            <>
              <span>사진 더보기 (+{photos.length - initialVisibleCount})</span>
              <ChevronDown size={15} />
            </>
          )}
        </button>
      )}

      {activeIndex !== null && photos[activeIndex] && (
        <ModalPortal>
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="사진 크게 보기"
          onClick={() => setActiveIndex(null)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const delta = e.changedTouches[0].clientX - touchStartX.current;
            if (delta > 45) goPrev();
            if (delta < -45) goNext();
            touchStartX.current = null;
          }}
        >
          <div className="lightbox-top" onClick={(e) => e.stopPropagation()}>
            <span className="lightbox-counter">
              {activeIndex + 1} / {photos.length}
            </span>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setActiveIndex(null)}
              aria-label="닫기"
            >
              <X size={22} />
            </button>
          </div>

          <div
            className="lightbox-stage"
            onClick={(e) => e.stopPropagation()}
          >
            {photos.length > 1 && (
              <button
                type="button"
                className="lightbox-arrow left"
                onClick={goPrev}
                aria-label="이전 사진"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            <img
              src={photos[activeIndex].src}
              alt={photos[activeIndex].caption || `웨딩 사진 ${activeIndex + 1}`}
              className="lightbox-img"
            />

            {photos.length > 1 && (
              <button
                type="button"
                className="lightbox-arrow right"
                onClick={goNext}
                aria-label="다음 사진"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>
        </div>
        </ModalPortal>
      )}
    </FadeInSection>
  );
};
