import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EyeOff, ImagePlus } from 'lucide-react';
import { BgmToggle } from './components/BgmToggle';
import { HeroCover } from './components/HeroCover';
import { IntroSection } from './components/IntroSection';
import { MiddleBanner } from './components/MiddleBanner';
import { ProfileSection } from './components/ProfileSection';
import { CalendarSection } from './components/CalendarSection';
import { RsvpSection } from './components/RsvpSection';
import { LocationSection } from './components/LocationSection';
import { GallerySection } from './components/GallerySection';
import { GuestBookSection } from './components/GuestBookSection';
import { AccountSection } from './components/AccountSection';
import { SnapSection } from './components/SnapSection';
import { EndingSection } from './components/EndingSection';
import { PhotoEditorModal } from './components/PhotoEditorModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { Format2Invitation } from './components/format2/Format2Invitation';
import {
  clearCustomPhotos,
  CustomPhotosState,
  DEFAULT_PHOTOS_STATE,
  loadCustomPhotos,
  PhotoEditorTab,
  saveCustomPhotos,
} from './utils/photoStorage';
import {
  fetchCloudPhotos,
  isCloudConfigured,
  pushCloudPhotos,
} from './utils/cloudSync';

export type InvitationFormat = 1 | 2;

function getInitialFormat(): InvitationFormat {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('format');
  if (raw === '1') return 1;
  return 2; // Default to Format 2 (kcVXiy7cf1)
}

