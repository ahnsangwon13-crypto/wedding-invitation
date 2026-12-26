import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WEDDING_DATA } from '../../data/weddingData';

interface KcOpeningOverlayProps {
  visible: boolean;
  onFinish: () => void;
}

export const KcOpeningOverlay: React.FC<KcOpeningOverlayProps> = ({
  visible,
  onFinish,
}) => {
  const [fading, setFading] = useState(false);
  const { couple, date } = WEDDING_DATA;
  const onFinishRef = useRef(onFinish);
  const finishedRef = useRef(false);
  const dismissTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishRef.current();
  }, []);

  const dismissImmediately = useCallback(() => {
    setFading(true);
    if (dismissTimerRef.current !== null) {
      window.clearTimeout(dismissTimerRef.current);
    }
    dismissTimerRef.current = window.setTimeout(() => {
      finishOnce();
    }, 220);
  }, [finishOnce]);

  useEffect(() => {
    if (!visible) return;
    finishedRef.current = false;
    setFading(false);

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 1350);

    const endTimer = window.setTimeout(() => {
      finishOnce();
    }, 2000);

    // Hard safety timeout so the fixed overlay can never remain stuck on mobile WebViews
    const safetyTimer = window.setTimeout(() => {
      setFading(true);
      finishOnce();
    }, 2800);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
      window.clearTimeout(safetyTimer);
      if (dismissTimerRef.current !== null) {
        window.clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
    };
  }, [visible, finishOnce]);

  if (!visible) return null;

  return (
    <div
      className={`kc-opening-overlay ${fading ? 'is-fading' : ''}`}
      role="presentation"
      onClick={dismissImmediately}
      onTouchStart={dismissImmediately}
      onPointerDown={dismissImmediately}
      onWheel={dismissImmediately}
    >
      <div className="kc-opening-inner">
        <span className="kc-opening-eyebrow">INVITATION</span>
        <p className="kc-opening-script">The Wedding Day</p>
        <div className="kc-opening-line" />
        <p className="kc-opening-names">
          {couple.groom.fullName}
          <span className="kc-opening-heart">♥</span>
          {couple.bride.fullName}
        </p>
        <p className="kc-opening-date">{date.formattedDot}</p>
        <span className="kc-opening-skip">화면을 터치하면 바로 이동합니다</span>
      </div>
    </div>
  );
};
