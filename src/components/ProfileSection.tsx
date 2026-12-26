import React from 'react';
import { PencilLine } from 'lucide-react';
import { WEDDING_DATA } from '../data/weddingData';
import { EditableProfileText } from '../utils/photoStorage';
import { FadeInSection } from './FadeInSection';

interface ProfileSectionProps {
  groomPhoto: string;
  bridePhoto: string;
  groomText: EditableProfileText;
  brideText: EditableProfileText;
  guestMode: boolean;
  onOpenProfileEditor: () => void;
}

function formatTag(raw: string): string {
  const cleaned = raw.replace(/^#+/, '').trim();
  return cleaned ? `#${cleaned}` : '';
}

export const ProfileSection: React.FC<ProfileSectionProps> = ({
  groomPhoto,
  bridePhoto,
  groomText,
  brideText,
  guestMode,
  onOpenProfileEditor,
}) => {
  const { groom, bride } = WEDDING_DATA.couple;

  const groomTags = groomText.tags.map(formatTag).filter(Boolean);
  const brideTags = brideText.tags.map(formatTag).filter(Boolean);

  const renderAvatar = (
    photo: string,
    alt: string,
    monogramClass: string,
    initials: string,
    editAriaLabel: string
  ) => {
    const inner = photo ? (
      <img src={photo} alt={alt} className="profile-avatar-img" />
    ) : (
      <div className={`profile-monogram ${monogramClass}`} aria-hidden="true">
        <span>{initials}</span>
      </div>
    );

    if (guestMode) {
      return <div className="profile-avatar-wrap">{inner}</div>;
    }

    return (
      <button
        type="button"
        className="profile-avatar-wrap is-editable"
        onClick={onOpenProfileEditor}
        aria-label={editAriaLabel}
        title="프로필 사진 · 문구 수정"
      >
        {inner}
      </button>
    );
  };

  return (
    <FadeInSection className="section profile-section" id="profile">
      <div className="section-header">
        <span className="section-eng">PROFILE</span>
        <h2 className="section-title">두 사람을 소개합니다</h2>
      </div>

      {!guestMode && (
        <div className="profile-edit-bar">
          <button
            type="button"
            className="mini-chip-btn profile-edit-chip"
            onClick={onOpenProfileEditor}
          >
            <PencilLine size={12} />
            <span>프로필 사진 · 문구 수정</span>
          </button>
        </div>
      )}

      <div className="profile-grid">
        {/* Groom Card */}
        <article className="profile-card">
          {renderAvatar(
            groomPhoto,
            `신랑 ${groom.fullName}`,
            'groom-monogram',
            'SW',
            `신랑 ${groom.fullName} 프로필 사진 및 문구 수정`
          )}
          <span className="profile-badge groom">신랑</span>
          <h3 className="profile-name">{groom.fullName}</h3>
          {groomText.birth && (
            <p className="profile-birth">{groomText.birth}</p>
          )}
          {groomTags.length > 0 && (
            <div className="profile-tags">
              {groomTags.map((tag, idx) => (
                <span key={`${tag}-${idx}`}>{tag}</span>
              ))}
            </div>
          )}
          {groomText.tagline && (
            <p className="profile-tagline">{groomText.tagline}</p>
          )}
        </article>

        {/* Bride Card */}
        <article className="profile-card">
          {renderAvatar(
            bridePhoto,
            `신부 ${bride.fullName}`,
            'bride-monogram',
            'HY',
            `신부 ${bride.fullName} 프로필 사진 및 문구 수정`
          )}
          <span className="profile-badge bride">신부</span>
          <h3 className="profile-name">{bride.fullName}</h3>
          {brideText.birth && (
            <p className="profile-birth">{brideText.birth}</p>
          )}
          {brideTags.length > 0 && (
            <div className="profile-tags">
              {brideTags.map((tag, idx) => (
                <span key={`${tag}-${idx}`}>{tag}</span>
              ))}
            </div>
          )}
          {brideText.tagline && (
            <p className="profile-tagline">{brideText.tagline}</p>
          )}
        </article>
      </div>
    </FadeInSection>
  );
};
