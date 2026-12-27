import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Cloud,
  CloudOff,
  Delete,
  Download,
  ImagePlus,
  Images,
  Lock,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { RsvpSubmission } from '../data/weddingData';
import { CustomPhotosState, PhotoEditorTab } from '../utils/photoStorage';
import { ModalPortal } from './ModalPortal';
import {
  CloudProvider,
  CloudSyncConfig,
  deleteRsvp,
  fetchRsvps,
  getActiveCloudLabel,
  getCloudSyncConfig,
  isCloudConfigured,
  loadLocalRsvps,
  RSVP_UPDATED_EVENT,
  saveCloudSyncConfig,
  testCloudConnection,
} from '../utils/cloudSync';

type AdminTab = 'rsvp' | 'media' | 'cloud';
type RsvpFilter = 'all' | 'groom' | 'bride' | 'yes' | 'no';

const ADMIN_PIN = '0509';
const ADMIN_SESSION_KEY = 'wedding-admin-unlocked-v1';

interface AdminDashboardModalProps {
  open: boolean;
  photos: CustomPhotosState;
  onClose: () => void;
  onOpenPhotoEditor: (tab: PhotoEditorTab) => void;
  onSyncPhotosNow: () => Promise<void>;
  onCloudConfigSaved: () => Promise<void>;
  onShowToast: (msg: string) => void;
}

