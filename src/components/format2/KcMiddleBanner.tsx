import React from 'react';
import { Camera } from 'lucide-react';
import { PhotoEditorTab } from '../../utils/photoStorage';
import { FadeInSection } from '../FadeInSection';

interface KcMiddleBannerProps {
  photo: string;
  guestMode: boolean;
  onOpenPhotoEditor: (tab?: PhotoEditorTab) => void;
}

export const KcMiddleBanner: React.FC<KcMiddleBannerProps> = ({
  photo,
  guestMode,
  onOpenPhotoEditor,
}) => {
  return (
    <FadeInSection className="kc-middle-divider-section" id="editorial-divider">
      <div className="kc-divider-header" aria-label="Join us as we become one, 09 May 2027, Sunday PM 1:30">
        <div className="kc-divider-row">
          <span>JOIN US</span>
          <span>AS</span>
          <span>WE</span>
          <span>BECOME ONE</span>
        </div>
        <div className="kc-divider-row">
          <span>09</span>
          <span>MAY</span>
          <span>2027</span>
        </div>
        <div className="kc-divider-row">
          <span>SUNDAY</span>
          <span>PM 1:30</span>
        </div>
      </div>

      <div className="kc-divider-photo-frame">
        <img
          src={photo}
          alt="신랑 안상원, 신부 김화영 웨딩 에디토리얼 사진"
          className="kc-divider-photo"
        />
        {!guestMode && (
          <button
            type="button"
            className="kc-slot-edit-btn"
            onClick={() => onOpenPhotoEditor('divider')}
          >
            <Camera size={12} />
            <span>사진 변경</span>
          </button>
        )}
      </div>

      <div className="kc-divider-footer">
        <div className="kc-divider-date-block">
          <p>9th May</p>
          <p>Sunday PM 1:30</p>
          <p>2027</p>
        </div>

        <p className="kc-divider-script">Wedding invitation</p>

        <p className="kc-divider-couple">
          <span>Ahn Sangwon</span>
          <span className="kc-divider-slash" aria-hidden="true">
            /
          </span>
          <span>Kim Hwayeong</span>
        </p>
      </div>
    </FadeInSection>
  );
};
