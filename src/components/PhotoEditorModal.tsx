import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  ImagePlus,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  compressImageFile,
  CustomPhotosState,
  DEFAULT_PHOTOS_STATE,
  EditableInterviewItem,
  EditableProfileText,
  GalleryPhotoItem,
  mergeCustomPhotosState,
  PhotoEditorTab,
} from '../utils/photoStorage';
import { isSupabaseActive, uploadWeddingPhoto } from '../utils/cloudSync';
import { ModalPortal } from './ModalPortal';

interface PhotoEditorModalProps {
  open: boolean;
  initialTab: PhotoEditorTab;
  photos: CustomPhotosState;
  onChange: (next: CustomPhotosState) => void;
  onReset: () => void;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

function serializeTags(tags: string[]): string {
  return tags
    .map((t) => t.replace(/^#+/, '').trim())
    .filter(Boolean)
    .map((t) => `#${t}`)
    .join(', ');
}

function parseTags(raw: string): string[] {
  return raw
    .split(/[,\s]+/)
    .map((t) => t.replace(/^#+/, '').trim())
    .filter(Boolean);
}

export const PhotoEditorModal: React.FC<PhotoEditorModalProps> = ({
  open,
  initialTab,
  photos,
  onChange,
  onReset,
  onClose,
  onShowToast,
}) => {
  const [tab, setTab] = useState<PhotoEditorTab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [groomTagsDraft, setGroomTagsDraft] = useState(() =>
    serializeTags(photos.groomText.tags)
  );
  const [brideTagsDraft, setBrideTagsDraft] = useState(() =>
    serializeTags(photos.brideText.tags)
  );

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryAddRef = useRef<HTMLInputElement>(null);
  const galleryReplaceRef = useRef<HTMLInputElement>(null);
  const replaceTargetIdRef = useRef<string | null>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);
  const editorBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (open && editorBodyRef.current) {
      editorBodyRef.current.scrollTop = 0;
    }
  }, [tab, open]);

  useEffect(() => {
    if (open) {
      setGroomTagsDraft(serializeTags(photos.groomText.tags));
      setBrideTagsDraft(serializeTags(photos.brideText.tags));
    }
  }, [open]);

  if (!open) return null;

  const handleSingleUpload = async (
    field: 'cover' | 'middle' | 'ending' | 'groomProfile' | 'brideProfile',
    file?: File
  ) => {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFile(file, 1600, 0.88);
      let finalSrc = dataUrl;
      let uploadedToCloud = false;
      if (isSupabaseActive()) {
        try {
          finalSrc = await uploadWeddingPhoto(dataUrl, field);
          uploadedToCloud = true;
        } catch {
          // Graceful offline fallback: keep compressed dataUrl locally
          finalSrc = dataUrl;
        }
      }
      onChange({
        ...photos,
        [field]: finalSrc,
      });
      onShowToast(
        uploadedToCloud
          ? '사진이 클라우드에 업로드되어 모든 기기에 반영됩니다.'
          : '사진이 반영되었습니다.'
      );
    } catch {
      onShowToast('이미지 처리 중 오류가 발생했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearProfilePhoto = (field: 'groomProfile' | 'brideProfile') => {
    onChange({
      ...photos,
      [field]: '',
    });
    onShowToast('기본 모노그램으로 변경되었습니다.');
  };

  const handleResetDividerPhoto = (field: 'middle' | 'ending') => {
    onChange({
      ...photos,
      [field]: DEFAULT_PHOTOS_STATE[field],
    });
    onShowToast('기본 이미지로 복원되었습니다.');
  };

  const handleProfileTextField = (
    who: 'groomText' | 'brideText',
    field: keyof EditableProfileText,
    value: string | string[]
  ) => {
    onChange({
      ...photos,
      [who]: {
        ...photos[who],
        [field]: value,
      },
    });
  };

  const handleTagsDraftChange = (
    who: 'groomText' | 'brideText',
    raw: string
  ) => {
    if (who === 'groomText') {
      setGroomTagsDraft(raw);
    } else {
      setBrideTagsDraft(raw);
    }
    handleProfileTextField(who, 'tags', parseTags(raw));
  };

  const handleAddGalleryFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    try {
      const added: GalleryPhotoItem[] = [];
      let cloudUploadedCount = 0;
      const useCloud = isSupabaseActive();
      for (const file of Array.from(files)) {
        const dataUrl = await compressImageFile(file, 1400, 0.86);
        let finalSrc = dataUrl;
        if (useCloud) {
          try {
            finalSrc = await uploadWeddingPhoto(dataUrl, 'gallery');
            cloudUploadedCount += 1;
          } catch {
            finalSrc = dataUrl;
          }
        }
        added.push({
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          src: finalSrc,
          caption: file.name.replace(/\.[^/.]+$/, ''),
        });
      }
      onChange({
        ...photos,
        gallery: [...photos.gallery, ...added],
      });
      onShowToast(
        cloudUploadedCount > 0
          ? `갤러리 사진 ${added.length}장이 클라우드에 업로드되었습니다.`
          : `갤러리 사진 ${added.length}장이 추가되었습니다.`
      );
    } catch {
      onShowToast('갤러리 이미지 추가 중 오류가 발생했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleReplaceGalleryFile = async (file?: File) => {
    const targetId = replaceTargetIdRef.current;
    if (!file || !targetId) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFile(file, 1400, 0.86);
      let finalSrc = dataUrl;
      let uploadedToCloud = false;
      if (isSupabaseActive()) {
        try {
          finalSrc = await uploadWeddingPhoto(dataUrl, 'gallery');
          uploadedToCloud = true;
        } catch {
          finalSrc = dataUrl;
        }
      }
      onChange({
        ...photos,
        gallery: photos.gallery.map((item) =>
          item.id === targetId ? { ...item, src: finalSrc } : item
        ),
      });
      onShowToast(
        uploadedToCloud
          ? '갤러리 사진이 클라우드에 반영되었습니다.'
          : '선택한 갤러리 사진이 교체되었습니다.'
      );
    } catch {
      onShowToast('사진 교체 중 오류가 발생했습니다.');
    } finally {
      setBusy(false);
      replaceTargetIdRef.current = null;
    }
  };

  const moveGalleryItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.gallery.length) return;
    const next = [...photos.gallery];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({ ...photos, gallery: next });
  };

  const removeGalleryItem = (id: string) => {
    if (photos.gallery.length <= 1) {
      onShowToast('최소 1장의 갤러리 사진은 남겨두어야 합니다.');
      return;
    }
    onChange({
      ...photos,
      gallery: photos.gallery.filter((item) => item.id !== id),
    });
    onShowToast('사진이 삭제되었습니다.');
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(photos)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wedding-photos-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('사진 · 프로필 백업 파일이 다운로드되었습니다.');
  };

  const importBackup = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<CustomPhotosState>;
      const merged = mergeCustomPhotosState(parsed);
      onChange(merged);
      setGroomTagsDraft(serializeTags(merged.groomText.tags));
      setBrideTagsDraft(serializeTags(merged.brideText.tags));
      onShowToast('백업한 사진과 프로필을 불러왔습니다.');
    } catch {
      onShowToast('올바른 백업 파일이 아닙니다.');
    }
  };

  const handleResetAll = () => {
    onReset();
    setGroomTagsDraft(serializeTags(DEFAULT_PHOTOS_STATE.groomText.tags));
    setBrideTagsDraft(serializeTags(DEFAULT_PHOTOS_STATE.brideText.tags));
  };

  const handleInterviewMetaChange = (
    field: 'title' | 'description',
    value: string
  ) => {
    onChange({
      ...photos,
      interview: {
        ...photos.interview,
        [field]: value,
      },
    });
  };

  const handleInterviewItemChange = (
    id: string,
    field: 'question' | 'answer',
    value: string
  ) => {
    onChange({
      ...photos,
      interview: {
        ...photos.interview,
        list: photos.interview.list.map((item) =>
          item.id === id
            ? {
                ...item,
                [field]: field === 'answer' ? value.split('\n') : value,
              }
            : item
        ),
      },
    });
  };

  const handleAddInterviewItem = () => {
    const nextNum = photos.interview.list.length + 1;
    const newItem: EditableInterviewItem = {
      id: `q-${Date.now()}`,
      question: `Q${nextNum}. 새로운 질문을 입력해 주세요`,
      answer: ['답변 내용을 입력해 주세요.'],
    };
    onChange({
      ...photos,
      interview: {
        ...photos.interview,
        list: [...photos.interview.list, newItem],
      },
    });
    onShowToast(`질문 Q${nextNum}이 추가되었습니다.`);
  };

  const handleMoveInterviewItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.interview.list.length) return;
    const next = [...photos.interview.list];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({
      ...photos,
      interview: {
        ...photos.interview,
        list: next,
      },
    });
  };

  const handleRemoveInterviewItem = (id: string) => {
    if (photos.interview.list.length <= 1) {
      onShowToast('최소 1개의 인터뷰 질문은 남겨두어야 합니다.');
      return;
    }
    onChange({
      ...photos,
      interview: {
        ...photos.interview,
        list: photos.interview.list.filter((item) => item.id !== id),
      },
    });
    onShowToast('인터뷰 질문이 삭제되었습니다.');
  };

  const handleResetInterview = () => {
    onChange({
      ...photos,
      interview: {
        title: DEFAULT_PHOTOS_STATE.interview.title,
        description: DEFAULT_PHOTOS_STATE.interview.description,
        list: DEFAULT_PHOTOS_STATE.interview.list.map((item) => ({
          id: item.id,
          question: item.question,
          answer: [...item.answer],
        })),
      },
    });
    onShowToast('인터뷰 내용이 기본값으로 복원되었습니다.');
  };

  return (
    <ModalPortal>
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="사진 및 프로필 편집 스튜디오"
      onClick={onClose}
    >
      <div
        className="modal-sheet photo-editor-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="modal-eng">PHOTO &amp; CONTENT STUDIO</span>
            <h3 className="modal-title">사진 · 프로필 · 인터뷰 관리</h3>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        <div className="editor-tabs">
          <button
            type="button"
            className={`editor-tab ${tab === 'cover' ? 'is-active' : ''}`}
            onClick={() => setTab('cover')}
          >
            표지
          </button>
          <button
            type="button"
            className={`editor-tab ${tab === 'gallery' ? 'is-active' : ''}`}
            onClick={() => setTab('gallery')}
          >
            갤러리
          </button>
          <button
            type="button"
            className={`editor-tab ${tab === 'profile' ? 'is-active' : ''}`}
            onClick={() => setTab('profile')}
          >
            프로필
          </button>
          <button
            type="button"
            className={`editor-tab ${tab === 'interview' ? 'is-active' : ''}`}
            onClick={() => setTab('interview')}
          >
            인터뷰
          </button>
          <button
            type="button"
            className={`editor-tab ${tab === 'divider' ? 'is-active' : ''}`}
            onClick={() => setTab('divider')}
          >
            배너
          </button>
        </div>

        <div className="editor-body" ref={editorBodyRef}>
          {tab === 'cover' && (
            <div className="editor-panel">
              <div className="editor-cover-preview">
                <img
                  src={photos.cover}
                  alt="표지 미리보기"
                  style={{ objectPosition: `50% ${photos.coverPositionY}%` }}
                />
              </div>

              <div className="editor-slider-box">
                <label htmlFor="cover-pos-y">
                  사진 세로 위치 조절 ({photos.coverPositionY}%)
                </label>
                <input
                  id="cover-pos-y"
                  type="range"
                  min={0}
                  max={100}
                  value={photos.coverPositionY}
                  onChange={(e) =>
                    onChange({
                      ...photos,
                      coverPositionY: Number(e.target.value),
                    })
                  }
                />
              </div>

              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  handleSingleUpload('cover', e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                className="primary-pill-btn full-width"
                disabled={busy}
                onClick={() => coverInputRef.current?.click()}
              >
                <Upload size={15} />
                <span>{busy ? '사진 최적화 중...' : '새 표지 사진 선택'}</span>
              </button>
            </div>
          )}

          {tab === 'gallery' && (
            <div className="editor-panel">
              <input
                ref={galleryAddRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  handleAddGalleryFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <input
                ref={galleryReplaceRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  handleReplaceGalleryFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                className="primary-pill-btn full-width"
                disabled={busy}
                onClick={() => galleryAddRef.current?.click()}
              >
                <ImagePlus size={15} />
                <span>
                  {busy
                    ? '사진 추가 중...'
                    : '웨딩 갤러리 사진 추가 (여러 장 가능)'}
                </span>
              </button>

              <div className="editor-gallery-list">
                {photos.gallery.map((item, idx) => (
                  <div key={item.id} className="editor-gallery-item">
                    <img src={item.src} alt={`갤러리 ${idx + 1}`} />
                    <span className="editor-gallery-num">{idx + 1}</span>
                    <div className="editor-gallery-controls">
                      <button
                        type="button"
                        onClick={() => moveGalleryItem(idx, -1)}
                        disabled={idx === 0}
                        title="앞으로 이동"
                      >
                        <ArrowLeft size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          replaceTargetIdRef.current = item.id;
                          galleryReplaceRef.current?.click();
                        }}
                        title="이 사진 교체"
                      >
                        <Upload size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveGalleryItem(idx, 1)}
                        disabled={idx === photos.gallery.length - 1}
                        title="뒤로 이동"
                      >
                        <ArrowRight size={12} />
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => removeGalleryItem(item.id)}
                        title="삭제"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="editor-panel profile-editor-stack">
              {[
                {
                  photoKey: 'groomProfile' as const,
                  textKey: 'groomText' as const,
                  role: '신랑',
                  name: '안상원',
                  initials: 'SW',
                  monogramClass: 'groom-monogram',
                  photo: photos.groomProfile,
                  text: photos.groomText,
                  tagsDraft: groomTagsDraft,
                  birthPlaceholder: '예: 1991년 1월 13일생',
                  tagsPlaceholder: '예: #INFJ, #회사원',
                },
                {
                  photoKey: 'brideProfile' as const,
                  textKey: 'brideText' as const,
                  role: '신부',
                  name: '김화영',
                  initials: 'HY',
                  monogramClass: 'bride-monogram',
                  photo: photos.brideProfile,
                  text: photos.brideText,
                  tagsDraft: brideTagsDraft,
                  birthPlaceholder: '예: 1999년 11월 27일생',
                  tagsPlaceholder: '예: #ESTP, #디자이너',
                },
              ].map((person) => (
                <div key={person.photoKey} className="profile-editor-card">
                  <div className="profile-editor-top">
                    <div className="profile-editor-thumb">
                      {person.photo ? (
                        <img
                          src={person.photo}
                          alt={`${person.role} ${person.name} 프로필`}
                        />
                      ) : (
                        <div
                          className={`profile-monogram ${person.monogramClass}`}
                        >
                          <span>{person.initials}</span>
                        </div>
                      )}
                    </div>

                    <div className="profile-editor-meta">
                      <p className="profile-editor-heading">
                        <span className="profile-editor-role">
                          {person.role}
                        </span>
                        <strong>{person.name}</strong>
                      </p>
                      <div className="profile-editor-photo-actions">
                        <label className="mini-chip-btn">
                          <Upload size={12} />
                          <span>사진 변경</span>
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => {
                              handleSingleUpload(
                                person.photoKey,
                                e.target.files?.[0]
                              );
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          className="mini-chip-btn"
                          disabled={!person.photo}
                          onClick={() =>
                            handleClearProfilePhoto(person.photoKey)
                          }
                        >
                          <RotateCcw size={12} />
                          <span>기본으로</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="profile-editor-fields">
                    <label className="profile-field">
                      <span>생년월일 표기</span>
                      <input
                        type="text"
                        value={person.text.birth}
                        placeholder={person.birthPlaceholder}
                        onChange={(e) =>
                          handleProfileTextField(
                            person.textKey,
                            'birth',
                            e.target.value
                          )
                        }
                      />
                    </label>

                    <label className="profile-field">
                      <span>해시태그 (쉼표·공백 구분)</span>
                      <input
                        type="text"
                        value={person.tagsDraft}
                        placeholder={person.tagsPlaceholder}
                        onChange={(e) =>
                          handleTagsDraftChange(person.textKey, e.target.value)
                        }
                      />
                    </label>

                    <label className="profile-field">
                      <span>한 줄 소개 문구</span>
                      <input
                        type="text"
                        value={person.text.tagline}
                        placeholder="한 줄 소개 문구를 입력해 주세요"
                        onChange={(e) =>
                          handleProfileTextField(
                            person.textKey,
                            'tagline',
                            e.target.value
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'interview' && (
            <div className="editor-panel interview-editor-stack">
              <div className="interview-editor-card">
                <p className="interview-editor-card-title">섹션 제목 · 소개</p>
                <div className="form-field">
                  <label className="form-label" htmlFor="iv-title">
                    제목
                  </label>
                  <input
                    id="iv-title"
                    type="text"
                    className="form-input"
                    value={photos.interview.title}
                    onChange={(e) =>
                      handleInterviewMetaChange('title', e.target.value)
                    }
                    placeholder="우리 두 사람의 이야기"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="iv-desc">
                    상단 소개 문구 (줄바꿈 가능)
                  </label>
                  <textarea
                    id="iv-desc"
                    className="form-textarea"
                    rows={2}
                    value={photos.interview.description}
                    onChange={(e) =>
                      handleInterviewMetaChange('description', e.target.value)
                    }
                  />
                </div>
              </div>

              {photos.interview.list.map((item, idx) => (
                <div key={item.id} className="interview-editor-card">
                  <div className="interview-editor-card-head">
                    <span className="interview-editor-num">질문 {idx + 1}</span>
                    <div className="interview-editor-actions">
                      <button
                        type="button"
                        onClick={() => handleMoveInterviewItem(idx, -1)}
                        disabled={idx === 0}
                        title="위로 이동"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveInterviewItem(idx, 1)}
                        disabled={idx === photos.interview.list.length - 1}
                        title="아래로 이동"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => handleRemoveInterviewItem(item.id)}
                        title="질문 삭제"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="form-field">
                    <label
                      className="form-label"
                      htmlFor={`iv-q-${item.id}`}
                    >
                      질문
                    </label>
                    <input
                      id={`iv-q-${item.id}`}
                      type="text"
                      className="form-input"
                      value={item.question}
                      onChange={(e) =>
                        handleInterviewItemChange(
                          item.id,
                          'question',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label
                      className="form-label"
                      htmlFor={`iv-a-${item.id}`}
                    >
                      답변 (빈 줄을 넣으면 문단이 나뉩니다)
                    </label>
                    <textarea
                      id={`iv-a-${item.id}`}
                      className="form-textarea"
                      rows={3}
                      value={item.answer.join('\n')}
                      onChange={(e) =>
                        handleInterviewItemChange(
                          item.id,
                          'answer',
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>
              ))}

              <div className="interview-editor-bottom-actions">
                <button
                  type="button"
                  className="primary-pill-btn full-width"
                  onClick={handleAddInterviewItem}
                >
                  <Plus size={15} />
                  <span>새 질문 추가하기</span>
                </button>
                <button
                  type="button"
                  className="mini-chip-btn"
                  onClick={handleResetInterview}
                >
                  <RotateCcw size={12} />
                  <span>인터뷰만 기본값 복원</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'divider' && (
            <div className="editor-panel extra-grid">
              {[
                {
                  key: 'middle' as const,
                  label: '중간 페이지 구분 사진',
                  subLabel: 'JOIN US AS WE BECOME ONE',
                  value: photos.middle,
                  isDefault: photos.middle === DEFAULT_PHOTOS_STATE.middle,
                },
                {
                  key: 'ending' as const,
                  label: '엔딩 사진',
                  subLabel: 'Be our witness · 잘 살겠습니다.',
                  value: photos.ending,
                  isDefault: photos.ending === DEFAULT_PHOTOS_STATE.ending,
                },
              ].map((slot) => (
                <div key={slot.key} className="extra-slot-card">
                  <div className="extra-slot-thumb">
                    <img src={slot.value} alt={slot.label} />
                  </div>
                  <p className="extra-slot-label">{slot.label}</p>
                  <p className="extra-slot-sublabel">{slot.subLabel}</p>
                  <div className="extra-slot-actions">
                    <label className="mini-chip-btn upload-label">
                      <Upload size={12} />
                      <span>사진 변경</span>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          handleSingleUpload(slot.key, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {!slot.isDefault && (
                      <button
                        type="button"
                        className="mini-chip-btn upload-label"
                        onClick={() => handleResetDividerPhoto(slot.key)}
                      >
                        <RotateCcw size={12} />
                        <span>기본으로</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="editor-footer-tools">
            <p className="editor-tip">
              {isSupabaseActive() ? (
                <>
                  업로드한 사진은 <strong>Supabase 클라우드 스토리지</strong>에
                  자동 저장되며, 변경된 사진과 프로필 문구가 모든 하객의
                  스마트폰에 실시간으로 반영됩니다.
                </>
              ) : (
                <>
                  업로드한 사진과 수정한 프로필 문구는 브라우저(IndexedDB)에
                  자동 저장됩니다.
                </>
              )}
            </p>
            <div className="editor-utility-row">
              <button
                type="button"
                className="mini-chip-btn"
                onClick={exportBackup}
              >
                <Download size={12} />
                <span>백업 저장</span>
              </button>
              <button
                type="button"
                className="mini-chip-btn"
                onClick={() => importJsonRef.current?.click()}
              >
                <Upload size={12} />
                <span>백업 불러오기</span>
              </button>
              <input
                ref={importJsonRef}
                type="file"
                accept="application/json"
                hidden
                onChange={(e) => {
                  importBackup(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className="mini-chip-btn"
                onClick={handleResetAll}
              >
                <RotateCcw size={12} />
                <span>전체 초기화</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};
