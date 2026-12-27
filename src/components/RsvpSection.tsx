import React, { useEffect, useState } from 'react';
import { CalendarCheck, Check } from 'lucide-react';
import { loadLocalRsvps, RSVP_UPDATED_EVENT } from '../utils/cloudSync';
import { FadeInSection } from './FadeInSection';
import { RsvpFormModal } from './RsvpFormModal';

interface RsvpSectionProps {
  onShowToast: (msg: string) => void;
  onOpenRsvpForm?: () => void;
}

export const RsvpSection: React.FC<RsvpSectionProps> = ({
  onShowToast,
  onOpenRsvpForm,
}) => {
  const [localModalOpen, setLocalModalOpen] = useState(false);
  const [submittedCount, setSubmittedCount] = useState<number>(
    () => loadLocalRsvps().length
  );

  useEffect(() => {
    const syncCount = () => {
      setSubmittedCount(loadLocalRsvps().length);
    };
    window.addEventListener(RSVP_UPDATED_EVENT, syncCount);
    return () => window.removeEventListener(RSVP_UPDATED_EVENT, syncCount);
  }, []);

  const handleOpen = () => {
    if (onOpenRsvpForm) {
      onOpenRsvpForm();
    } else {
      setLocalModalOpen(true);
    }
  };

  return (
    <FadeInSection className="section rsvp-section" id="rsvp">
      <div className="section-header">
        <span className="section-eng">R.S.V.P</span>
        <h2 className="section-title">참석 의사 전달</h2>
      </div>

      <div className="rsvp-card">
        <p className="rsvp-desc">
          특별한 날 축하의 마음으로 참석해 주시는 모든 분들을
          <br />
          한 분 한 분 더욱 귀하게 모실 수 있도록
          <br />
          신랑·신부에게 참석 의사를 미리 전해 주세요.
        </p>

        <button
          type="button"
          className="primary-pill-btn"
          onClick={handleOpen}
        >
          <CalendarCheck size={15} />
          <span>참석 의사 전달하기</span>
        </button>

        {submittedCount > 0 && (
          <p className="rsvp-saved-note">
            <Check size={12} /> 이 기기에서 {submittedCount}건의 참석 의사가
            기록되었습니다
          </p>
        )}
      </div>

      {!onOpenRsvpForm && (
        <RsvpFormModal
          open={localModalOpen}
          onClose={() => setLocalModalOpen(false)}
          onShowToast={onShowToast}
        />
      )}
    </FadeInSection>
  );
};