function mealLabel(meal: RsvpSubmission['meal'], attending: RsvpSubmission['attending']): string {
  if (attending === 'no') return '불참';
  if (meal === 'yes') return '식사 예정';
  if (meal === 'no') return '식사 안함';
  return '식사 미정';
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  photos,
  onClose,
  onOpenPhotoEditor,
  onSyncPhotosNow,
  onCloudConfigSaved,
  onShowToast,
}) => {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [tab, setTab] = useState<AdminTab>('rsvp');
  const [filter, setFilter] = useState<RsvpFilter>('all');
  const [rsvps, setRsvps] = useState<RsvpSubmission[]>(() => loadLocalRsvps());
  const [loadingRsvps, setLoadingRsvps] = useState(false);
  const [rsvpSource, setRsvpSource] = useState<'cloud' | 'local'>('local');
  const [syncingPhotos, setSyncingPhotos] = useState(false);

  const [cloudDraft, setCloudDraft] = useState<CloudSyncConfig>(() =>
    getCloudSyncConfig()
  );
  const [testingCloud, setTestingCloud] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  const refreshRsvps = useCallback(
    async (silent = false) => {
      setLoadingRsvps(true);
      try {
        const result = await fetchRsvps();
        setRsvps(result.items);
        setRsvpSource(result.source);
        if (!silent) {
          if (result.error) {
            onShowToast(`클라우드 조회 실패 (로컬 표시): ${result.error}`);
          } else {
            onShowToast(
              result.source === 'cloud'
                ? '최신 참석자 현황을 클라우드에서 불러왔습니다.'
                : '참석자 현황을 새로고침했습니다.'
            );
          }
        }
      } finally {
        setLoadingRsvps(false);
      }
    },
    [onShowToast]
  );

  useEffect(() => {
    if (!open) return;
    setCloudDraft(getCloudSyncConfig());
    setTestResult(null);
    if (unlocked) {
      refreshRsvps(true);
    } else {
      setPinInput('');
      setPinError(false);
    }
  }, [open, unlocked, refreshRsvps]);

  useEffect(() => {
    const handleExternalUpdate = () => {
      setRsvps(loadLocalRsvps());
    };
    window.addEventListener(RSVP_UPDATED_EVENT, handleExternalUpdate);
    return () => {
      window.removeEventListener(RSVP_UPDATED_EVENT, handleExternalUpdate);
    };
  }, []);

  const tryPin = useCallback(
    (nextPin: string) => {
      setPinInput(nextPin);
      setPinError(false);
      if (nextPin.length === 4) {
        if (nextPin === ADMIN_PIN) {
          try {
            sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
          } catch {
            // ignore
          }
          setUnlocked(true);
          setPinInput('');
          setPinError(false);
          onShowToast('관리자 모드가 열렸습니다.');
        } else {
          setPinError(true);
          window.setTimeout(() => {
            setPinInput('');
          }, 420);
        }
      }
    },
    [onShowToast]
  );

  useEffect(() => {
    if (!open || unlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key) && pinInput.length < 4) {
        tryPin(pinInput + e.key);
      } else if (e.key === 'Backspace') {
        setPinInput((prev) => prev.slice(0, -1));
        setPinError(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, unlocked, pinInput, tryPin, onClose]);

  const metrics = useMemo(() => {
    let totalAttendingPeople = 0;
    let groomPeople = 0;
    let bridePeople = 0;
    let mealPeople = 0;
    let declinedCount = 0;

    for (const item of rsvps) {
      if (item.attending === 'yes') {
        const count = Math.max(1, Number(item.guests) || 1);
        totalAttendingPeople += count;
        if (item.side === 'groom') groomPeople += count;
        else bridePeople += count;
        if (item.meal === 'yes') mealPeople += count;
      } else {
        declinedCount += 1;
      }
    }

    return {
      totalResponses: rsvps.length,
      totalAttendingPeople,
      groomPeople,
      bridePeople,
      mealPeople,
      declinedCount,
    };
  }, [rsvps]);

  const filteredRsvps = useMemo(() => {
    return rsvps.filter((item) => {
      if (filter === 'groom') return item.side === 'groom';
      if (filter === 'bride') return item.side === 'bride';
      if (filter === 'yes') return item.attending === 'yes';
      if (filter === 'no') return item.attending === 'no';
      return true;
    });
  }, [rsvps, filter]);

  const handleDeleteRsvp = async (item: RsvpSubmission) => {
    const ok = window.confirm(`${item.name}님의 참석 응답을 삭제할까요?`);
    if (!ok) return;
    const res = await deleteRsvp(item.id);
    setRsvps(loadLocalRsvps());
    if (res.error) {
      onShowToast(`로컬 삭제 완료 (클라우드 오류: ${res.error})`);
    } else {
      onShowToast(`${item.name}님의 응답이 삭제되었습니다.`);
    }
  };

  const handleDownloadCsv = () => {
    if (rsvps.length === 0) {
      onShowToast('다운로드할 참석 응답 내역이 없습니다.');
      return;
    }
    const headers = [
      '구분',
      '참석여부',
      '성함',
      '연락처',
      '참석인원',
      '식사여부',
      '전달말씀',
      '작성일',
    ];
    const rows = rsvps.map((item) => [
      item.side === 'groom' ? '신랑측' : '신부측',
      item.attending === 'yes' ? '참석' : '불참',
      item.name,
      item.phone || '-',
      item.attending === 'yes' ? item.guests : 0,
      mealLabel(item.meal, item.attending),
      item.message || '',
      item.createdAt,
    ]);

    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(','))
        .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wedding-rsvp-20270509.csv';
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('엑셀(CSV) 파일이 다운로드되었습니다.');
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
    setUnlocked(false);
    setPinInput('');
    onShowToast('관리자 모드가 잠겼습니다.');
  };

  const handleTestCloud = async () => {
    setTestingCloud(true);
    setTestResult(null);
    try {
      const result = await testCloudConnection(cloudDraft);
      setTestResult(result);
    } finally {
      setTestingCloud(false);
    }
  };

  const handleSaveCloud = async () => {
    saveCloudSyncConfig(cloudDraft);
    setTestResult(null);
    await onCloudConfigSaved();
    await refreshRsvps(true);
    onShowToast('실시간 연동 설정이 저장되었습니다.');
  };

  const handleManualPhotoSync = async () => {
    setSyncingPhotos(true);
    try {
      await onSyncPhotosNow();
    } finally {
      setSyncingPhotos(false);
    }
  };

  if (!open) return null;

  const cloudActive = isCloudConfigured();
  const cloudLabel = getActiveCloudLabel();

  return (
    <ModalPortal>
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="신랑 신부 관리자 모드"
      onClick={onClose}
    >
      <div
        className={`modal-sheet ${unlocked ? 'admin-dashboard-sheet' : 'compact admin-pin-sheet'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="modal-eng">COUPLE ADMIN</span>
            <h3 className="modal-title">
              {unlocked ? '신랑·신부 관리자 모드' : '관리자 PIN 입력'}
            </h3>
          </div>
          <div className="admin-header-actions">
            {unlocked && (
              <button
                type="button"
                className="admin-lock-btn"
                onClick={handleLock}
                title="잠금"
                aria-label="관리자 모드 잠금"
              >
                <Lock size={14} />
              </button>
            )}
            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              aria-label="닫기"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {!unlocked ? (
          <div className="admin-pin-body">
            <div className="admin-pin-icon">
              <ShieldCheck size={22} />
            </div>
            <p className="admin-pin-desc">
              관리자 비밀번호 4자리를 입력해 주세요.
              <br />
              <span>예식일 4자리 (기본값: 0509)</span>
            </p>

            <div
              className={`admin-pin-dots ${pinError ? 'is-error' : ''}`}
              aria-label={`입력된 비밀번호 ${pinInput.length}자리`}
            >
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`admin-pin-dot ${idx < pinInput.length ? 'is-filled' : ''}`}
                />
              ))}
            </div>

            {pinError && (
              <p className="admin-pin-error-text">
                비밀번호가 일치하지 않습니다. 다시 입력해 주세요.
              </p>
            )}

            <div className="admin-pin-keypad" role="group" aria-label="PIN 숫자 패드">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  className="admin-pin-key"
                  onClick={() => {
                    if (pinInput.length < 4) tryPin(pinInput + digit);
                  }}
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                className="admin-pin-key is-muted"
                onClick={() => {
                  setPinInput('');
                  setPinError(false);
                }}
              >
                초기화
              </button>
              <button
                type="button"
                className="admin-pin-key"
                onClick={() => {
                  if (pinInput.length < 4) tryPin(pinInput + '0');
                }}
              >
                0
              </button>
              <button
                type="button"
                className="admin-pin-key is-muted"
                aria-label="지우기"
                onClick={() => {
                  setPinInput((prev) => prev.slice(0, -1));
                  setPinError(false);
                }}
              >
                <Delete size={16} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="admin-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'rsvp'}
                className={`admin-tab ${tab === 'rsvp' ? 'is-active' : ''}`}
                onClick={() => setTab('rsvp')}
              >
                <Users size={13} />
                <span>참석자 현황</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'media'}
                className={`admin-tab ${tab === 'media' ? 'is-active' : ''}`}
                onClick={() => setTab('media')}
              >
                <Camera size={13} />
                <span>사진·프로필</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'cloud'}
                className={`admin-tab ${tab === 'cloud' ? 'is-active' : ''}`}
                onClick={() => setTab('cloud')}
              >
                <Cloud size={13} />
                <span>실시간 연동</span>
              </button>
            </div>

            <div className="admin-scroll-body">
            {tab === 'rsvp' && (
              <div className="admin-panel">
                <div
                  className={`admin-sync-banner ${cloudActive ? 'is-connected' : ''}`}
                >
                  <div className="admin-sync-banner-left">
                    {cloudActive ? <Cloud size={14} /> : <CloudOff size={14} />}
                    <div>
                      <strong>
                        {cloudActive
                          ? `${cloudLabel} 활성화됨`
                          : '현재 로컬 기기 저장 모드'}
                      </strong>
                      <p>
                        {cloudActive
                          ? rsvpSource === 'cloud'
                            ? '모든 하객 기기의 참석 응답이 실시간으로 집계됩니다.'
                            : '클라우드 연결 상태를 확인해 주세요.'
                          : 'Supabase 또는 Google Sheets를 연결하면 모든 하객의 설문이 실시간 집계됩니다.'}
                      </p>
                    </div>
                  </div>
                  {!cloudActive && (
                    <button
                      type="button"
                      className="admin-banner-link"
                      onClick={() => setTab('cloud')}
                    >
                      연동 설정
                    </button>
                  )}
                </div>

                {/* Summary Metric Grid */}
                <div className="admin-metric-grid">
                  <div className="admin-metric-card">
                    <span className="admin-metric-label">총 응답</span>
                    <strong className="admin-metric-value">
                      {metrics.totalResponses}
                      <small>건</small>
                    </strong>
                  </div>
                  <div className="admin-metric-card is-highlight">
                    <span className="admin-metric-label">참석 확정</span>
                    <strong className="admin-metric-value">
                      {metrics.totalAttendingPeople}
                      <small>명</small>
                    </strong>
                  </div>
                  <div className="admin-metric-card">
                    <span className="admin-metric-label">신랑측</span>
                    <strong className="admin-metric-value">
                      {metrics.groomPeople}
                      <small>명</small>
                    </strong>
                  </div>
                  <div className="admin-metric-card">
                    <span className="admin-metric-label">신부측</span>
                    <strong className="admin-metric-value">
                      {metrics.bridePeople}
                      <small>명</small>
                    </strong>
                  </div>
                  <div className="admin-metric-card">
                    <span className="admin-metric-label">식사 예정</span>
                    <strong className="admin-metric-value">
                      {metrics.mealPeople}
                      <small>명</small>
                    </strong>
                  </div>
                  <div className="admin-metric-card">
                    <span className="admin-metric-label">불참</span>
                    <strong className="admin-metric-value">
                      {metrics.declinedCount}
                      <small>건</small>
                    </strong>
                  </div>
                </div>

                {/* Toolbar */}
                <div className="admin-rsvp-toolbar">
                  <button
                    type="button"
                    className="mini-chip-btn"
                    disabled={loadingRsvps}
                    onClick={() => refreshRsvps(false)}
                  >
                    <RefreshCw
                      size={12}
                      className={loadingRsvps ? 'is-spinning' : ''}
                    />
                    <span>새로고침</span>
                  </button>
                  <button
                    type="button"
                    className="mini-chip-btn accent"
                    onClick={handleDownloadCsv}
                  >
                    <Download size={12} />
                    <span>엑셀(CSV) 다운로드</span>
                  </button>
                </div>

                {/* Filter Chips */}
                <div className="admin-filter-chips" role="group" aria-label="참석자 필터">
                  {(
                    [
                      { key: 'all', label: '전체' },
                      { key: 'groom', label: '신랑측' },
                      { key: 'bride', label: '신부측' },
                      { key: 'yes', label: '참석' },
                      { key: 'no', label: '불참' },
                    ] as const
                  ).map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      className={`admin-filter-chip ${
                        filter === chip.key ? 'is-active' : ''
                      }`}
                      onClick={() => setFilter(chip.key)}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* RSVP List */}
                <div className="admin-rsvp-list">
                  {filteredRsvps.length === 0 ? (
                    <div className="admin-empty-box">
                      <p>표시할 참석 응답 내역이 없습니다.</p>
                      <span>
                        하객이 청첩장에서 &lsquo;참석 의사 전달하기&rsquo;를 작성하면
                        여기에 바로 표시됩니다.
                      </span>
                    </div>
                  ) : (
                    filteredRsvps.map((item) => (
                      <article key={item.id} className="admin-rsvp-item">
                        <div className="admin-rsvp-item-head">
                          <div className="admin-rsvp-badges">
                            <strong className="admin-rsvp-name">
                              {item.name}
                            </strong>
                            <span
                              className={`admin-badge side-${item.side}`}
                            >
                              {item.side === 'groom' ? '신랑측' : '신부측'}
                            </span>
                            <span
                              className={`admin-badge ${
                                item.attending === 'yes'
                                  ? 'is-attending'
                                  : 'is-declined'
                              }`}
                            >
                              {item.attending === 'yes'
                                ? `참석 ${item.guests}명`
                                : '불참'}
                            </span>
                            {item.attending === 'yes' && (
                              <span className="admin-badge is-meal">
                                {mealLabel(item.meal, item.attending)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="guestbook-del-btn"
                            onClick={() => handleDeleteRsvp(item)}
                            aria-label={`${item.name}님 응답 삭제`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        {item.phone && (
                          <a
                            href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
                            className="admin-rsvp-phone"
                          >
                            <Phone size={12} />
                            <span>{item.phone}</span>
                          </a>
                        )}

                        {item.message && (
                          <p className="admin-rsvp-message">{item.message}</p>
                        )}

                        <p className="admin-rsvp-date">작성일 · {item.createdAt}</p>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'media' && (
              <div className="admin-panel">
                <p className="admin-section-intro">
                  핸드폰에서 청첩장 사진과 신랑·신부 프로필을 바로 편집할 수
                  있습니다. 원하는 항목을 누르면 편집 화면으로 이동합니다.
                </p>

                <div className="admin-media-grid">
                  <button
                    type="button"
                    className="admin-media-card"
                    onClick={() => onOpenPhotoEditor('cover')}
                  >
                    <div className="admin-media-thumb">
                      <img src={photos.cover} alt="표지 사진" />
                    </div>
                    <div className="admin-media-meta">
                      <span className="admin-media-icon">
                        <Camera size={13} />
                      </span>
                      <strong>표지 사진 편집</strong>
                      <small>메인 커버 교체 · 세로 위치 조절</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="admin-media-card"
                    onClick={() => onOpenPhotoEditor('gallery')}
                  >
                    <div className="admin-media-thumb">
                      <img
                        src={photos.gallery[0]?.src || photos.cover}
                        alt="웨딩 갤러리"
                      />
                    </div>
                    <div className="admin-media-meta">
                      <span className="admin-media-icon">
                        <Images size={13} />
                      </span>
                      <strong>웨딩 갤러리 ({photos.gallery.length}장)</strong>
                      <small>사진 추가 · 순서 변경 · 교체/삭제</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="admin-media-card"
                    onClick={() => onOpenPhotoEditor('profile')}
                  >
                    <div className="admin-media-thumb is-profile-preview">
                      {photos.groomProfile || photos.brideProfile ? (
                        <img
                          src={photos.groomProfile || photos.brideProfile}
                          alt="신랑 신부 프로필"
                        />
                      ) : (
                        <span className="admin-media-monogram">SW ♥ HY</span>
                      )}
                    </div>
                    <div className="admin-media-meta">
                      <span className="admin-media-icon">
                        <UserCheck size={13} />
                      </span>
                      <strong>신랑·신부 프로필</strong>
                      <small>프로필 사진 · 태그 · 소개 문구</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="admin-media-card"
                    onClick={() => onOpenPhotoEditor('interview')}
                  >
                    <div className="admin-media-thumb is-profile-preview">
                      <span className="admin-media-monogram">
                        Q&amp;A ({photos.interview.list.length})
                      </span>
                    </div>
                    <div className="admin-media-meta">
                      <span className="admin-media-icon">
                        <BookOpen size={13} />
                      </span>
                      <strong>우리 두 사람의 이야기</strong>
                      <small>인터뷰 질문 · 답변 수정 및 추가</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="admin-media-card"
                    onClick={() => onOpenPhotoEditor('divider')}
                  >
                    <div className="admin-media-thumb">
                      <img src={photos.ending} alt="중간 및 엔딩 사진" />
                    </div>
                    <div className="admin-media-meta">
                      <span className="admin-media-icon">
                        <ImagePlus size={13} />
                      </span>
                      <strong>중간 · 엔딩 사진</strong>
                      <small>구분 배너 및 마지막 엔딩 포토</small>
                    </div>
                  </button>
                </div>

                {cloudActive ? (
                  <button
                    type="button"
                    className="primary-pill-btn full-width"
                    disabled={syncingPhotos}
                    onClick={handleManualPhotoSync}
                  >
                    <Cloud size={14} />
                    <span>
                      {syncingPhotos
                        ? '클라우드에 반영 중...'
                        : '현재 사진·프로필 클라우드에 지금 동기화'}
                    </span>
                  </button>
                ) : (
                  <div className="admin-tip-card">
                    <p>
                      현재 편집한 사진은 이 핸드폰 브라우저에 자동 저장됩니다.
                      <strong> 실시간 연동</strong> 탭에서 Supabase 또는 Google
                      Sheets를 연결하면 핸드폰에서 바꾼 사진이 모든 하객 화면에도
                      바로 반영됩니다.
                    </p>
                  </div>
                )}
              </div>
            )}

            {tab === 'cloud' && (
              <div className="admin-panel">
                <div
                  className={`admin-sync-banner ${cloudActive ? 'is-connected' : ''}`}
                >
                  <div className="admin-sync-banner-left">
                    {cloudActive ? (
                      <CheckCircle2 size={15} />
                    ) : (
                      <CloudOff size={15} />
                    )}
                    <div>
                      <strong>
                        {cloudActive
                          ? `연동됨: ${cloudLabel}`
                          : '미연동 (로컬 저장소 사용 중)'}
                      </strong>
                      <p>
                        {cloudActive
                          ? '참석 응답·방명록·사진 변경이 클라우드와 자동 동기화됩니다.'
                          : '아래에서 Supabase 또는 Google Apps Script 주소를 입력하면 모든 기기에서 실시간 동기화됩니다.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">연동 방식 선택</label>
                  <div className="admin-provider-group">
                    {(
                      [
                        { id: 'none', label: '로컬 전용' },
                        { id: 'supabase', label: 'Supabase' },
                        { id: 'apps_script', label: 'Google Sheets' },
                      ] as Array<{ id: CloudProvider; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`segment-btn ${
                          cloudDraft.provider === opt.id ? 'is-active' : ''
                        }`}
                        onClick={() => {
                          setCloudDraft((prev) => ({
                            ...prev,
                            provider: opt.id,
                          }));
                          setTestResult(null);
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {cloudDraft.provider === 'supabase' && (
                  <div className="admin-cloud-fields">
                    <div className="form-field">
                      <label className="form-label" htmlFor="cloud-sb-url">
                        Supabase Project URL
                      </label>
                      <input
                        id="cloud-sb-url"
                        type="url"
                        className="form-input"
                        placeholder="https://xxxxx.supabase.co"
                        value={cloudDraft.supabaseUrl}
                        onChange={(e) =>
                          setCloudDraft((prev) => ({
                            ...prev,
                            supabaseUrl: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="cloud-sb-key">
                        Supabase Anon Public Key
                      </label>
                      <input
                        id="cloud-sb-key"
                        type="password"
                        className="form-input"
                        placeholder="sb_publishable_... 또는 eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                        value={cloudDraft.supabaseAnonKey}
                        onChange={(e) =>
                          setCloudDraft((prev) => ({
                            ...prev,
                            supabaseAnonKey: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                )}

                {cloudDraft.provider === 'apps_script' && (
                  <div className="admin-cloud-fields">
                    <div className="form-field">
                      <label className="form-label" htmlFor="cloud-gas-url">
                        Google Apps Script Web App URL
                      </label>
                      <input
                        id="cloud-gas-url"
                        type="url"
                        className="form-input"
                        placeholder="https://script.google.com/macros/s/.../exec"
                        value={cloudDraft.appsScriptUrl}
                        onChange={(e) =>
                          setCloudDraft((prev) => ({
                            ...prev,
                            appsScriptUrl: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                )}

                {testResult && (
                  <div
                    className={`admin-test-result ${
                      testResult.ok ? 'is-ok' : 'is-fail'
                    }`}
                  >
                    {testResult.message}
                  </div>
                )}

                <div className="admin-cloud-actions">
                  <button
                    type="button"
                    className="outline-pill-btn"
                    disabled={testingCloud}
                    onClick={handleTestCloud}
                  >
                    {testingCloud ? '테스트 중...' : '연결 테스트'}
                  </button>
                  <button
                    type="button"
                    className="primary-pill-btn"
                    onClick={handleSaveCloud}
                  >
                    설정 저장
                  </button>
                </div>

                <div className="admin-guide-box">
                  <button
                    type="button"
                    className="admin-guide-toggle"
                    onClick={() => setShowGuide((prev) => !prev)}
                  >
                    <span>
                      {showGuide
                        ? '연동 테이블 / 배포 환경변수 가이드 접기'
                        : '연동 테이블 / 배포 환경변수 가이드 보기'}
                    </span>
                  </button>

                  {showGuide && (
                    <div className="admin-guide-content">
                      <p>
                        <strong>1. 모든 하객에게 자동 적용하기 (.env 빌드):</strong>
                        <br />
                        프로젝트 루트 <code>.env</code>에{' '}
                        <code>VITE_SUPABASE_URL</code> +{' '}
                        <code>VITE_SUPABASE_ANON_KEY</code> 또는{' '}
                        <code>VITE_APPS_SCRIPT_URL</code>을 넣고{' '}
                        <code>npm run deploy</code>를 실행하면 모든 하객 기기에
                        자동 연결됩니다.
                      </p>
                      <p>
                        <strong>2. Supabase 테이블 3개 + 권한(GRANT) + 버킷:</strong>
                      </p>
                      <pre className="admin-guide-code">
{`create table if not exists public.wedding_rsvps (
  id text primary key,
  side text, attending text,
  name text, phone text,
  guests integer, meal text,
  message text, created_at text,
  inserted_at timestamptz default now()
);
create table if not exists public.wedding_guestbook (
  id text primary key,
  writer text, password text,
  message text, created_at text,
  inserted_at timestamptz default now()
);
create table if not exists public.wedding_site_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.wedding_rsvps,
  public.wedding_guestbook,
  public.wedding_site_state
to anon, authenticated;`}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}
            </div>
          </>
        )}
      </div>
    </div>
    </ModalPortal>
  );
};
