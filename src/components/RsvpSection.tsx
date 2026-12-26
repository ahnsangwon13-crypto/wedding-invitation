import React, { useEffect, useState } from 'react';
import { CalendarCheck, Check, X } from 'lucide-react';
import { RsvpSubmission } from '../data/weddingData';
import {
  loadLocalRsvps,
  RSVP_UPDATED_EVENT,
  submitRsvp,
} from '../utils/cloudSync';
import { FadeInSection } from './FadeInSection';
import { ModalPortal } from './ModalPortal';

interface RsvpSectionProps {
  onShowToast: (msg: string) => void;
}

export const RsvpSection: React.FC<RsvpSectionProps> = ({ onShowToast }) => {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [side, setSide] = useState<'groom' | 'bride'>('groom');
  const [attending, setAttending] = useState<'yes' | 'no'>('yes');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState(1);
  const [meal, setMeal] = useState<'yes' | 'no' | 'undecided'>('yes');
  const [message, setMessage] = useState('');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!name.trim()) {
      onShowToast('성함을 입력해 주세요.');
      return;
    }

    const entry: RsvpSubmission = {
      id: `rsvp-${Date.now()}`,
      side,
      attending,
      name: name.trim(),
      phone: phone.trim(),
      guests: attending === 'yes' ? guests : 0,
      meal: attending === 'yes' ? meal : 'no',
      message: message.trim(),
      createdAt: new Date().toLocaleDateString('ko-KR'),
    };

    setSubmitting(true);
    try {
      await submitRsvp(entry);
      setSubmittedCount(loadLocalRsvps().length);
    } finally {
      setSubmitting(false);
    }

    setOpen(false);
    setName('');
    setPhone('');
    setGuests(1);
    setMeal('yes');
    setMessage('');
    onShowToast('소중한 참석 의사가 전달되었습니다.');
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
          onClick={() => setOpen(true)}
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

      {open && (
        <ModalPortal>
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="참석 의사 전달"
          onClick={() => setOpen(false)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-eng">R.S.V.P</span>
                <h3 className="modal-title">참석 의사 전달</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setOpen(false)}
                aria-label="닫기"
              >
                <X size={18} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleSubmit}>
              <div className="form-field">
                <label className="form-label">어느 측 하객이신가요?</label>
                <div className="segment-group">
                  <button
                    type="button"
                    className={`segment-btn ${side === 'groom' ? 'is-active' : ''}`}
                    onClick={() => setSide('groom')}
                  >
                    신랑 안상원 측
                  </button>
                  <button
                    type="button"
                    className={`segment-btn ${side === 'bride' ? 'is-active' : ''}`}
                    onClick={() => setSide('bride')}
                  >
                    신부 김화영 측
                  </button>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">참석 여부</label>
                <div className="segment-group">
                  <button
                    type="button"
                    className={`segment-btn ${attending === 'yes' ? 'is-active' : ''}`}
                    onClick={() => setAttending('yes')}
                  >
                    참석할게요
                  </button>
                  <button
                    type="button"
                    className={`segment-btn ${attending === 'no' ? 'is-active' : ''}`}
                    onClick={() => setAttending('no')}
                  >
                    마음으로 축하할게요
                  </button>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="rsvp-name">
                  성함 *
                </label>
                <input
                  id="rsvp-name"
                  type="text"
                  className="form-input"
                  placeholder="성함을 입력해 주세요"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="rsvp-phone">
                  연락처
                </label>
                <input
                  id="rsvp-phone"
                  type="tel"
                  className="form-input"
                  placeholder="010-0000-0000 (선택)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              {attending === 'yes' && (
                <>
                  <div className="form-row-two">
                    <div className="form-field">
                      <label className="form-label" htmlFor="rsvp-guests">
                        참석 인원 (본인 포함)
                      </label>
                      <select
                        id="rsvp-guests"
                        className="form-input"
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n}명
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="rsvp-meal">
                        식사 여부
                      </label>
                      <select
                        id="rsvp-meal"
                        className="form-input"
                        value={meal}
                        onChange={(e) =>
                          setMeal(e.target.value as 'yes' | 'no' | 'undecided')
                        }
                      >
                        <option value="yes">식사 예정</option>
                        <option value="no">식사 안함</option>
                        <option value="undecided">미정</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="form-field">
                <label className="form-label" htmlFor="rsvp-msg">
                  전달 말씀
                </label>
                <textarea
                  id="rsvp-msg"
                  className="form-textarea"
                  rows={2}
                  placeholder="신랑·신부에게 전하고 싶은 말이 있다면 남겨주세요"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="primary-pill-btn full-width"
                disabled={submitting}
              >
                {submitting ? '전달 중...' : '참석 의사 전달하기'}
              </button>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}
    </FadeInSection>
  );
};