export const App: React.FC = () => {
  const [activeFormat, setActiveFormat] =
    useState<InvitationFormat>(getInitialFormat);
  const [photos, setPhotos] = useState<CustomPhotosState>(DEFAULT_PHOTOS_STATE);
  const [photosReady, setPhotosReady] = useState<boolean>(
    () => !isCloudConfigured()
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<PhotoEditorTab>('cover');
  const [adminOpen, setAdminOpen] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('admin') === '1';
  });
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('guest') === '1';
  });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const cloudPushTimer = useRef<number | null>(null);
  const latestPhotosRef = useRef<CustomPhotosState>(DEFAULT_PHOTOS_STATE);
  const hasUserEditedRef = useRef(false);

  const loadAllPhotos = useCallback(async () => {
    const revealTimer = window.setTimeout(() => {
      setPhotosReady(true);
    }, 700);

    const localLoaded = await loadCustomPhotos();
    if (!hasUserEditedRef.current) {
      const hasCustomLocal =
        localLoaded.cover !== DEFAULT_PHOTOS_STATE.cover ||
        localLoaded.coverPositionY !== DEFAULT_PHOTOS_STATE.coverPositionY;
      if (hasCustomLocal) {
        latestPhotosRef.current = localLoaded;
        setPhotos(localLoaded);
        setPhotosReady(true);
      }
    }

    if (isCloudConfigured()) {
      const cloudLoaded = await fetchCloudPhotos();
      if (cloudLoaded && !hasUserEditedRef.current) {
        if (
          JSON.stringify(cloudLoaded) !==
          JSON.stringify(latestPhotosRef.current)
        ) {
          latestPhotosRef.current = cloudLoaded;
          setPhotos(cloudLoaded);
          saveCustomPhotos(cloudLoaded).catch(() => {});
        }
      }
    }

    window.clearTimeout(revealTimer);
    setPhotosReady(true);
  }, []);

  useEffect(() => {
    loadAllPhotos();
    return () => {
      if (cloudPushTimer.current !== null) {
        window.clearTimeout(cloudPushTimer.current);
      }
    };
  }, [loadAllPhotos]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const handleSelectFormat = useCallback(
    (next: InvitationFormat) => {
      if (next === activeFormat) return;
      setActiveFormat(next);
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('format', String(next));
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore history API errors
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(
        next === 2
          ? '포맷 2 (화이트 · 모노크롬 에디토리얼)로 전환되었습니다.'
          : '포맷 1 (웜 브라운 클래식)로 전환되었습니다.'
      );
    },
    [activeFormat, showToast]
  );

  const handlePhotosChange = useCallback((next: CustomPhotosState) => {
    hasUserEditedRef.current = true;
    latestPhotosRef.current = next;
    setPhotos(next);
    saveCustomPhotos(next).catch(() => {});

    if (isCloudConfigured()) {
      if (cloudPushTimer.current !== null) {
        window.clearTimeout(cloudPushTimer.current);
      }
      cloudPushTimer.current = window.setTimeout(() => {
        const snapshotToSync = latestPhotosRef.current;
        pushCloudPhotos(snapshotToSync)
          .then((res) => {
            if (
              res.synced &&
              res.state &&
              latestPhotosRef.current === snapshotToSync
            ) {
              latestPhotosRef.current = res.state;
              setPhotos(res.state);
              saveCustomPhotos(res.state).catch(() => {});
            }
          })
          .catch(() => {});
      }, 600);
    }
  }, []);

  const handleSyncPhotosNow = useCallback(async () => {
    if (!isCloudConfigured()) {
      showToast('먼저 실시간 연동 설정을 완료해 주세요.');
      return;
    }
    const res = await pushCloudPhotos(latestPhotosRef.current);
    if (res.synced) {
      if (res.state) {
        latestPhotosRef.current = res.state;
        setPhotos(res.state);
        saveCustomPhotos(res.state).catch(() => {});
      }
      showToast('사진·프로필이 클라우드에 동기화되었습니다.');
    } else {
      showToast(res.error || '클라우드 동기화에 실패했습니다.');
    }
  }, [showToast]);

  const handleResetPhotos = useCallback(async () => {
    hasUserEditedRef.current = true;
    await clearCustomPhotos();
    latestPhotosRef.current = DEFAULT_PHOTOS_STATE;
    setPhotos(DEFAULT_PHOTOS_STATE);
    if (isCloudConfigured()) {
      pushCloudPhotos(DEFAULT_PHOTOS_STATE).catch(() => {});
    }
    showToast('기본 이미지로 초기화되었습니다.');
  }, [showToast]);

  const openEditor = useCallback((tab: PhotoEditorTab = 'cover') => {
    setEditorTab(tab);
    setEditorOpen(true);
  }, []);

  const openAdmin = useCallback(() => {
    setAdminOpen(true);
  }, []);

  const openEditorFromAdmin = useCallback(
    (tab: PhotoEditorTab) => {
      setAdminOpen(false);
      openEditor(tab);
    },
    [openEditor]
  );

  const isUrlForcedGuest =
    new URLSearchParams(window.location.search).get('guest') === '1';

  const isFormat2 = activeFormat === 2;

  return (
    <div className={`page-backdrop ${isFormat2 ? 'is-format-2' : ''}`}>
      <main className={`mcard-shell ${isFormat2 ? 'is-format-2' : ''}`}>
        {/* Top Floating Controls */}
        <div className="floating-top-bar">
          {!guestMode ? (
            <button
              type="button"
              className="floating-edit-pill"
              onClick={() => openEditor('cover')}
            >
              <ImagePlus size={13} />
              <span>사진 편집</span>
            </button>
          ) : !isUrlForcedGuest ? (
            <button
              type="button"
              className="floating-edit-pill subtle"
              onClick={() => setGuestMode(false)}
            >
              <EyeOff size={13} />
              <span>편집 모드 복귀</span>
            </button>
          ) : (
            <span />
          )}

          {/* Clean Format Switcher (hidden in guest mode / ?guest=1) */}
          {!guestMode && !isUrlForcedGuest && (
            <div
              className="format-switcher"
              role="group"
              aria-label="청첩장 포맷 선택"
            >
              <button
                type="button"
                className={`format-switcher-btn ${
                  activeFormat === 1 ? 'is-active' : ''
                }`}
                onClick={() => handleSelectFormat(1)}
                aria-pressed={activeFormat === 1}
              >
                포맷 1
              </button>
              <button
                type="button"
                className={`format-switcher-btn ${
                  activeFormat === 2 ? 'is-active' : ''
                }`}
                onClick={() => handleSelectFormat(2)}
                aria-pressed={activeFormat === 2}
              >
                포맷 2
              </button>
            </div>
          )}

          <BgmToggle />
        </div>

        {isFormat2 ? (
          <Format2Invitation
            key="format-2"
            photos={photos}
            photosReady={photosReady}
            guestMode={guestMode}
            onToggleGuestMode={() => {
              setGuestMode(true);
              showToast('하객에게 보이는 화면으로 전환되었습니다.');
            }}
            onOpenPhotoEditor={openEditor}
            onOpenAdmin={openAdmin}
            onShowToast={showToast}
          />
        ) : (
          <React.Fragment key="format-1">
            {/* 0. Cover */}
            <HeroCover
              coverPhoto={photos.cover}
              coverPositionY={photos.coverPositionY}
              guestMode={guestMode}
              onOpenPhotoEditor={openEditor}
            />

            {/* 1. Intro & Parents & Contact */}
            <IntroSection />

            {/* 2. Middle Emotional Banner (wave) */}
            <MiddleBanner photo={photos.middle} />

            {/* 3. Groom & Bride Profile */}
            <ProfileSection
              groomPhoto={photos.groomProfile}
              bridePhoto={photos.brideProfile}
              groomText={photos.groomText}
              brideText={photos.brideText}
              guestMode={guestMode}
              onOpenProfileEditor={() => openEditor('profile')}
            />

            {/* 4. Calendar & D-Day */}
            <CalendarSection />

            {/* 5. RSVP */}
            <RsvpSection onShowToast={showToast} />

            {/* 6. Location & Transportation (분당 더 바실리움) */}
            <LocationSection onShowToast={showToast} />

            {/* 7. Wedding Gallery */}
            <GallerySection
              photos={photos.gallery}
              guestMode={guestMode}
              onOpenPhotoEditor={openEditor}
            />

            {/* 8. GuestBook */}
            <GuestBookSection onShowToast={showToast} />

            {/* 9. Account (신랑 & 신부 계좌만) */}
            <AccountSection onShowToast={showToast} />

            {/* 10. Wedding Snap */}
            <SnapSection
              previewPhotos={photos.gallery}
              onShowToast={showToast}
            />

            {/* 11. Ending Photo & Share */}
            <EndingSection
              endingPhoto={photos.ending}
              guestMode={guestMode}
              activeFormat={1}
              onToggleGuestMode={() => {
                setGuestMode(true);
                showToast('하객에게 보이는 화면으로 전환되었습니다.');
              }}
              onOpenPhotoEditor={openEditor}
              onOpenAdmin={openAdmin}
              onShowToast={showToast}
            />
          </React.Fragment>
        )}

        {/* Shared Photo Studio Modal */}
        <PhotoEditorModal
          open={editorOpen}
          initialTab={editorTab}
          photos={photos}
          onChange={handlePhotosChange}
          onReset={handleResetPhotos}
          onClose={() => setEditorOpen(false)}
          onShowToast={showToast}
        />

        {/* Smartphone Couple Admin Dashboard Modal */}
        <AdminDashboardModal
          open={adminOpen}
          photos={photos}
          onClose={() => setAdminOpen(false)}
          onOpenPhotoEditor={openEditorFromAdmin}
          onSyncPhotosNow={handleSyncPhotosNow}
          onCloudConfigSaved={async () => {
            hasUserEditedRef.current = false;
            await loadAllPhotos();
          }}
          onShowToast={showToast}
        />

        {/* Toast Notification */}
        {toast && (
          <div className="toast-pill" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </main>
      <div id="modal-root" />
    </div>
  );
};

export default App;
