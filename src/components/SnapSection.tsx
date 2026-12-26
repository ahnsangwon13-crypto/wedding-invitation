import React from 'react';
import { Camera } from 'lucide-react';
import { WEDDING_DATA } from '../data/weddingData';
import { GalleryPhotoItem } from '../utils/photoStorage';
import { FadeInSection } from './FadeInSection';

interface SnapSectionProps {
  previewPhotos: GalleryPhotoItem[];
  onShowToast: (msg: string) => void;
  variant?: 'default' | 'kc';
}

export const SnapSection: React.FC<SnapSectionProps> = ({
  previewPhotos,
  onShowToast,
  variant = 'default',
}) => {
  const sampleThree = previewPhotos.slice(0, 3);
  const { snapGuide } = WEDDING_DATA;

  return (
    <FadeInSection className="section snap-section" id="snap">
      <div className="section-header">
        <span className="section-eng">WEDDING SNAP</span>
        <h2 className="section-title">우리의 순간을 담아주세요</h2>
      </div>

      {sampleThree.length > 0 && (
        <div className="snap-collage" aria-hidden="true">
          {sampleThree.map((photo, idx) => (
            <div key={photo.id} className={`snap-polaroid card-${idx + 1}`}>
              <img src={photo.src} alt="" />
            </div>
          ))}
        </div>
      )}

      {variant === 'kc' ? (
        <div className="kc-snap-guide">
          <ol className="kc-snap-points">
            {snapGuide.points.map((point, idx) => (
              <li key={idx}>
                <span className="kc-snap-num">0{idx + 1}</span>
                <span>{point}</span>
              </li>
            ))}
          </ol>
          <p className="snap-desc">
            {snapGuide.footer.split('\n').map((line, idx) => (
              <React.Fragment key={idx}>
                {line}
                {idx === 0 && <br />}
              </React.Fragment>
            ))}
          </p>
        </div>
      ) : (
        <p className="snap-desc">
          신랑·신부의 행복한 순간을 담아주세요.
          <br />
          예식 당일 촬영해 주신 소중한 사진들을
          <br />
          신랑·신부에게 공유해 주시면 큰 선물이 됩니다.
        </p>
      )}

      <button
        type="button"
        className="outline-pill-btn"
        onClick={() =>
          onShowToast('예식 당일(2027.05.09)에 스냅 사진 공유 링크가 오픈됩니다.')
        }
      >
        <Camera size={14} />
        <span>예식 당일 사진 공유 안내</span>
      </button>
    </FadeInSection>
  );
};
