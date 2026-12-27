import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CustomPhotosState, PhotoEditorTab } from '../../utils/photoStorage';
import { IntroSection } from '../IntroSection';
import { ProfileSection } from '../ProfileSection';
import { CalendarSection } from '../CalendarSection';
import { LocationSection } from '../LocationSection';
import { GallerySection } from '../GallerySection';
import { GuestBookSection } from '../GuestBookSection';
import { RsvpSection } from '../RsvpSection';
import { RsvpFormModal } from '../RsvpFormModal';
import {
  dismissRsvpPopupForToday,
  isRsvpPopupDismissedToday,
  OpeningRsvpPopup,
} from '../OpeningRsvpPopup';
import { SnapSection } from '../SnapSection';
import { EndingSection } from '../EndingSection';
import { KcOpeningOverlay } from './KcOpeningOverlay';
import { KcHeroCover } from './KcHeroCover';
import { KcInterviewSection } from './KcInterviewSection';
import { KcNoticeSection } from './KcNoticeSection';
import { KcMiddleBanner } from './KcMiddleBanner';
import { KcAccountSection } from './KcAccountSection';

interface Format2InvitationProps {
  photos: CustomPhotosState;
  photosReady: boolean;
  guestMode: boolean;
  adminOpen: boolean;
  onToggleGuestMode: () => void;
  onOpenPhotoEditor: (tab?: PhotoEditorTab) => void;
  onOpenAdmin: () => void;
  onShowToast: (msg: string) => void;
}

/**
 * Format 2 — Modeled after https://theirmood.com/card/kcVXiy7cf1
 * Crisp white background (bg_theme_white) + Ink Black emphasis (theme_emp_color_black)
 * Section rhythm follows kcVXiy7cf1's exact orderChange (excluding 피로연 안내):
 * Opening -> v8 Full-bleed Cover -> Intro -> Interview -> Profile -> Calendar/D-Day ->
 * Location (분당 더 바실리움) -> Notice (포토부스·주차) -> 2-col 10:13 Album Gallery ->
 * GuestBook -> Middle Wave Banner -> RSVP -> Swipe Account (신랑·신부 본인 계좌) ->
 * Wedding Snap -> Light-fade Ending Photo
 */
export const Format2Invitation: React.FC<Format2InvitationProps> = ({
  photos,
  photosReady,
  guestMode,
  adminOpen,
  onToggleGuestMode,
  onOpenPhotoEditor,
  onOpenAdmin,
  onShowToast,
}) => {
  const [openingVisible, setOpeningVisible] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('noOpening') !== '1';
  });
  const [openingRsvpOpen, setOpeningRsvpOpen] = useState(false);
  const [rsvpFormOpen, setRsvpFormOpen] = useState(false);
  const hasTriggeredOpeningPopupRef = useRef(false);

  const handleFinishOpening = useCallback(() => {
    setOpeningVisible(false);
  }, []);

  const handleReplayOpening = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setOpeningVisible(true);
  }, []);

  useEffect(() => {
    if (openingVisible) return;
    if (hasTriggeredOpeningPopupRef.current) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1' || adminOpen) {
      return;
    }

    if (isRsvpPopupDismissedToday()) {
      hasTriggeredOpeningPopupRef.current = true;
      return;
    }

    const timer = window.setTimeout(() => {
      hasTriggeredOpeningPopupRef.current = true;
      setOpeningRsvpOpen(true);
    }, 140);

    return () => window.clearTimeout(timer);
  }, [openingVisible, adminOpen]);

  const handleCloseOpeningRsvp = useCallback(() => {
    setOpeningRsvpOpen(false);
  }, []);

  const handleDismissOpeningRsvpToday = useCallback(() => {
    dismissRsvpPopupForToday();
    setOpeningRsvpOpen(false);
  }, []);

  const handleProceedToRsvpForm = useCallback(() => {
    setOpeningRsvpOpen(false);
    setRsvpFormOpen(true);
  }, []);

  const handleOpenRsvpForm = useCallback(() => {
    setRsvpFormOpen(true);
  }, []);

  const handleCloseRsvpForm = useCallback(() => {
    setRsvpFormOpen(false);
  }, []);

  return (
    <>
      <KcOpeningOverlay
        visible={openingVisible}
        onFinish={handleFinishOpening}
      />

      <OpeningRsvpPopup
        open={openingRsvpOpen}
        onClose={handleCloseOpeningRsvp}
        onDismissToday={handleDismissOpeningRsvpToday}
        onProceedToRsvp={handleProceedToRsvpForm}
      />

      <RsvpFormModal
        open={rsvpFormOpen}
        onClose={handleCloseRsvpForm}
        onShowToast={onShowToast}
      />

      {/* 0. v8 Full-Bleed Editorial Cover */}
      <KcHeroCover
        coverPhoto={photos.cover}
        coverPositionY={photos.coverPositionY}
        photosReady={photosReady}
        guestMode={guestMode}
        onOpenPhotoEditor={onOpenPhotoEditor}
      />

      {/* 1. Intro & Parents & Contact */}
      <IntroSection />

      {/* 2. Couple Interview (우리 두 사람의 이야기) */}
      <KcInterviewSection
        interview={photos.interview}
        galleryPhotos={photos.gallery}
        fallbackPhoto={photos.middle}
        guestMode={guestMode}
        onOpenInterviewEditor={() => onOpenPhotoEditor('interview')}
      />

      {/* 3. Groom & Bride Horizontal Profile */}
      <ProfileSection
        groomPhoto={photos.groomProfile}
        bridePhoto={photos.brideProfile}
        groomText={photos.groomText}
        brideText={photos.brideText}
        guestMode={guestMode}
        onOpenProfileEditor={() => onOpenPhotoEditor('profile')}
      />

      {/* 4. Calendar & D-Day */}
      <CalendarSection />

      {/* 5. Location & Transportation (분당 더 바실리움) */}
      <LocationSection onShowToast={onShowToast} />

      {/* 6. Wedding Information (포토부스 · 주차 안내, 피로연 제외) */}
      <KcNoticeSection />

      {/* 7. Wedding Gallery (2-column 10:13 Album) */}
      <GallerySection
        photos={photos.gallery}
        guestMode={guestMode}
        onOpenPhotoEditor={onOpenPhotoEditor}
        variant="album-2col"
      />

      {/* 8. GuestBook */}
      <GuestBookSection onShowToast={onShowToast} />

      {/* 9. Middle Editorial Photo Divider */}
      <KcMiddleBanner
        photo={photos.middle}
        guestMode={guestMode}
        onOpenPhotoEditor={onOpenPhotoEditor}
      />

      {/* 10. RSVP */}
      <RsvpSection
        onShowToast={onShowToast}
        onOpenRsvpForm={handleOpenRsvpForm}
      />

      {/* 11. Swipeable Account Cards (신랑 안상원 · 신부 김화영 계좌만) */}
      <KcAccountSection onShowToast={onShowToast} />

      {/* 12. Wedding Snap */}
      <SnapSection
        previewPhotos={photos.gallery}
        onShowToast={onShowToast}
        variant="kc"
      />

      {/* 13. Light-fade Ending Photo & Share */}
      <EndingSection
        endingPhoto={photos.ending}
        guestMode={guestMode}
        variant="kc"
        onReplayOpening={handleReplayOpening}
        onToggleGuestMode={onToggleGuestMode}
        onOpenPhotoEditor={onOpenPhotoEditor}
        onOpenAdmin={onOpenAdmin}
        onShowToast={onShowToast}
      />
    </>
  );
};
