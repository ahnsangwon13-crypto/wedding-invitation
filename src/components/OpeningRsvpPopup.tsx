import React, { useEffect } from 'react';
import { CalendarDays, MapPin, X } from 'lucide-react';
import { ModalPortal } from './ModalPortal';

export const RSVP_POPUP_DISMISSED_DATE_KEY =
  'wedding-rsvp-popup-dismissed-date';

export function getLocalTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isRsvpPopupDismissedToday(): boolean {
  try {
    return (
      window.localStorage.getItem(RSVP_POPUP_DISMISSED_DATE_KEY) ===
      getLocalTodayDateString()
    );
  } catch {
    return false;
  }
}

export function dismissRsvpPopupForToday(): void {
  try {
    window.localStorage.setItem(
      RSVP_POPUP_DISMISSED_DATE_KEY,
      getLocalTodayDateString()
    );
  } catch {
    // Ignore storage errors in restricted WebViews
  }
}

export interface OpeningRsvpPopupProps {
  open: boolean;
  onClose: () => void;
  onDismissToday: () => void;
  onProceedToRsvp: () => void;
}

export const OpeningRsvpPopup: React.FC<OpeningRsvpPopupProps> = ({
  open,
  onClose,
  onDismissToday,
  onProceedToRsvp,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <ModalPortal>
      <div
        className="rsvp-opening-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rsvp-opening-title"
        onClick={onClose}
      >
        <div
          className="rsvp-opening-card"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="rsvp-opening-close"
            onClick={onClose}
            aria-label="닫기"
          >
            <X size={21} strokeWidth={1.5} />
          </button>

          <h2 id="rsvp-opening-title" className="rsvp-opening-title">
            참석 의사 전달
          </h2>

          <div className="rsvp-opening-icon" aria-hidden="true">
            <svg
              width="56"
              height="32"
              viewBox="0 0 56 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Left person silhouette (soft warm-neutral light gray) */}
              <circle cx="17" cy="9.5" r="4.6" fill="#C7C4C1" />
              <path
                d="M7.5 26.2C7.5 21.4 11.7 17.8 17 17.8C22.3 17.8 26.5 21.4 26.5 26.2C26.5 27.6 25.4 28.6 24 28.6H10C8.6 28.6 7.5 27.6 7.5 26.2Z"
                fill="#C7C4C1"
              />
              {/* Right person silhouette (deeper warm-neutral gray) */}
              <circle cx="34" cy="9.5" r="4.6" fill="#8C8986" />
              <path
                d="M24.5 26.2C24.5 21.4 28.7 17.8 34 17.8C39.3 17.8 43.5 21.4 43.5 26.2C43.5 27.6 42.4 28.6 41 28.6H27C25.6 28.6 24.5 27.6 24.5 26.2Z"
                fill="#8C8986"
              />
              {/* Crisp checkmark at upper-right */}
              <path
                d="M44.2 13.8L46.4 16L50.8 11.2"
                stroke="#8C8986"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <p className="rsvp-opening-message">
            특별한 날 축하의 마음으로 참석해주시는 모든 분들을 한 분 한 분 더욱
            귀하게 모실 수 있도록, 아래 버튼으로 신랑 &amp; 신부에게 꼭 참석여부
            전달을 부탁드립니다.
          </p>

          <hr className="rsvp-opening-divider" />

          <ul className="rsvp-opening-info">
            <li className="rsvp-opening-info-row">
              <CalendarDays
                size={18}
                strokeWidth={1.5}
                className="rsvp-opening-info-icon"
                aria-hidden="true"
              />
              <span>2027.05.09 (일) 오후 1시 30분</span>
            </li>
            <li className="rsvp-opening-info-row">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="rsvp-opening-info-icon"
                aria-hidden="true"
              >
                <path d="M12 3L6 8.5V20H18V8.5L12 3Z" />
                <path d="M6 12L3 14V20H6" />
                <path d="M18 12L21 14V20H18" />
                <path d="M10 20V14.5C10 13.4 10.9 12.5 12 12.5C13.1 12.5 14 13.4 14 14.5V20" />
              </svg>
              <span>분당 더 바실리움</span>
            </li>
            <li className="rsvp-opening-info-row">
              <MapPin
                size={18}
                strokeWidth={1.5}
                className="rsvp-opening-info-icon"
                aria-hidden="true"
              />
              <span>경기도 성남시 분당구 양현로 322</span>
            </li>
          </ul>

          <hr className="rsvp-opening-divider rsvp-opening-divider-bottom" />

          <div className="rsvp-opening-actions">
            <button
              type="button"
              className="rsvp-opening-dismiss-btn"
              onClick={onDismissToday}
            >
              오늘 하루 보지 않기
            </button>
            <button
              type="button"
              className="rsvp-opening-cta-btn"
              onClick={onProceedToRsvp}
            >
              참석의사 전달하기
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
