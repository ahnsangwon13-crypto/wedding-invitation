import React, { useEffect, useState } from 'react';
import { PenLine, Trash2, X } from 'lucide-react';
import { GuestBookEntry } from '../data/weddingData';
import {
  createGuestBookEntry,
  deleteGuestBookEntry,
  fetchGuestBook,
  loadLocalGuestBook,
} from '../utils/cloudSync';
import { FadeInSection } from './FadeInSection';
import { ModalPortal } from './ModalPortal';

interface GuestBookSectionProps {
  onShowToast: (msg: string) => void;
}

export const GuestBookSection: React.FC<GuestBookSectionProps> = ({
  onShowToast,
}) => {
  const [entries, setEntries] = useState<GuestBookEntry[]>(() =>
    loadLocalGuestBook()
  );

  const [writeOpen, setWriteOpen] = useState(false);
  const [writer, setWriter] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<GuestBookEntry | null>(null);
  const [deletePassword, setDeletePassword] = useState('');

  useEffect(() => {
    let active = true;
    fetchGuestBook().then((result) => {
      if (active && result.items.length > 0) {
        setEntries(result.items);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writer.trim() || !message.trim()) {
      onShowToast('이름과 축하 메시지를 모두 입력해 주세요.');
      return;
    }

    const now = new Date();
    const formattedDate = `${now.getFullYear()}.${String(
      now.getMonth() + 1
    ).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

    const newEntry: GuestBookEntry = {
      id: `gb-${Date.now()}`,
      writer: writer.trim(),
      password: password.trim() || '0000',
      message: message.trim(),
      createdAt: formattedDate,
    };

    const nonSampleEntries = entries.filter(
      (item) => !item.id.startsWith('sample-')
    );
    const next = [newEntry, ...nonSampleEntries];
    setEntries(next);
    setWriter('');
    setPassword('');
    setMessage('');
    setWriteOpen(false);
    await createGuestBookEntry(newEntry, next);
    onShowToast('따뜻한 축하 메시지가 등록되었습니다.');
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    if (deletePassword === deleteTarget.password || deletePassword === '0509') {
      const next = entries.filter((item) => item.id !== deleteTarget.id);
      const targetId = deleteTarget.id;
      setEntries(next);
      setDeleteTarget(null);
      setDeletePassword('');
      await deleteGuestBookEntry(targetId, next);
      onShowToast('방명록 글이 삭제되었습니다.');
    } else {
      onShowToast('비밀번호가 일치하지 않습니다.');
    }
  };

  return (
    <FadeInSection className="section guestbook-section" id="guestbook">
      <div className="section-header">
        <span className="section-eng">GUESTBOOK</span>
        <h2 className="section-title">방명록</h2>
      </div>

      <div className="guestbook-list">
        {entries.length === 0 ? (
          <p className="guestbook-empty">
            첫 번째 축하 메시지를 남겨주세요.
          </p>
        ) : (
          entries.map((entry) => (
            <article key={entry.id} className="guestbook-card">
              <div className="guestbook-card-head">
                <strong className="guestbook-writer">
                  FROM. {entry.writer}
                </strong>
                <button
                  type="button"
                  className="guestbook-del-btn"
                  onClick={() => {
                    setDeleteTarget(entry);
                    setDeletePassword('');
                  }}
                  aria-label="글 삭제"
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <p className="guestbook-message">{entry.message}</p>
            </article>
          ))
        )}
      </div>

      <button
        type="button"
        className="outline-pill-btn"
        onClick={() => setWriteOpen(true)}
      >
        <PenLine size={14} />
        <span>축하 메시지 남기기</span>
      </button>

      {/* Write Modal */}
      {writeOpen && (
        <ModalPortal>
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="방명록 작성"
          onClick={() => setWriteOpen(false)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-eng">GUESTBOOK</span>
                <h3 className="modal-title">축하 메시지 남기기</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setWriteOpen(false)}
                aria-label="닫기"
              >
                <X size={18} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleCreate}>
              <div className="form-row-two">
                <div className="form-field">
                  <label className="form-label" htmlFor="gb-writer">
                    이름 *
                  </label>
                  <input
                    id="gb-writer"
                    type="text"
                    className="form-input"
                    placeholder="성함"
                    value={writer}
                    onChange={(e) => setWriter(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="gb-pw">
                    비밀번호 *
                  </label>
                  <input
                    id="gb-pw"
                    type="password"
                    className="form-input"
                    placeholder="삭제용 비밀번호"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="gb-msg">
                  축하 메시지 *
                </label>
                <textarea
                  id="gb-msg"
                  className="form-textarea"
                  rows={4}
                  placeholder="두 사람의 새로운 시작을 축하하는 따뜻한 마음을 남겨주세요."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="primary-pill-btn full-width">
                등록하기
              </button>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <ModalPortal>
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="방명록 삭제"
          onClick={() => setDeleteTarget(null)}
        >
          <div className="modal-sheet compact" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-eng">DELETE</span>
                <h3 className="modal-title">방명록 글 삭제</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setDeleteTarget(null)}
                aria-label="닫기"
              >
                <X size={18} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleDelete}>
              <div className="form-field">
                <label className="form-label" htmlFor="gb-del-pw">
                  작성 시 입력한 비밀번호
                </label>
                <input
                  id="gb-del-pw"
                  type="password"
                  className="form-input"
                  placeholder="비밀번호 입력"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <button type="submit" className="primary-pill-btn full-width">
                삭제하기
              </button>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}
    </FadeInSection>
  );
};
