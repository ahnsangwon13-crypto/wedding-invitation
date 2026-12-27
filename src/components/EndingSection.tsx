import React, { useEffect, useRef } from 'react';
import {
  Camera,
  Eye,
  ImagePlus,
  Link2,
  RotateCcw,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { WEDDING_DATA } from '../data/weddingData';
import { PhotoEditorTab } from '../utils/photoStorage';
import { FadeInSection } from './FadeInSection';

interface EndingSectionProps {
  endingPhoto: string;
  guestMode: boolean;
  activeFormat?: 1 | 2;
  variant?: 'default' | 'kc';
  onReplayOpening?: () => void;
  onToggleGuestMode: () => void;
  onOpenPhotoEditor: (tab?: PhotoEditorTab) => void;
  onOpenAdmin?: () => void;
  onShowToast: (msg: string) => void;
}

export const EndingSection: React.FC<EndingSectionProps> = ({
  endingPhoto,
  guestMode,
  activeFormat = 1,
  variant = 'default',
  onReplayOpening,
  onToggleGuestMode,
  onOpenPhotoEditor,
  onOpenAdmin,
  onShowToast,
}) => {
  const { couple, date, venue } = WEDDING_DATA;
  const isKc = variant === 'kc';
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
    };
  }, []);

  const handleFooterTap = () => {
    if (!onOpenAdmin) return;
    tapCountRef.current += 1;
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current);
    }
    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      onOpenAdmin();
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 1500);
  };

  const getShareUrl = () =>
    `${window.location.origin}${window.location.pathname}?format=${activeFormat}&guest=1`;

  const copyLink = async () => {
    const shareUrl = getShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      onShowToast(`포맷 ${activeFormat} 청첩장 링크가 복사되었습니다.`);
    } catch {
      onShowToast('링크를 복사할 수 없습니다. 주소창에서 복사해 주세요.');
    }
  };

  const shareNative = async () => {
    const shareUrl = getShareUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `5월 9일 ${couple.groom.fullName} ♥ ${couple.bride.fullName} 결혼합니다.`,
          text: `${date.formattedFull} · ${venue.name}`,
          url: shareUrl,
        });
        return;
      } catch {
        // user canceled or unsupported
      }
    }
    copyLink();
  };

  return (
    <FadeInSection
      className={`ending-section ${isKc ? 'is-kc-ending' : ''}`}
      id="ending"
    >
      {isKc && (
        <div className="kc-ending-editorial-header">
          <div className="kc-ending-editorial-left">
            <span className="kc-ending-hairline" aria-hidden="true" />
            <p className="kc-ending-witness">
              Be our witness
              <br />
              as we start forever.
            </p>
          </div>
          <p className="kc-ending-editorial-date">09 MAY 2027</p>
        </div>
      )}

      <div className="ending-photo-wrap">
        <img src={endingPhoto} alt="웨딩 엔딩 포토" className="ending-photo" />
        <div className="ending-fade-top" aria-hidden="true" />
        <div className="ending-fade-bottom" aria-hidden="true" />
        {isKc && !guestMode && (
          <button
            type="button"
            className="kc-slot-edit-btn kc-ending-edit-btn"
            onClick={() => onOpenPhotoEditor('divider')}
          >
            <Camera size={12} />
            <span>사진 변경</span>
          </button>
        )}
      </div>

      {!isKc && (
        <div className="ending-copy">
          <p className="ending-thanks">
            함께해 주시는 모든 분들의 따뜻한 축복을
            <br />
            오래도록 소중히 간직하겠습니다.
          </p>
          <p className="ending-names">
            {couple.groom.fullName} · {couple.bride.fullName} 드림
          </p>
        </div>
      )}

      <div className={`share-actions ${isKc ? 'is-kc-share' : ''}`}>
        <button type="button" className="share-btn" onClick={copyLink}>
          <Link2 size={15} />
          <span>청첩장 주소 복사</span>
        </button>
        <button type="button" className="share-btn" onClick={shareNative}>
          <Share2 size={15} />
          <span>청첩장 공유하기</span>
        </button>
      </div>

      {!guestMode && (
        <div className="owner-tools-bar">
          {onOpenAdmin && (
            <button
              type="button"
              className="owner-tool-btn"
              onClick={onOpenAdmin}
            >
              <ShieldCheck size={13} />
              <span>관리자 모드</span>
            </button>
          )}
          <button
            type="button"
            className="owner-tool-btn"
            onClick={() => onOpenPhotoEditor('cover')}
          >
            <ImagePlus size={13} />
            <span>사진 편집 스튜디오</span>
          </button>
          <button
            type="button"
            className="owner-tool-btn"
            onClick={onToggleGuestMode}
          >
            <Eye size={13} />
            <span>하객 화면 미리보기</span>
          </button>
          {isKc && onReplayOpening && (
            <button
              type="button"
              className="owner-tool-btn"
              onClick={onReplayOpening}
            >
              <RotateCcw size={13} />
              <span>오프닝 다시 보기</span>
            </button>
          )}
        </div>
      )}

      <footer className="card-footer">
        <p className="footer-brand" onClick={handleFooterTap}>
          SANGWON &amp; HWAYEONG · 2027. 05. 09
        </p>
        {!guestMode && (
          <p className="footer-admin-hint">
            하객 화면에서도 위 문구를 빠르게 3번 누르면 관리자 모드가 열립니다
          </p>
        )}
      </footer>
    </FadeInSection>
  );
};
