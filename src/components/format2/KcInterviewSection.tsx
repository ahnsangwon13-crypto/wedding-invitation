import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, PenLine, X } from 'lucide-react';
import { WEDDING_DATA } from '../../data/weddingData';
import {
  EditableInterviewData,
  GalleryPhotoItem,
} from '../../utils/photoStorage';
import { FadeInSection } from '../FadeInSection';
import { ModalPortal } from '../ModalPortal';

interface KcInterviewSectionProps {
  interview: EditableInterviewData;
  galleryPhotos: GalleryPhotoItem[];
  fallbackPhoto: string;
  guestMode: boolean;
  onOpenInterviewEditor: () => void;
}

export const KcInterviewSection: React.FC<KcInterviewSectionProps> = ({
  interview,
  galleryPhotos,
  fallbackPhoto,
  guestMode,
  onOpenInterviewEditor,
}) => {
  const [openId, setOpenId] = useState<string | null>(
    interview.list[0]?.id ?? null
  );
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (
      openId &&
      !interview.list.some((item) => item.id === openId) &&
      interview.list.length > 0
    ) {
      setOpenId(interview.list[0].id);
    }
  }, [interview.list, openId]);

  const photoA = galleryPhotos[0]?.src || fallbackPhoto;
  const photoB =
    galleryPhotos[1]?.src || galleryPhotos[0]?.src || fallbackPhoto;
  const descLines = interview.description.split('\n');

  return (
    <FadeInSection className="section kc-interview-section" id="interview">
      <div className="section-header">
        <span className="section-eng">{WEDDING_DATA.interview.engTitle}</span>
        <h2 className="section-title">{interview.title}</h2>
      </div>

      <p className="kc-interview-desc">
        {descLines.map((line, i) => (
          <React.Fragment key={i}>
            {line}
            {i < descLines.length - 1 && <br />}
          </React.Fragment>
        ))}
      </p>

      {!guestMode && (
        <div className="profile-edit-bar">
          <button
            type="button"
            className="mini-chip-btn accent"
            onClick={onOpenInterviewEditor}
          >
            <PenLine size={12} />
            <span>인터뷰 내용 수정</span>
          </button>
        </div>
      )}

      {/* Editorial 2-photo visual pair */}
      <div className="kc-interview-photos" aria-hidden="true">
        <div className="kc-interview-photo-frame left">
          <img src={photoA} alt="" />
        </div>
        <div className="kc-interview-photo-frame right">
          <img src={photoB} alt="" />
        </div>
      </div>

      {/* Inline expandable Q&A accordion */}
      <div className="kc-interview-list">
        {interview.list.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className={`kc-qa-card ${isOpen ? 'is-open' : ''}`}
            >
              <button
                type="button"
                className="kc-qa-trigger"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                aria-expanded={isOpen}
              >
                <span className="kc-qa-question">{item.question}</span>
                <ChevronDown size={15} className="kc-qa-chevron" />
              </button>

              {isOpen && (
                <div className="kc-qa-body">
                  {item.answer.map((line, idx) =>
                    line.trim() === '' ? (
                      <div key={idx} className="kc-qa-spacer" />
                    ) : (
                      <p
                        key={idx}
                        className={
                          line.startsWith('신랑 ') || line.startsWith('신부 ')
                            ? 'kc-qa-speaker'
                            : 'kc-qa-text'
                        }
                      >
                        {line}
                      </p>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        className="outline-pill-btn kc-interview-read-btn"
        onClick={() => setModalOpen(true)}
      >
        <BookOpen size={14} />
        <span>두 사람의 인터뷰 전체 읽기</span>
      </button>

      {/* Full Editorial Interview Reader Modal */}
      {modalOpen && (
        <ModalPortal>
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={interview.title}
            onClick={() => setModalOpen(false)}
          >
            <div
              className="modal-sheet kc-interview-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <span className="modal-eng">
                    {WEDDING_DATA.interview.engTitle}
                  </span>
                  <h3 className="modal-title">{interview.title}</h3>
                </div>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setModalOpen(false)}
                  aria-label="닫기"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="kc-interview-modal-list">
                {interview.list.map((item) => (
                  <article key={item.id} className="kc-interview-modal-item">
                    <h4 className="kc-interview-modal-q">{item.question}</h4>
                    <div className="kc-interview-modal-a">
                      {item.answer.map((line, idx) =>
                        line.trim() === '' ? (
                          <div key={idx} className="kc-qa-spacer" />
                        ) : (
                          <p
                            key={idx}
                            className={
                              line.startsWith('신랑 ') ||
                              line.startsWith('신부 ')
                                ? 'kc-qa-speaker'
                                : 'kc-qa-text'
                            }
                          >
                            {line}
                          </p>
                        )
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </FadeInSection>
  );
};
